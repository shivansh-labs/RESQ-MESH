import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { safetyGuides } from "../lib/data";
import { COLORS, RADIUS } from "../lib/theme";

export default function SafetyGuide() {
 const router=useRouter(); const types=Object.keys(safetyGuides); const [selected,setSelected]=useState(types[0]);
 return <View style={styles.container}>
  <View style={styles.header}><Pressable onPress={()=>router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><View><Text style={styles.title}>Safety Guide</Text><Text style={styles.subtitle}>Quick emergency measures</Text></View></View>
  <ScrollView contentContainerStyle={styles.content} horizontal={false}>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>{types.map(t=><Pressable key={t} onPress={()=>setSelected(t)} style={[styles.tab,selected===t&&styles.activeTab]}><Text style={[styles.tabText,selected===t&&styles.activeTabText]}>{t}</Text></Pressable>)}</ScrollView>
   <View style={styles.intro}><Text style={styles.introTitle}>If a {selected} situation occurs</Text><Text style={styles.introText}>Follow simple, calm and verified safety measures.</Text></View>
   {safetyGuides[selected].map((s,i)=><View key={s.id} style={styles.step}><View style={styles.number}><Text style={styles.numberText}>{i+1}</Text></View><Text style={styles.stepIcon}>{s.icon}</Text><View style={{flex:1}}><Text style={styles.stepTitle}>{s.title}</Text><Text style={styles.stepText}>{s.description}</Text></View></View>)}
   <View style={styles.emergency}><Text style={styles.emergencyTitle}>🚨 Need immediate assistance?</Text><Pressable onPress={()=>router.push("/sos" as any)}><Text style={styles.emergencyLink}>Open SOS options →</Text></Pressable></View>
  </ScrollView>
 </View>;
}
const styles=StyleSheet.create({
 container:{flex:1,backgroundColor:COLORS.paper},header:{backgroundColor:COLORS.navy,paddingTop:55,paddingHorizontal:16,paddingBottom:22,flexDirection:"row",alignItems:"center"},back:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.navy2,alignItems:"center",justifyContent:"center",marginRight:12},backText:{color:COLORS.white,fontSize:34},title:{color:COLORS.white,fontSize:25,fontWeight:"800"},subtitle:{color:"#DCE3FF",fontSize:12},content:{padding:16,paddingBottom:45},tabs:{marginBottom:15},tab:{backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.line,borderRadius:20,paddingHorizontal:14,paddingVertical:9,marginRight:8},activeTab:{backgroundColor:COLORS.navy,borderColor:COLORS.navy},tabText:{color:COLORS.muted,fontSize:12,fontWeight:"800"},activeTabText:{color:COLORS.white},intro:{backgroundColor:"#EAF1FF",borderRadius:RADIUS.lg,padding:17,marginBottom:14},introTitle:{fontSize:17,fontWeight:"900",color:COLORS.ink},introText:{fontSize:12,color:COLORS.muted,marginTop:4},step:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,padding:15,marginBottom:10,borderWidth:1,borderColor:COLORS.line,flexDirection:"row",alignItems:"center"},number:{width:28,height:28,borderRadius:14,backgroundColor:COLORS.navy,alignItems:"center",justifyContent:"center",marginRight:8},numberText:{color:COLORS.white,fontWeight:"900",fontSize:12},stepIcon:{fontSize:25,marginRight:11},stepTitle:{color:COLORS.ink,fontWeight:"900",fontSize:14},stepText:{color:COLORS.muted,fontSize:12,lineHeight:18,marginTop:3},emergency:{backgroundColor:"#FFF0F0",borderRadius:RADIUS.lg,padding:17,marginTop:5},emergencyTitle:{fontWeight:"900",color:COLORS.ink},emergencyLink:{color:COLORS.danger,fontWeight:"900",marginTop:8}
});