import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { safePlaces } from "../lib/data";
import { COLORS, RADIUS, SPACING } from "../lib/theme";

export default function SafePlaces() {
 const router=useRouter();
 return <View style={styles.container}>
  <View style={styles.header}><Pressable onPress={()=>router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><View><Text style={styles.title}>Safe Places</Text><Text style={styles.subtitle}>Nearby emergency facilities</Text></View></View>
  <ScrollView contentContainerStyle={styles.content}>
   <View style={styles.info}><Text style={styles.infoIcon}>📍</Text><View style={{flex:1}}><Text style={styles.infoTitle}>Your current area</Text><Text style={styles.infoText}>Showing nearby locations from the demo dataset.</Text></View></View>
   <Text style={styles.section}>Available Safe Locations</Text>
   {safePlaces.map(p=><Pressable key={p.id} onPress={()=>router.push(`/safe-place/${p.id}` as any)} style={styles.card}>
    <View style={styles.icon}><Text style={{fontSize:27}}>{p.icon}</Text></View><View style={{flex:1}}><View style={styles.row}><Text style={styles.name}>{p.name}</Text><View style={styles.badge}><Text style={styles.badgeText}>Available</Text></View></View><Text style={styles.type}>{p.type}</Text><Text style={styles.address}>📍 {p.address}</Text><Text style={styles.detail}>🚶 {p.distance}　 👥 {p.capacity}</Text></View><Text style={styles.arrow}>›</Text>
   </Pressable>)}
   <View style={styles.notice}><Text style={styles.noticeTitle}>⚠️ Important</Text><Text style={styles.noticeText}>During a real emergency, follow instructions from verified emergency authorities.</Text></View>
  </ScrollView>
 </View>;
}
const styles=StyleSheet.create({
 container:{flex:1,backgroundColor:COLORS.paper},header:{backgroundColor:COLORS.navy,paddingTop:55,paddingHorizontal:16,paddingBottom:22,flexDirection:"row",alignItems:"center"},back:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.navy2,alignItems:"center",justifyContent:"center",marginRight:12},backText:{color:COLORS.white,fontSize:34},title:{color:COLORS.white,fontSize:25,fontWeight:"800"},subtitle:{color:"#DCE3FF",fontSize:12},content:{padding:16,paddingBottom:40},info:{backgroundColor:"#EAF1FF",borderRadius:RADIUS.md,padding:16,flexDirection:"row",marginBottom:18},infoIcon:{fontSize:28,marginRight:12},infoTitle:{fontWeight:"800",color:COLORS.ink},infoText:{color:COLORS.muted,fontSize:12,lineHeight:18,marginTop:3},section:{fontSize:19,fontWeight:"800",color:COLORS.ink,marginBottom:10},card:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,padding:16,marginBottom:12,borderWidth:1,borderColor:COLORS.line,flexDirection:"row",alignItems:"center"},icon:{width:52,height:52,borderRadius:16,backgroundColor:"#EEF2FF",alignItems:"center",justifyContent:"center",marginRight:12},row:{flexDirection:"row",alignItems:"center"},name:{flex:1,color:COLORS.ink,fontSize:15,fontWeight:"800"},badge:{backgroundColor:"#E6F6ED",paddingHorizontal:7,paddingVertical:4,borderRadius:8},badgeText:{color:COLORS.safe,fontSize:9,fontWeight:"800"},type:{color:COLORS.focus,fontSize:11,fontWeight:"700",marginTop:3},address:{color:COLORS.muted,fontSize:12,marginTop:7},detail:{color:COLORS.ink,fontSize:11,marginTop:7},arrow:{fontSize:28,color:COLORS.muted,marginLeft:5},notice:{backgroundColor:"#FFF7E8",borderRadius:RADIUS.md,padding:16,marginTop:5},noticeTitle:{fontWeight:"900",color:COLORS.ink},noticeText:{color:COLORS.muted,fontSize:12,lineHeight:18,marginTop:4}
});