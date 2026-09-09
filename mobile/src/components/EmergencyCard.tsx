import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { COLORS, RADIUS } from "../lib/theme";

export default function EmergencyCard({onPress}:{onPress:()=>void}) {
  return <Pressable onPress={onPress} style={({pressed})=>[styles.card,pressed&&{opacity:.8}]}>
    <Text style={styles.icon}>🚨</Text>
    <Text style={styles.title}>Emergency SOS</Text>
    <Text style={styles.text}>Open emergency assistance options</Text>
  </Pressable>;
}
const styles=StyleSheet.create({
  card:{backgroundColor:COLORS.danger,borderRadius:RADIUS.lg,padding:18,flexDirection:"row",alignItems:"center",marginBottom:16},
  icon:{fontSize:28,marginRight:12},
  title:{color:COLORS.white,fontSize:16,fontWeight:"900"},
  text:{color:"#FFE9E9",fontSize:10,position:"absolute",left:58,top:40}
});