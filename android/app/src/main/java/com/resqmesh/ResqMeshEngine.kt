package com.resqmesh
import android.Manifest
import android.bluetooth.*
import android.bluetooth.le.*
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import java.net.HttpURLConnection
import java.net.URL
import java.util.Base64
import java.util.UUID
import kotlin.random.Random

class ResqMeshEngine(private val context:Context,private val emit:(Map<String,Any>)->Unit){
 companion object{val SERVICE:UUID=UUID.fromString("7f8a0001-7c31-4b8d-9c40-5253514d4553");val PACKET_CHAR:UUID=UUID.fromString("7f8a0002-7c31-4b8d-9c40-5253514d4553");const val DEFAULT_TTL=7}
 private val adapter=(context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager).adapter
 private val scanner get()=adapter.bluetoothLeScanner
 private val advertiser get()=adapter.bluetoothLeAdvertiser
 private val bloom=BloomFilter()
 private val seen=HashSet<Long>()
 private val peers=HashMap<String,BluetoothGatt>()
 private var gateway:String?=null

 private val scanCb=object:ScanCallback(){
  override fun onScanResult(t:Int,r:ScanResult){if(r.scanRecord?.serviceUuids?.any{it.uuid==SERVICE}==true)connect(r.device,r.rssi)}
 }

 fun start(){
  permission(Manifest.permission.BLUETOOTH_SCAN);permission(Manifest.permission.BLUETOOTH_ADVERTISE);permission(Manifest.permission.BLUETOOTH_CONNECT)
  scanner.startScan(null,ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),scanCb)
  val ad=AdvertiseData.Builder().addServiceUuid(ParcelUuid(SERVICE)).setIncludeDeviceName(false).build()
  val st=AdvertiseSettings.Builder().setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY).setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM).setConnectable(true).build()
  advertiser.startAdvertising(st,ad,advCb);emit(mapOf("type" to "STARTED"))
 }
 fun stop(){try{scanner.stopScan(scanCb)}catch(_:Exception){};try{advertiser.stopAdvertising(advCb)}catch(_:Exception){};peers.values.forEach{try{it.close()}catch(_:Exception){}};peers.clear();emit(mapOf("type" to "STOPPED"))}
 fun createSOSPacket(lat:Double,lon:Double,pri:Int):Pair<Long,ByteArray>{val id=Random.nextLong(1,0xFFFFFFFFL);val p=ResqPacket.encode(id,nodeId(),lat,lon,System.currentTimeMillis()/1000L,DEFAULT_TTL,pri,0);synchronized(seen){seen.add(id);bloom.add(id)};return id to p}
 private fun connect(d:BluetoothDevice,rssi:Int){
  val a=d.address;if(peers.containsKey(a))return
  val cb=object:BluetoothGattCallback(){
   override fun onConnectionStateChange(g:BluetoothGatt,s:Int,n:Int){if(n==BluetoothProfile.STATE_CONNECTED){peers[a]=g;g.discoverServices()}else{peers.remove(a);try{g.close()}catch(_:Exception){}}}
   override fun onServicesDiscovered(g:BluetoothGatt,s:Int){val c=g.getService(SERVICE)?.getCharacteristic(PACKET_CHAR);if(c!=null)emit(mapOf("type" to "CONNECTED","rssi" to rssi))}
   override fun onCharacteristicChanged(g:BluetoothGatt,c:BluetoothGattCharacteristic){process(c.value,rssi)}
   @Deprecated("API") override fun onCharacteristicChanged(g:BluetoothGatt,c:BluetoothGattCharacteristic,v:ByteArray){process(v,rssi)}
  }
  try{d.connectGatt(context,false,cb,BluetoothDevice.TRANSPORT_LE)}catch(_:Exception){}
 }
 private fun process(b:ByteArray,rssi:Int){
  if(b.size!=24)return;val p=ResqPacket.decode(b)?:return
  synchronized(seen){if(seen.contains(p.messageId)||bloom.mightContain(p.messageId))return;seen.add(p.messageId);bloom.add(p.messageId)}
  emit(mapOf("type" to "SOS_RECEIVED","messageId" to p.messageId,"ttl" to p.ttl,"rssi" to rssi))
  if(p.ttl>1)relay(ResqPacket.withTtl(b,p.ttl-1))
 }
 fun relay(b:ByteArray){require(b.size==24);peers.values.forEach{g->val c=g.getService(SERVICE)?.getCharacteristic(PACKET_CHAR)?:return@forEach;c.writeType=BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT;c.value=b;try{g.writeCharacteristic(c)}catch(_:Exception){}};emit(mapOf("type" to "RELAY","bytes" to 24,"ttl" to (b[21].toInt()and 255)))}
 fun setGateway(u:String){gateway=u.trimEnd('/')}
 fun upload(id:String,b:ByteArray):WritableMap{val base=gateway?:throw IllegalStateException("Gateway not set");require(b.size==24);val c=URL("$base/api/v1/sos").openConnection() as HttpURLConnection;c.requestMethod="POST";c.doOutput=true;c.setRequestProperty("Content-Type","application/json");val body=JSONObjectBuilder.json(id,b);c.outputStream.use{it.write(body.toByteArray())};val ok=c.responseCode in 200..299;c.disconnect();return Arguments.createMap().apply{putBoolean("accepted",ok)}}
 private fun nodeId():Long{val p=context.getSharedPreferences("resq",Context.MODE_PRIVATE);val o=p.getLong("node_id",0);if(o!=0L)return o;val id=Random.nextLong(1,0xFFFFFFFFL);p.edit().putLong("node_id",id).apply();return id}
 private fun permission(n:String){if(Build.VERSION.SDK_INT>=23&&ContextCompat.checkSelfPermission(context,n)!=PackageManager.PERMISSION_GRANTED)throw SecurityException("Missing permission: $n")}
 private val advCb=object:AdvertiseCallback(){override fun onStartSuccess(s:AdvertiseSettings){emit(mapOf("type" to "ADVERTISING"))};override fun onStartFailure(e:Int){emit(mapOf("type" to "ADVERTISE_ERROR","status" to e))}}
}

object JSONObjectBuilder{
 fun json(id:String,b:ByteArray):String="{\"message_id\":\"$id\",\"packet_b64\":\"${Base64.getEncoder().encodeToString(b)}\"}"
}