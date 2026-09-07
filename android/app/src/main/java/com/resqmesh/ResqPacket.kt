package com.resqmesh
object ResqPacket{
 const val SIZE=24;const val MAGIC0:Byte=0x52;const val MAGIC1:Byte=0x4D;const val VERSION:Byte=1;const val TYPE_SOS:Byte=1
 data class Decoded(val messageId:Long,val nodeId:Long,val lat:Double,val lon:Double,val timestamp:Long,val ttl:Int,val priority:Int,val flags:Int)
 fun encode(id:Long,node:Long,lat:Double,lon:Double,ts:Long,ttl:Int,pri:Int,flags:Int):ByteArray{
  val b=ByteArray(24);b[0]=MAGIC0;b[1]=MAGIC1;b[2]=VERSION;b[3]=TYPE_SOS
  u32(b,4,id);u32(b,8,node);i24(b,12,(lat*10000).toInt());i24(b,15,(lon*10000).toInt());u24(b,18,ts and 0xFFFFFF)
  b[21]=ttl.toByte();b[22]=pri.toByte();b[23]=flags.toByte();return b
 }
 fun decode(b:ByteArray):Decoded?{if(b.size!=24||b[0]!=MAGIC0||b[1]!=MAGIC1||b[2]!=VERSION||b[3]!=TYPE_SOS)return null
  return Decoded(g32(b,4),g32(b,8),i24g(b,12)/10000.0,i24g(b,15)/10000.0,u24(b,18),b[21].toInt()and 255,b[22].toInt()and 255,b[23].toInt()and 255)}
 fun withTtl(b:ByteArray,t:Int)=b.copyOf().also{it[21]=t.toByte()}
 private fun u32(b:ByteArray,o:Int,x:Long){b[o]=(x ushr 24).toByte();b[o+1]=(x ushr 16).toByte();b[o+2]=(x ushr 8).toByte();b[o+3]=x.toByte()}
 private fun g32(b:ByteArray,o:Int)=((b[o].toLong()and 255)shl 24)or((b[o+1].toLong()and 255)shl 16)or((b[o+2].toLong()and 255)shl 8)or(b[o+3].toLong()and 255)
 private fun i24(b:ByteArray,o:Int,x:Int){val v=x and 0xFFFFFF;b[o]=(v ushr 16).toByte();b[o+1]=(v ushr 8).toByte();b[o+2]=v.toByte()}
 private fun i24g(b:ByteArray,o:Int):Int{var v=((b[o].toInt()and 255)shl 16)or((b[o+1].toInt()and 255)shl 8)or(b[o+2].toInt()and 255);if(v and 0x800000!=0)v=v or -0x1000000;return v}
 private fun u24(b:ByteArray,o:Int,x:Long){b[o]=(x ushr 16).toByte();b[o+1]=(x ushr 8).toByte();b[o+2]=x.toByte()}
 private fun u24(b:ByteArray,o:Int)=((b[o].toLong()and 255)shl 16)or((b[o+1].toLong()and 255)shl 8)or(b[o+2].toLong()and 255)
}