import React from "react";
import { Pressable, View, Text, StyleSheet } from "react-native";
import { SafePlace } from "../lib/types";
import { COLORS, RADIUS, SPACING } from "../lib/theme";

export default function SafePlaceCard({place,onPress}:{place:SafePlace;onPress:()=>void}) {
  return <Pressable onPress={onPress} style={styles.card}>
    <View style={styles.icon}><Text style={{fontSize:26}}>{place.icon}</Text></View>
    <View style={{flex:1}}>
      <Text style={styles.name}>{place.name}</Text>
      <Text style={styles.type}>{place.type}</Text>
      <Text style={styles.meta}>📍 {place.distance} · 👥 {place.capacity}</Text>
    </View>
    <Text style={styles.arrow}>›</Text>
  </Pressable>;
}
const styles=StyleSheet.create({
  card:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,padding:SPACING.md,marginBottom:12,borderWidth:1,borderColor:COLORS.line,flexDirection:"row",alignItems:"center"},
  icon:{width:50,height:50,borderRadius:15,backgroundColor:"#EEF2FF",alignItems:"center",justifyContent:"center",marginRight:12},
  name:{fontSize:15,fontWeight:"800",color:COLORS.ink},type:{fontSize:11,color:COLORS.focus,fontWeight:"700",marginTop:2},meta:{fontSize:11,color:COLORS.muted,marginTop:6},arrow:{fontSize:28,color:COLORS.muted}
});