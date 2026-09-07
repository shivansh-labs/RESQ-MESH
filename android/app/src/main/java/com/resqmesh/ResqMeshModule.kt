package com.resqmesh
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.util.Base64
class ResqMeshModule(private val c:ReactApplicationContext):ReactContextBaseJavaModule(c){
 private val e=ResqMeshEngine(c){x->val m=Arguments.createMap();x.forEach{(k,v)->when(v){is Int->m.putInt(k,v);is Long->m.putDouble(k,v.toDouble());is Boolean->m.putBoolean(k,v);else->m.putString(k,v.toString())}};c.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("meshEvent",m)}
 override fun getName()="ResqMeshModule"
 @ReactMethod fun start(p:Promise)=try{e.start();p.resolve(true)}catch(x:Exception){p.reject("START_FAILED",x)}
 @ReactMethod fun stop(p:Promise)=try{e.stop();p.resolve(true)}catch(x:Exception){p.reject("STOP_FAILED",x)}
 @ReactMethod fun createSOSPacket(lat:Double,lon:Double,pri:Int,p:Promise)=try{val x=e.createSOSPacket(lat,lon,pri);p.resolve(Arguments.createMap().apply{putString("messageId",x.first.toString());putString("packetBase64",Base64.getEncoder().encodeToString(x.second));putInt("packetBytes",24)})}catch(x:Exception){p.reject("PACKET_FAILED",x)}
 @ReactMethod fun broadcastPacket(b:String,p:Promise)=try{e.relay(Base64.getDecoder().decode(b));p.resolve(true)}catch(x:Exception){p.reject("RELAY_FAILED",x)}
 @ReactMethod fun setGateway(u:String,p:Promise){e.setGateway(u);p.resolve(true)}
 @ReactMethod fun uploadToGateway(id:String,b:String,p:Promise)=try{p.resolve(e.upload(id,Base64.getDecoder().decode(b)))}catch(x:Exception){p.reject("UPLOAD_FAILED",x)}
}