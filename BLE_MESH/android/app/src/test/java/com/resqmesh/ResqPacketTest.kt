package com.resqmesh

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * ResqPacket is the wire contract between the Android mesh and the Python gateway,
 * so it is worth pinning down exactly. Runs on the JVM - no device needed.
 */
class ResqPacketTest {

    private fun sample(
        id: Long = 0xDEADBEEFL,
        node: Long = 0x12345678L,
        lat: Double = 28.6139,
        lon: Double = 77.2090,
        ts: Long = 1_700_000_000L and 0xFFFFFF,
        ttl: Int = 7,
        pri: Int = 3,
        flags: Int = 0
    ) = ResqPacket.encode(id, node, lat, lon, ts, ttl, pri, flags)

    @Test
    fun `packet is exactly 24 bytes`() {
        assertEquals(24, sample().size)
        assertEquals(24, ResqPacket.SIZE)
    }

    @Test
    fun `header carries magic version and type`() {
        val b = sample()
        assertEquals('R'.code.toByte(), b[0])
        assertEquals('M'.code.toByte(), b[1])
        assertEquals(1.toByte(), b[2])
        assertEquals(1.toByte(), b[3])
    }

    @Test
    fun `roundtrips every field`() {
        val d = ResqPacket.decode(sample())!!
        assertEquals(0xDEADBEEFL, d.messageId)
        assertEquals(0x12345678L, d.nodeId)
        assertEquals(28.6139, d.lat, 0.0001)
        assertEquals(77.2090, d.lon, 0.0001)
        assertEquals(7, d.ttl)
        assertEquals(3, d.priority)
    }

    @Test
    fun `sign-extends negative coordinates`() {
        // Sydney - southern and, for lon, the other side of the int24 sign bit.
        val d = ResqPacket.decode(sample(lat = -33.8688, lon = -151.2093))!!
        assertEquals(-33.8688, d.lat, 0.0001)
        assertEquals(-151.2093, d.lon, 0.0001)
    }

    @Test
    fun `handles coordinate extremes`() {
        val d = ResqPacket.decode(sample(lat = -90.0, lon = 180.0))!!
        assertEquals(-90.0, d.lat, 0.0001)
        assertEquals(180.0, d.lon, 0.0001)
    }

    @Test
    fun `messageId survives the full uint32 range`() {
        val d = ResqPacket.decode(sample(id = 0xFFFFFFFFL, node = 0xFFFFFFFFL))!!
        assertEquals(0xFFFFFFFFL, d.messageId)
        assertEquals(0xFFFFFFFFL, d.nodeId)
    }

    @Test
    fun `rejects malformed packets`() {
        assertNull("wrong length", ResqPacket.decode(ByteArray(23)))
        assertNull("all zeroes has no magic", ResqPacket.decode(ByteArray(24)))

        val badMagic = sample().also { it[0] = 0x58 }
        assertNull("bad magic", ResqPacket.decode(badMagic))

        val badVersion = sample().also { it[2] = 9 }
        assertNull("unknown version", ResqPacket.decode(badVersion))
    }

    @Test
    fun `withTtl changes only the ttl byte`() {
        val original = sample(ttl = 7)
        val hopped = ResqPacket.withTtl(original, 6)

        assertEquals(6, ResqPacket.decode(hopped)!!.ttl)
        assertEquals("source must not be mutated", 7, ResqPacket.decode(original)!!.ttl)

        // Identity of the message is what relays must preserve across a hop.
        val a = ResqPacket.decode(original)!!
        val b = ResqPacket.decode(hopped)!!
        assertEquals(a.messageId, b.messageId)
        assertEquals(a.nodeId, b.nodeId)
        assertEquals(a.lat, b.lat, 0.0)
        assertEquals(a.lon, b.lon, 0.0)

        original.indices.filter { it != 21 }.forEach {
            assertEquals("byte $it changed", original[it], hopped[it])
        }
    }

    @Test
    fun `a seven hop chain decrements to one`() {
        var packet = sample(ttl = 7)
        repeat(6) {
            val ttl = ResqPacket.decode(packet)!!.ttl
            packet = ResqPacket.withTtl(packet, ttl - 1)
        }
        assertEquals(1, ResqPacket.decode(packet)!!.ttl)
        assertEquals(0xDEADBEEFL, ResqPacket.decode(packet)!!.messageId)
    }
}

class BloomFilterTest {

    @Test
    fun `reports ids it has seen`() {
        val bloom = BloomFilter()
        val ids = (1L..200L).map { it * 7919 }
        ids.forEach { bloom.add(it) }
        ids.forEach { assertTrue("should remember $it", bloom.mightContain(it)) }
    }

    @Test
    fun `is empty before anything is added`() {
        assertFalse(BloomFilter().mightContain(0xDEADBEEFL))
    }

    @Test
    fun `false positive rate stays low at full capacity`() {
        val bloom = BloomFilter()
        // Fill one whole generation - the worst case before rotation.
        (1L..2000L).forEach { bloom.add(it) }

        val probes = (1_000_000L..1_010_000L)
        val falsePositives = probes.count { bloom.mightContain(it) }
        val rate = falsePositives.toDouble() / probes.count()
        // A false positive silently drops a new SOS, so hold this well under 1%.
        assertTrue("false positive rate too high: $falsePositives/${probes.count()}", rate < 0.01)
    }

    @Test
    fun `still recognises recent ids after rotating`() {
        val bloom = BloomFilter(capacity = 100)
        // Overflow one generation so a rotation definitely happened.
        (1L..150L).forEach { bloom.add(it) }

        // Everything since the rotation lives in the current generation, and the
        // generation before it is still consulted.
        (101L..150L).forEach { assertTrue("lost recent id $it", bloom.mightContain(it)) }
        (1L..100L).forEach { assertTrue("lost previous generation id $it", bloom.mightContain(it)) }
    }

    @Test
    fun `does not saturate over many rotations`() {
        val bloom = BloomFilter(capacity = 100)
        // Far more ids than any single generation holds. An unrotated filter would
        // be reporting almost everything as seen by now.
        (1L..10_000L).forEach { bloom.add(it) }

        val probes = (5_000_000L..5_010_000L)
        val falsePositives = probes.count { bloom.mightContain(it) }
        val rate = falsePositives.toDouble() / probes.count()
        assertTrue("filter saturated: $falsePositives/${probes.count()}", rate < 0.01)

        // And the most recent ids are still known.
        (9_950L..10_000L).forEach { assertTrue("lost recent id $it", bloom.mightContain(it)) }
    }

    @Test
    fun `an unseen id is not reported as seen`() {
        val bloom = BloomFilter()
        bloom.add(42L)
        assertTrue(bloom.mightContain(42L))
        assertFalse(bloom.mightContain(43L))
    }
}
