import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { COLORS, RADIUS } from "../lib/theme";
import { getSafeStatus, setSafeStatus } from "../lib/storage";

export default function SOS() {
 const router=useRouter(); const params=useLocalSearchParams(); const [status,setStatus]=useState<string|null>(null);
 useEffect(()=>{getSafeStatus().then(setStatus)},[]);
 const mark=async(value:"safe"|"help")=>{await setSafeStatus(value);setStatus(value);};
 return <View style={styles.container}>
  <View style={styles.header}><Pressable onPress={()=>router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><View><Text style={styles.title}>Emergency SOS</Text><Text style={styles.subtitle}>Choose your current status</Text></View></View>
  <ScrollView contentContainerStyle={styles.content}>
   <View style={styles.statusCard}><Text style={styles.big}>🚨</Text><Text style={styles.heading}>{params.status==="safe"?"Your safety status":params.status==="help"?"Help requested":"Emergency assistance"}</Text><Text style={styles.text}>This is a frontend prototype. It does not send a real SOS or contact emergency services.</Text></View>
   {status&&<View style={styles.saved}><Text style={styles.savedText}>{status==="safe"?"✅ You are marked SAFE":"🆘 You are marked as NEEDING HELP"}</Text></View>}
   <Pressable style={styles.safe} onPress={()=>mark("safe")}><Text style={styles.choiceIcon}>✅</Text><View style={{flex:1}}><Text style={styles.choiceTitle}>I am safe</Text><Text style={styles.choiceText}>Save your safe status locally.</Text></View></Pressable>
   <Pressable style={styles.help} onPress={()=>mark("help")}><Text style={styles.choiceIcon}>🆘</Text><View style={{flex:1}}><Text style={styles.choiceTitle}>I need help</Text><Text style={styles.choiceText}>Record that you need assistance.</Text></View></Pressable>
   <Pressable style={styles.emergency} onPress={()=>Alert.alert("Emergency","In the real app, this action would connect to the configured emergency response system. No real request is being sent in this demo.")}><Text style={styles.emergencyText}>🚨 Emergency</Text></Pressable>
   <Pressable style={styles.safePlaces} onPress={()=>router.push("/safe-places" as any)}><Text style={styles.safePlacesText}>🛡️ Find Safe Places</Text></Pressable>
   <Pressable style={styles.guide} onPress={()=>router.push("/safety-guide" as any)}><Text style={styles.guideText}>📘 Open Safety Guide</Text></Pressable>
  </ScrollView>
 </View>;
}
const styles=StyleSheet.create({
 container:{flex:1,backgroundColor:COLORS.paper},header:{backgroundColor:COLORS.navy,paddingTop:55,paddingHorizontal:16,paddingBottom:22,flexDirection:"row",alignItems:"center"},back:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.navy2,alignItems:"center",justifyContent:"center",marginRight:12},backText:{color:COLORS.white,fontSize:34},title:{color:COLORS.white,fontSize:24,fontWeight:"900"},subtitle:{color:"#DCE3FF",fontSize:12},content:{padding:16,paddingBottom:45},statusCard:{backgroundColor:COLORS.card,borderRadius:RADIUS.xl,padding:25,alignItems:"center",borderWidth:1,borderColor:COLORS.line,marginBottom:14},big:{fontSize:48},heading:{fontSize:21,fontWeight:"900",color:COLORS.ink,marginTop:8,textAlign:"center"},text:{color:COLORS.muted,fontSize:12,lineHeight:18,textAlign:"center",marginTop:6},saved:{backgroundColor:"#EAF7F0",borderRadius:12,padding:13,marginBottom:12,alignItems:"center"},savedText:{color:COLORS.safe,fontWeight:"900",fontSize:12},safe:{backgroundColor:"#EAF7F0",borderColor:"#C7E8D5",borderWidth:1,borderRadius:RADIUS.lg,padding:18,flexDirection:"row",alignItems:"center",marginBottom:12},help:{backgroundColor:"#FFF5E5",borderColor:"#F0D59E",borderWidth:1,borderRadius:RADIUS.lg,padding:18,flexDirection:"row",alignItems:"center",marginBottom:12},choiceIcon:{fontSize:28,marginRight:13},choiceTitle:{fontSize:17,fontWeight:"900",color:COLORS.ink},choiceText:{fontSize:12,color:COLORS.muted,marginTop:3},emergency:{backgroundColor:COLORS.danger,borderRadius:RADIUS.lg,padding:17,alignItems:"center",marginBottom:12},emergencyText:{color:COLORS.white,fontSize:16,fontWeight:"900"},safePlaces:{backgroundColor:COLORS.navy,borderRadius:RADIUS.lg,padding:16,alignItems:"center",marginBottom:12},safePlacesText:{color:COLORS.white,fontWeight:"900"},guide:{backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.line,borderRadius:RADIUS.lg,padding:16,alignItems:"center"},guideText:{color:COLORS.ink,fontWeight:"800"}
});