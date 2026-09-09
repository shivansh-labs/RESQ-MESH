import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { COLORS, RADIUS } from "../lib/theme";

export default function ActionButton({title,onPress,variant="primary"}:{title:string;onPress:()=>void;variant?:"primary"|"danger"|"outline"}) {
  return <Pressable onPress={onPress} style={({pressed})=>[styles.base,styles[variant],pressed&&{opacity:.75}]}>
    <Text style={[styles.text,variant==="outline"&&styles.outlineText]}>{title}</Text>
  </Pressable>;
}
const styles=StyleSheet.create({
  base:{borderRadius:RADIUS.lg,padding:16,alignItems:"center",marginBottom:12},
  primary:{backgroundColor:COLORS.navy},danger:{backgroundColor:COLORS.danger},outline:{backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.line},
  text:{color:COLORS.white,fontWeight:"900",fontSize:15},outlineText:{color:COLORS.ink}
});