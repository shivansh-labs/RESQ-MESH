import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { COLORS } from "../lib/theme";

export default function BottomNav() {
  const router=useRouter();
  const path=usePathname();
  const items=[
    {label:"Home",icon:"⌂",route:"/home"},
    {label:"Alerts",icon:"🔔",route:"/alerts"},
    {label:"Safe",icon:"🛡️",route:"/safe-places"},
    {label:"SOS",icon:"🚨",route:"/sos"}
  ];
  return <View style={styles.bar}>{items.map(item=>{
    const active=path===item.route;
    return <Pressable key={item.route} style={styles.item} onPress={()=>router.push(item.route as any)}>
      <Text style={[styles.icon,active&&styles.active]}>{item.icon}</Text>
      <Text style={[styles.label,active&&styles.active]}>{item.label}</Text>
    </Pressable>;
  })}</View>;
}
const styles=StyleSheet.create({
  bar:{height:74,backgroundColor:COLORS.white,borderTopWidth:1,borderTopColor:COLORS.line,flexDirection:"row",alignItems:"center",justifyContent:"space-around",paddingBottom:7},
  item:{alignItems:"center",justifyContent:"center",minWidth:65},
  icon:{fontSize:22,color:COLORS.muted},
  label:{fontSize:10,color:COLORS.muted,fontWeight:"700",marginTop:3},
  active:{color:COLORS.navy}
});