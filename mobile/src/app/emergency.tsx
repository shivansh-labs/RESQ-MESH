import React from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../lib/theme";

export default function Emergency() {
  const router=useRouter();
  return <View style={styles.container}>
    <View style={styles.header}><Pressable onPress={()=>router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>Emergency</Text></View>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}><Text style={styles.heroIcon}>🚨</Text><Text style={styles.heroTitle}>What is your situation?</Text><Text style={styles.heroText}>Choose the option that best describes your situation.</Text></View>
      <Pressable style={[styles.choice,styles.safe]} onPress={()=>router.push("/sos?status=safe" as any)}><Text style={styles.choiceIcon}>✅</Text><View><Text style={styles.choiceTitle}>I am safe</Text><Text style={styles.choiceText}>Mark your status as safe.</Text></View></Pressable>
      <Pressable style={[styles.choice,styles.help]} onPress={()=>router.push("/sos?status=help" as any)}><Text style={styles.choiceIcon}>🆘</Text><View><Text style={styles.choiceTitle}>I need help</Text><Text style={styles.choiceText}>Open assistance options.</Text></View></Pressable>
      <Pressable style={[styles.choice,styles.emergency]} onPress={()=>router.push("/sos?status=emergency" as any)}><Text style={styles.choiceIcon}>🚨</Text><View><Text style={styles.choiceTitle}>Emergency</Text><Text style={styles.choiceText}>Open the emergency response screen.</Text></View></Pressable>
      <Text style={styles.note}>This prototype does not send a real SOS yet.</Text>
    </ScrollView>
  </View>;
}
const styles=StyleSheet.create({
  container:{flex:1,backgroundColor:COLORS.paper},header:{backgroundColor:COLORS.navy,paddingTop:55,paddingHorizontal:16,paddingBottom:22,flexDirection:"row",alignItems:"center"},
  back:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.navy2,alignItems:"center",justifyContent:"center",marginRight:12},backText:{color:COLORS.white,fontSize:34},headerTitle:{color:COLORS.white,fontSize:23,fontWeight:"900"},
  content:{padding:16,paddingBottom:40},hero:{backgroundColor:COLORS.card,borderRadius:RADIUS.xl,padding:25,alignItems:"center",marginBottom:18},heroIcon:{fontSize:48},heroTitle:{fontSize:22,fontWeight:"900",color:COLORS.ink,marginTop:10},heroText:{color:COLORS.muted,textAlign:"center",marginTop:5},
  choice:{borderRadius:RADIUS.lg,padding:18,flexDirection:"row",alignItems:"center",marginBottom:12,borderWidth:1},safe:{backgroundColor:"#EAF7F0",borderColor:"#C7E8D5"},help:{backgroundColor:"#FFF5E5",borderColor:"#F0D59E"},emergency:{backgroundColor:"#FFF0F0",borderColor:"#E8B5B5"},
  choiceIcon:{fontSize:28,marginRight:15},choiceTitle:{fontSize:17,fontWeight:"900",color:COLORS.ink},choiceText:{fontSize:12,color:COLORS.muted,marginTop:3},note:{textAlign:"center",color:COLORS.muted,fontSize:11,marginTop:12}
});