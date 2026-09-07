package com.resqmesh
class BloomFilter(private val bits:Int=2048,private val hashes:Int=3){
 private val a=BooleanArray(bits)
 private fun h(x:Long,s:Long):Int{var z=x+s*-7046029254386353131L;z=(z xor(z ushr 30))*-4658895280553007687L;z=(z xor(z ushr 27))*-7723592293110705685L;z=z xor(z ushr 31);return((z and Long.MAX_VALUE)%bits).toInt()}
 fun mightContain(id:Long):Boolean{for(i in 0 until hashes)if(!a[h(id,i.toLong())])return false;return true}
 fun add(id:Long){for(i in 0 until hashes)a[h(id,i.toLong())]=true}
}