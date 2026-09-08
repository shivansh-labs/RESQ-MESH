package com.resqmesh

/**
 * Replay guard for SOS message ids, backing the exact-match set in [ResqMeshEngine].
 *
 * A false positive here means a brand-new SOS is mistaken for one already seen and
 * silently dropped, so the filter is sized generously and, more importantly, it
 * **rotates**. A plain Bloom filter only ever fills up: at 2048 bits and 3 hashes the
 * original sized here was already misjudging ~15% of ids after 512 messages and ~85%
 * after 2000, with no way back. Rotating retires the oldest generation instead.
 *
 * Two generations are kept so that ids seen just before a rotation are still
 * recognised. At the defaults that is 8KB total for a false-positive rate under
 * 0.1% per generation.
 */
class BloomFilter(
    private val bits: Int = 32768,
    private val hashes: Int = 6,
    /** Ids added to a generation before it is retired. */
    private val capacity: Int = 2000
) {
    private var current = BooleanArray(bits)
    private var previous = BooleanArray(bits)
    private var inserted = 0

    fun mightContain(id: Long): Boolean = contains(current, id) || contains(previous, id)

    fun add(id: Long) {
        if (inserted >= capacity) {
            // Retire the older generation rather than letting the filter saturate.
            previous = current
            current = BooleanArray(bits)
            inserted = 0
        }
        for (i in 0 until hashes) {
            current[slot(id, i.toLong())] = true
        }
        inserted++
    }

    private fun contains(table: BooleanArray, id: Long): Boolean {
        for (i in 0 until hashes) {
            if (!table[slot(id, i.toLong())]) return false
        }
        return true
    }

    /** SplitMix64-style mixing, seeded per hash so the k probes are independent. */
    private fun slot(id: Long, seed: Long): Int {
        var z = id + seed * -7046029254386353131L
        z = (z xor (z ushr 30)) * -4658895280553007687L
        z = (z xor (z ushr 27)) * -7723592293110705685L
        z = z xor (z ushr 31)
        return ((z and Long.MAX_VALUE) % bits).toInt()
    }
}
