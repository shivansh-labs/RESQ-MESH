package com.resqmesh

import android.annotation.SuppressLint
import android.Manifest
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothGattServer
import android.bluetooth.BluetoothGattServerCallback
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.ParcelUuid
import android.util.Base64
import androidx.core.content.ContextCompat
import java.net.HttpURLConnection
import java.net.URL
import java.util.ArrayDeque
import java.util.Collections
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import kotlin.random.Random

/**
 * Every node plays BOTH BLE roles at the same time:
 *
 *   peripheral - advertises SERVICE and hosts a GATT server exposing PACKET_CHAR.
 *   central    - scans for SERVICE, connects out, and subscribes to PACKET_CHAR.
 *
 * That symmetry is what makes a mesh out of a set of phones. A packet arriving on
 * either role is de-duplicated, has its TTL decremented, and is pushed back out on
 * both roles - minus the peer it came from.
 */
class ResqMeshEngine(
    private val context: Context,
    private val emit: (Map<String, Any>) -> Unit
) {
    companion object {
        val SERVICE: UUID = UUID.fromString("7f8a0001-7c31-4b8d-9c40-5253514d4553")
        val PACKET_CHAR: UUID = UUID.fromString("7f8a0002-7c31-4b8d-9c40-5253514d4553")

        /** Standard Client Characteristic Configuration descriptor - the notification switch. */
        val CCCD: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")

        const val DEFAULT_TTL = 7

        /**
         * The default ATT MTU is 23, which leaves only 20 bytes of payload - too small
         * for a 24-byte packet. Every link negotiates up before any packet moves.
         */
        const val MTU = 64

        /** Cap on the exact-match dedupe set. The Bloom filter backstops anything evicted. */
        private const val SEEN_MAX = 512

        val REQUIRED_PERMISSIONS: List<String> =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S)
                listOf(
                    Manifest.permission.BLUETOOTH_SCAN,
                    Manifest.permission.BLUETOOTH_ADVERTISE,
                    Manifest.permission.BLUETOOTH_CONNECT
                )
            else
                listOf(
                    Manifest.permission.BLUETOOTH,
                    Manifest.permission.BLUETOOTH_ADMIN,
                    Manifest.permission.ACCESS_FINE_LOCATION
                )
    }

    private val manager
        get() = context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
    private val adapter get() = manager.adapter
    private val scanner get() = adapter?.bluetoothLeScanner
    private val advertiser get() = adapter?.bluetoothLeAdvertiser

    private val bloom = BloomFilter()
    private val seen = LinkedHashSet<Long>()

    /** Outbound (central role) connections, keyed by device address. */
    private val peers = ConcurrentHashMap<String, BluetoothGatt>()

    /** Addresses with a connect in flight. Closes the duplicate-connection race. */
    private val connecting: MutableSet<String> = Collections.synchronizedSet(HashSet())

    /** Inbound (peripheral role) devices that subscribed to PACKET_CHAR. */
    private val subscribers: MutableSet<BluetoothDevice> = Collections.synchronizedSet(HashSet())

    /** Android permits one outstanding GATT write per connection, so writes are serialised. */
    private val writeQueues = ConcurrentHashMap<String, ArrayDeque<ByteArray>>()

    /** Addresses with a write already outstanding. Starting a second one would fail. */
    private val inFlight: MutableSet<String> = Collections.synchronizedSet(HashSet())

    private var gattServer: BluetoothGattServer? = null
    private var packetChar: BluetoothGattCharacteristic? = null
    private var gateway: String? = null

    @Volatile
    private var running = false

    // ------------------------------------------------------------------ lifecycle

    @SuppressLint("MissingPermission")
    fun start() {
        if (running) return

        val missing = missingPermissions()
        if (missing.isNotEmpty()) {
            throw SecurityException("Missing permissions: ${missing.joinToString()}")
        }

        val ad = adapter ?: throw IllegalStateException("This device has no Bluetooth adapter")
        if (!ad.isEnabled) throw IllegalStateException("Bluetooth is turned off")
        val adv = advertiser
            ?: throw IllegalStateException("This device cannot advertise over BLE, so it cannot relay")
        val scan = scanner ?: throw IllegalStateException("BLE scanning is unavailable")

        startGattServer()

        scan.startScan(
            listOf(ScanFilter.Builder().setServiceUuid(ParcelUuid(SERVICE)).build()),
            ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),
            scanCb
        )

        adv.startAdvertising(
            AdvertiseSettings.Builder()
                .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
                .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
                .setConnectable(true)
                .build(),
            AdvertiseData.Builder()
                .addServiceUuid(ParcelUuid(SERVICE))
                // A 128-bit UUID already eats most of the 31-byte advertisement budget.
                .setIncludeDeviceName(false)
                .build(),
            advCb
        )

        running = true
        emit(mapOf("type" to "STARTED", "nodeId" to nodeId().toString()))
    }

    @SuppressLint("MissingPermission")
    fun stop() {
        running = false
        runCatching { scanner?.stopScan(scanCb) }
        runCatching { advertiser?.stopAdvertising(advCb) }
        peers.values.forEach { runCatching { it.disconnect(); it.close() } }
        peers.clear()
        connecting.clear()
        subscribers.clear()
        writeQueues.clear()
        inFlight.clear()
        runCatching { gattServer?.close() }
        gattServer = null
        packetChar = null
        emit(mapOf("type" to "STOPPED"))
    }

    fun isRunning() = running

    fun status(): Map<String, Any> = mapOf(
        "running" to running,
        "nodeId" to nodeId().toString(),
        "outboundPeers" to peers.size,
        "subscribers" to subscribers.size,
        "seenMessages" to synchronized(seen) { seen.size },
        "gateway" to (gateway ?: "")
    )

    // -------------------------------------------------------- peripheral (server)

    @SuppressLint("MissingPermission")
    private fun startGattServer() {
        val server = manager.openGattServer(context, serverCb)
            ?: throw IllegalStateException("Could not open a GATT server")

        val characteristic = BluetoothGattCharacteristic(
            PACKET_CHAR,
            BluetoothGattCharacteristic.PROPERTY_WRITE or
                BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE or
                BluetoothGattCharacteristic.PROPERTY_NOTIFY,
            BluetoothGattCharacteristic.PERMISSION_WRITE
        )
        characteristic.addDescriptor(
            BluetoothGattDescriptor(
                CCCD,
                BluetoothGattDescriptor.PERMISSION_READ or BluetoothGattDescriptor.PERMISSION_WRITE
            )
        )

        val service = BluetoothGattService(SERVICE, BluetoothGattService.SERVICE_TYPE_PRIMARY)
        service.addCharacteristic(characteristic)
        server.addService(service)

        gattServer = server
        packetChar = characteristic
        emit(mapOf("type" to "GATT_SERVER_READY"))
    }

    private val serverCb = object : BluetoothGattServerCallback() {
        override fun onConnectionStateChange(device: BluetoothDevice, status: Int, newState: Int) {
            if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                subscribers.remove(device)
                emit(mapOf("type" to "PEER_DISCONNECTED", "role" to "server"))
            }
        }

        @SuppressLint("MissingPermission")
        override fun onCharacteristicWriteRequest(
            device: BluetoothDevice,
            requestId: Int,
            characteristic: BluetoothGattCharacteristic,
            preparedWrite: Boolean,
            responseNeeded: Boolean,
            offset: Int,
            value: ByteArray
        ) {
            if (responseNeeded) {
                gattServer?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, null)
            }
            if (characteristic.uuid == PACKET_CHAR) process(value, 0, device.address)
        }

        @SuppressLint("MissingPermission")
        override fun onDescriptorWriteRequest(
            device: BluetoothDevice,
            requestId: Int,
            descriptor: BluetoothGattDescriptor,
            preparedWrite: Boolean,
            responseNeeded: Boolean,
            offset: Int,
            value: ByteArray
        ) {
            if (descriptor.uuid == CCCD) {
                if (value.contentEquals(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)) {
                    subscribers.add(device)
                } else {
                    subscribers.remove(device)
                }
                emit(mapOf("type" to "SUBSCRIBER_CHANGED", "count" to subscribers.size))
            }
            if (responseNeeded) {
                gattServer?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, null)
            }
        }
    }

    // ------------------------------------------------------------ central (client)

    private val scanCb = object : ScanCallback() {
        override fun onScanResult(callbackType: Int, result: ScanResult) =
            connect(result.device, result.rssi)

        override fun onScanFailed(errorCode: Int) =
            emit(mapOf("type" to "SCAN_ERROR", "status" to errorCode))
    }

    private val advCb = object : AdvertiseCallback() {
        override fun onStartSuccess(settingsInEffect: AdvertiseSettings) =
            emit(mapOf("type" to "ADVERTISING"))

        override fun onStartFailure(errorCode: Int) =
            emit(mapOf("type" to "ADVERTISE_ERROR", "status" to errorCode))
    }

    @SuppressLint("MissingPermission")
    private fun connect(device: BluetoothDevice, rssi: Int) {
        val address = device.address
        // Claim the address before going async, or a burst of scan results for the same
        // device opens several connections to it at once.
        if (peers.containsKey(address) || !connecting.add(address)) return

        val cb = object : BluetoothGattCallback() {
            override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
                when (newState) {
                    BluetoothProfile.STATE_CONNECTED -> {
                        peers[address] = gatt
                        gatt.requestMtu(MTU) // must precede any 24-byte transfer
                    }
                    BluetoothProfile.STATE_DISCONNECTED -> {
                        peers.remove(address)
                        connecting.remove(address)
                        writeQueues.remove(address)
                        inFlight.remove(address)
                        runCatching { gatt.close() }
                        emit(mapOf("type" to "PEER_DISCONNECTED", "role" to "client"))
                    }
                }
            }

            override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
                emit(mapOf("type" to "MTU", "mtu" to mtu))
                gatt.discoverServices()
            }

            override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
                connecting.remove(address)
                val characteristic = gatt.getService(SERVICE)?.getCharacteristic(PACKET_CHAR)
                if (characteristic == null) {
                    runCatching { gatt.disconnect() }
                    return
                }
                subscribe(gatt, characteristic)
                emit(mapOf("type" to "CONNECTED", "rssi" to rssi, "peers" to peers.size))
            }

            @Deprecated("Superseded by the value-carrying overload on API 33+")
            @Suppress("DEPRECATION")
            override fun onCharacteristicChanged(
                gatt: BluetoothGatt,
                characteristic: BluetoothGattCharacteristic
            ) {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                    process(characteristic.value ?: return, rssi, address)
                }
            }

            override fun onCharacteristicChanged(
                gatt: BluetoothGatt,
                characteristic: BluetoothGattCharacteristic,
                value: ByteArray
            ) = process(value, rssi, address)

            override fun onCharacteristicWrite(
                gatt: BluetoothGatt,
                characteristic: BluetoothGattCharacteristic,
                status: Int
            ) {
                inFlight.remove(address)
                drainQueue(address)
            }
        }

        runCatching { device.connectGatt(context, false, cb, BluetoothDevice.TRANSPORT_LE) }
            .onFailure { connecting.remove(address) }
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    private fun subscribe(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic) {
        gatt.setCharacteristicNotification(characteristic, true)
        val cccd = characteristic.getDescriptor(CCCD) ?: return
        val enable = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            gatt.writeDescriptor(cccd, enable)
        } else {
            cccd.value = enable
            gatt.writeDescriptor(cccd)
        }
    }

    // ---------------------------------------------------------- mesh forwarding

    fun createSOSPacket(lat: Double, lon: Double, priority: Int): Pair<Long, ByteArray> {
        val id = Random.nextLong(1, 0xFFFFFFFFL)
        val packet = ResqPacket.encode(
            id, nodeId(), lat, lon, System.currentTimeMillis() / 1000L, DEFAULT_TTL, priority, 0
        )
        markSeen(id)
        return id to packet
    }

    /** True the first time a message id is offered, false on every repeat. */
    private fun markSeen(id: Long): Boolean = synchronized(seen) {
        if (seen.contains(id) || bloom.mightContain(id)) return false
        seen.add(id)
        bloom.add(id)
        if (seen.size > SEEN_MAX) {
            // Evict the eldest exact entry; the Bloom filter still remembers it.
            val it = seen.iterator()
            it.next()
            it.remove()
        }
        true
    }

    private fun process(bytes: ByteArray, rssi: Int, fromAddress: String?) {
        if (bytes.size != ResqPacket.SIZE) return
        val packet = ResqPacket.decode(bytes) ?: return
        if (!markSeen(packet.messageId)) return

        emit(
            mapOf(
                "type" to "SOS_RECEIVED",
                "messageId" to packet.messageId.toString(),
                "nodeId" to packet.nodeId.toString(),
                "lat" to packet.lat,
                "lon" to packet.lon,
                "ttl" to packet.ttl,
                "priority" to packet.priority,
                "rssi" to rssi,
                // The packet exactly as it arrived. A phone that later regains
                // internet uploads this on behalf of whoever sent it.
                "packetBase64" to Base64.encodeToString(bytes, Base64.NO_WRAP)
            )
        )

        if (packet.ttl > 1) relay(ResqPacket.withTtl(bytes, packet.ttl - 1), except = fromAddress)
    }

    /**
     * Pushes a packet to every connected peer on both roles.
     * [except] is the address it arrived from, so it is not echoed straight back.
     */
    fun relay(bytes: ByteArray, except: String? = null) {
        require(bytes.size == ResqPacket.SIZE) { "packet must be ${ResqPacket.SIZE} bytes" }

        peers.keys.filter { it != except }.forEach { address ->
            val queue = writeQueues.getOrPut(address) { ArrayDeque() }
            synchronized(queue) { queue.addLast(bytes) }
            drainQueue(address)
        }

        val characteristic = packetChar
        val server = gattServer
        if (characteristic != null && server != null) {
            synchronized(subscribers) { subscribers.toList() }
                .filter { it.address != except }
                .forEach { device -> notifyPeer(server, device, characteristic, bytes) }
        }

        emit(
            mapOf(
                "type" to "RELAY",
                "bytes" to bytes.size,
                "ttl" to (bytes[21].toInt() and 255),
                "peers" to peers.size,
                "subscribers" to subscribers.size
            )
        )
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    private fun notifyPeer(
        server: BluetoothGattServer,
        device: BluetoothDevice,
        characteristic: BluetoothGattCharacteristic,
        bytes: ByteArray
    ) {
        runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                server.notifyCharacteristicChanged(device, characteristic, false, bytes)
            } else {
                characteristic.value = bytes
                server.notifyCharacteristicChanged(device, characteristic, false)
            }
        }
    }

    /**
     * Sends queued packets one at a time. Claims [inFlight] first so a concurrent
     * caller cannot start a second write on the same connection, and returns while
     * a write is outstanding - onCharacteristicWrite releases the claim and re-enters.
     * Failed writes fall through to the next packet rather than wedging the queue.
     */
    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    private fun drainQueue(address: String) {
        if (!inFlight.add(address)) return

        while (true) {
            val gatt = peers[address]
            val queue = writeQueues[address]
            val characteristic = gatt?.getService(SERVICE)?.getCharacteristic(PACKET_CHAR)
            // Pop before sending: peeking would let the write callback re-send the
            // same packet before it was removed.
            val next = if (queue == null) null else synchronized(queue) { queue.pollFirst() }

            if (gatt == null || characteristic == null || next == null) {
                inFlight.remove(address)
                return
            }

            val sent = runCatching {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    gatt.writeCharacteristic(
                        characteristic, next, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
                    ) == BluetoothGatt.GATT_SUCCESS
                } else {
                    characteristic.writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
                    characteristic.value = next
                    gatt.writeCharacteristic(characteristic)
                }
            }.getOrDefault(false)

            if (sent) return // the claim is held until the write completes
        }
    }

    // ------------------------------------------------------------------- gateway

    fun setGateway(url: String) {
        gateway = url.trim().trimEnd('/')
    }

    /** Blocking HTTP. [ResqMeshModule] runs this off the main thread. */
    fun upload(messageId: String, bytes: ByteArray): Boolean {
        val base = gateway ?: throw IllegalStateException("Gateway not set")
        require(bytes.size == ResqPacket.SIZE) { "packet must be ${ResqPacket.SIZE} bytes" }

        val conn = URL("$base/api/v1/sos").openConnection() as HttpURLConnection
        return try {
            conn.requestMethod = "POST"
            conn.doOutput = true
            conn.connectTimeout = 10_000
            conn.readTimeout = 10_000
            conn.setRequestProperty("Content-Type", "application/json")

            val b64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
            conn.outputStream.use {
                it.write("""{"message_id":"$messageId","packet_b64":"$b64"}""".toByteArray())
            }

            val ok = conn.responseCode in 200..299
            // Drain the body so the socket returns to the pool instead of leaking.
            runCatching { (if (ok) conn.inputStream else conn.errorStream)?.use { s -> s.readBytes() } }
            ok
        } finally {
            conn.disconnect()
        }
    }

    // ----------------------------------------------------------------- internals

    private fun nodeId(): Long {
        val prefs = context.getSharedPreferences("resq", Context.MODE_PRIVATE)
        val existing = prefs.getLong("node_id", 0L)
        if (existing != 0L) return existing
        val id = Random.nextLong(1, 0xFFFFFFFFL)
        prefs.edit().putLong("node_id", id).apply()
        return id
    }

    fun missingPermissions(): List<String> = REQUIRED_PERMISSIONS.filter {
        ContextCompat.checkSelfPermission(context, it) != PackageManager.PERMISSION_GRANTED
    }
}
