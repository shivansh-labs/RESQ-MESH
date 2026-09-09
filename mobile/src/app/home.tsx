import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { alerts, safePlaces } from "../lib/data";
import { COLORS, RADIUS, SPACING } from "../lib/theme";
import { getOfflineMode } from "../lib/storage";
import AlertCard from "../components/AlertCard";
import SafePlaceCard from "../components/SafePlaceCard";
import EmergencyCard from "../components/EmergencyCard";
import BottomNav from "../components/BottomNav";

export default function Home() {
  const router=useRouter(); const [offline,setOffline]=useState(false);
  useEffect(()=>{getOfflineMode().then(setOffline)},[]);
  const critical=alerts[0];
  return <View style={styles.container}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.top}><View><Text style={styles.logo}>RESQ</Text><Text style={styles.sub}>Stay aware. Stay safe.</Text></View><Pressable onPress={()=>router.push("/settings" as any)} style={styles.settings}><Text>⚙️</Text></Pressable></View>
      {offline&&<View style={styles.offline}><Text style={styles.offlineText}>◉ Offline mode active — cached safety information available</Text></View>}
      <View style={styles.location}><Text style={styles.locationIcon}>📍</Text><View><Text style={styles.small}>CURRENT AREA</Text><Text style={styles.locationText}>Your selected area</Text></View></View>
      <Text style={styles.section}>Critical alert</Text>
      <AlertCard alert={critical} onPress={()=>router.push(`/alert/${critical.id}` as any)}/>
      <Pressable style={styles.guide} onPress={()=>router.push("/safety-guide" as any)}><Text style={styles.guideIcon}>📘</Text><View><Text style={styles.guideTitle}>Safety Guide</Text><Text style={styles.guideText}>Quick steps for common emergencies</Text></View><Text style={styles.arrow}>›</Text></Pressable>
      <EmergencyCard onPress={()=>router.push("/sos" as any)}/>
      <View style={styles.sectionRow}><Text style={styles.section}>Nearby safe places</Text><Pressable onPress={()=>router.push("/safe-places" as any)}><Text style={styles.view}>View all</Text></Pressable></View>
      {safePlaces.slice(0,2).map(p=><SafePlaceCard key={p.id} place={p} onPress={()=>router.push(`/safe-place/${p.id}` as any)}/>)}
      <Pressable style={styles.alertLink} onPress={()=>router.push("/alerts" as any)}><Text style={styles.alertLinkText}>View all alerts →</Text></Pressable>
    </ScrollView>
    <BottomNav/>
  </View>;
}
const styles=StyleSheet.create({
 container:{flex:1,backgroundColor:COLORS.paper},content:{padding:16,paddingBottom:25},top:{paddingTop:45,flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:18},logo:{fontSize:30,fontWeight:"900",color:COLORS.navy,letterSpacing:2},sub:{fontSize:11,color:COLORS.muted,marginTop:2},settings:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.white,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:COLORS.line},
 offline:{backgroundColor:"#FFF7E8",padding:10,borderRadius:12,marginBottom:12},offlineText:{fontSize:11,color:COLORS.muted,fontWeight:"700"},location:{backgroundColor:COLORS.navy,borderRadius:RADIUS.lg,padding:16,flexDirection:"row",alignItems:"center",marginBottom:20},locationIcon:{fontSize:25,marginRight:10},small:{color:"#AEBBEB",fontSize:9,fontWeight:"800"},locationText:{color:COLORS.white,fontSize:15,fontWeight:"800",marginTop:2},section:{fontSize:19,fontWeight:"900",color:COLORS.ink,marginBottom:10},guide:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,borderWidth:1,borderColor:COLORS.line,padding:15,flexDirection:"row",alignItems:"center",marginBottom:16},guideIcon:{fontSize:27,marginRight:12},guideTitle:{fontSize:15,fontWeight:"900",color:COLORS.ink},guideText:{fontSize:11,color:COLORS.muted,marginTop:3},arrow:{fontSize:28,color:COLORS.muted,marginLeft:"auto"},sectionRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},view:{color:COLORS.focus,fontWeight:"800",fontSize:12},alertLink:{padding:15,alignItems:"center"},alertLinkText:{color:COLORS.focus,fontWeight:"800"}
});