import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Alert } from "../lib/types";
import { COLORS, RADIUS, SPACING } from "../lib/theme";

export default function AlertCard({ alert, onPress }: { alert: Alert; onPress:()=>void }) {
  const critical=alert.level==="Critical";
  return <Pressable onPress={onPress} style={({pressed})=>[styles.card,pressed&&{opacity:.75},critical&&styles.critical]}>
    <View style={styles.icon}><Text style={{fontSize:28}}>{alert.icon}</Text></View>
    <View style={{flex:1}}>
      <View style={styles.row}><Text style={styles.level}>{alert.level}</Text><Text style={styles.time}>{alert.issuedAt}</Text></View>
      <Text style={styles.title}>{alert.title}</Text>
      <Text style={styles.message} numberOfLines={2}>{alert.message}</Text>
      <Text style={styles.location}>📍 {alert.location} · {alert.distance}</Text>
    </View>
    <Text style={styles.arrow}>›</Text>
  </Pressable>;
}
const styles=StyleSheet.create({
  card:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,padding:SPACING.md,marginBottom:SPACING.md,borderWidth:1,borderColor:COLORS.line,flexDirection:"row",alignItems:"center"},
  critical:{borderColor:"#F1B8B8"},
  icon:{width:52,height:52,borderRadius:16,backgroundColor:"#EEF2FF",alignItems:"center",justifyContent:"center",marginRight:12},
  row:{flexDirection:"row",justifyContent:"space-between"},
  level:{fontSize:10,fontWeight:"900",color:COLORS.danger},
  time:{fontSize:10,color:COLORS.muted},
  title:{fontSize:16,fontWeight:"800",color:COLORS.ink,marginTop:4},
  message:{fontSize:12,color:COLORS.muted,lineHeight:17,marginTop:3},
  location:{fontSize:11,color:COLORS.muted,marginTop:6},
  arrow:{fontSize:28,color:COLORS.muted,marginLeft:5}
});