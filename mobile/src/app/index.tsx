import React, { useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { getUser } from "../lib/storage";
import { COLORS } from "../lib/theme";

export default function Index() {
  const router=useRouter();
  useEffect(()=>{ getUser().then(user=>{ if(user) router.replace("/home" as any); }); },[]);
  return <View style={styles.container}>
    <Text style={styles.logo}>RESQ</Text>
    <Text style={styles.tag}>Emergency awareness & safety</Text>
    <View style={styles.card}>
      <Text style={styles.title}>Need help quickly?</Text>
      <Text style={styles.text}>You can access emergency options without signing in.</Text>
      <Pressable style={styles.sos} onPress={()=>router.push("/emergency" as any)}><Text style={styles.sosText}>🚨 EMERGENCY</Text></Pressable>
      <Pressable style={styles.primary} onPress={()=>router.push("/auth" as any)}><Text style={styles.primaryText}>Sign in / Register</Text></Pressable>
      <Pressable onPress={()=>router.replace("/home" as any)}><Text style={styles.skip}>Continue as guest</Text></Pressable>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  container:{flex:1,backgroundColor:COLORS.navy,alignItems:"center",justifyContent:"center",padding:24},
  logo:{color:COLORS.white,fontSize:48,fontWeight:"900",letterSpacing:3},tag:{color:"#DCE3FF",marginTop:5,marginBottom:30},
  card:{width:"100%",backgroundColor:COLORS.white,borderRadius:28,padding:24},title:{fontSize:22,fontWeight:"900",color:COLORS.ink},text:{color:COLORS.muted,lineHeight:20,marginTop:7,marginBottom:20},
  sos:{backgroundColor:COLORS.danger,borderRadius:16,padding:17,alignItems:"center",marginBottom:12},sosText:{color:COLORS.white,fontWeight:"900",fontSize:16},
  primary:{backgroundColor:COLORS.navy,borderRadius:16,padding:15,alignItems:"center"},primaryText:{color:COLORS.white,fontWeight:"800"},skip:{textAlign:"center",color:COLORS.focus,fontWeight:"700",marginTop:18}
});