package com.resqmesh

import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.util.concurrent.Executors

class ResqMeshModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    /** Gateway uploads are blocking HTTP and must never touch the JS/main thread. */
    private val io = Executors.newSingleThreadExecutor()

    private val engine = ResqMeshEngine(reactContext) { event -> sendEvent(event) }

    override fun getName() = "ResqMeshModule"

    override fun invalidate() {
        runCatching { engine.stop() }
        io.shutdownNow()
        super.invalidate()
    }

    private fun sendEvent(event: Map<String, Any>) {
        val map = Arguments.createMap()
        event.forEach { (k, v) ->
            when (v) {
                is Int -> map.putInt(k, v)
                is Long -> map.putDouble(k, v.toDouble())
                is Double -> map.putDouble(k, v)
                is Boolean -> map.putBoolean(k, v)
                else -> map.putString(k, v.toString())
            }
        }
        // A dead catalyst instance during teardown would otherwise throw here.
        runCatching {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("meshEvent", map)
        }
    }

    // NativeEventEmitter requires these two to exist; the emitter itself is managed above.
    @ReactMethod
    fun addListener(eventName: String) = Unit

    @ReactMethod
    fun removeListeners(count: Int) = Unit

    // ------------------------------------------------------------------ mesh API

    @ReactMethod
    fun getMissingPermissions(promise: Promise) {
        val array = Arguments.createArray()
        engine.missingPermissions().forEach { array.pushString(it) }
        promise.resolve(array)
    }

    @ReactMethod
    fun start(promise: Promise) = try {
        engine.start()
        promise.resolve(true)
    } catch (e: Exception) {
        promise.reject("START_FAILED", e.message, e)
    }

    @ReactMethod
    fun stop(promise: Promise) = try {
        engine.stop()
        promise.resolve(true)
    } catch (e: Exception) {
        promise.reject("STOP_FAILED", e.message, e)
    }

    @ReactMethod
    fun getStatus(promise: Promise) = try {
        val map: WritableMap = Arguments.createMap()
        engine.status().forEach { (k, v) ->
            when (v) {
                is Int -> map.putInt(k, v)
                is Boolean -> map.putBoolean(k, v)
                else -> map.putString(k, v.toString())
            }
        }
        promise.resolve(map)
    } catch (e: Exception) {
        promise.reject("STATUS_FAILED", e.message, e)
    }

    @ReactMethod
    fun createSOSPacket(lat: Double, lon: Double, priority: Int, promise: Promise) = try {
        val (id, packet) = engine.createSOSPacket(lat, lon, priority)
        promise.resolve(
            Arguments.createMap().apply {
                putString("messageId", id.toString())
                putString("packetBase64", Base64.encodeToString(packet, Base64.NO_WRAP))
                putInt("packetBytes", packet.size)
            }
        )
    } catch (e: Exception) {
        promise.reject("PACKET_FAILED", e.message, e)
    }

    @ReactMethod
    fun broadcastPacket(packetBase64: String, promise: Promise) = try {
        engine.relay(Base64.decode(packetBase64, Base64.NO_WRAP))
        promise.resolve(true)
    } catch (e: Exception) {
        promise.reject("RELAY_FAILED", e.message, e)
    }

    @ReactMethod
    fun setGateway(url: String, promise: Promise) = try {
        engine.setGateway(url)
        promise.resolve(true)
    } catch (e: Exception) {
        promise.reject("GATEWAY_FAILED", e.message, e)
    }

    @ReactMethod
    fun uploadToGateway(messageId: String, packetBase64: String, promise: Promise) {
        io.execute {
            try {
                val accepted = engine.upload(messageId, Base64.decode(packetBase64, Base64.NO_WRAP))
                promise.resolve(Arguments.createMap().apply { putBoolean("accepted", accepted) })
            } catch (e: Exception) {
                promise.reject("UPLOAD_FAILED", e.message, e)
            }
        }
    }
}
