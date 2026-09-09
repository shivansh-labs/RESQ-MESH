import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { alerts } from "../lib/data";
import { COLORS, SPACING, RADIUS } from "../lib/theme";
import AlertCard from "../components/AlertCard";

export default function Alerts() {
  const router=useRouter();
  return <View style={styles.container}>
    <View style={styles.header}><Pressable onPress={()=>router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><View><Text style={styles.title}>Alerts</Text><Text style={styles.subtitle}>Emergency monitoring</Text></View></View>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.status}><View style={styles.dot}/><Text style={styles.statusText}>Monitoring active</Text><Text style={styles.live}>DEMO</Text></View>
      <Text style={styles.section}>Latest alerts</Text>
      {alerts.map(a=><AlertCard key={a.id} alert={a} onPress={()=>router.push(`/alert/${a.id}` as any)}/>)}
      <View style={styles.notice}><Text style={styles.noticeTitle}>⚠️ Verify important information</Text><Text style={styles.noticeText}>This prototype uses sample alerts. In production, alerts should come from verified emergency authorities.</Text></View>
    </ScrollView>
  </View>;
}
const styles=StyleSheet.create({
 container:{flex:1,backgroundColor:COLORS.paper},header:{backgroundColor:COLORS.navy,paddingTop:55,paddingHorizontal:16,paddingBottom:22,flexDirection:"row",alignItems:"center"},back:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.navy2,alignItems:"center",justifyContent:"center",marginRight:12},backText:{color:COLORS.white,fontSize:34},title:{color:COLORS.white,fontSize:24,fontWeight:"900"},subtitle:{color:"#DCE3FF",fontSize:12},content:{padding:16,paddingBottom:40},status:{backgroundColor:"#EAF7F0",padding:12,borderRadius:12,flexDirection:"row",alignItems:"center",marginBottom:18},dot:{width:9,height:9,borderRadius:5,backgroundColor:COLORS.safe,marginRight:8},statusText:{color:COLORS.safe,fontWeight:"800",fontSize:12},live:{marginLeft:"auto",fontSize:9,color:COLORS.muted,fontWeight:"800"},section:{fontSize:19,fontWeight:"900",color:COLORS.ink,marginBottom:10},notice:{backgroundColor:"#FFF7E8",borderRadius:RADIUS.md,padding:16},noticeTitle:{fontWeight:"900",color:COLORS.ink},noticeText:{color:COLORS.muted,fontSize:12,lineHeight:18,marginTop:5}
});