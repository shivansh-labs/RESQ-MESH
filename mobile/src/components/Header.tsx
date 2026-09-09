import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { COLORS, SPACING } from "../lib/theme";

export default function Header({ title, subtitle, back = false }: { title: string; subtitle?: string; back?: boolean }) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      {back && <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>}
      <View>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  header:{backgroundColor:COLORS.navy,paddingTop:55,paddingHorizontal:SPACING.md,paddingBottom:SPACING.lg,flexDirection:"row",alignItems:"center"},
  back:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.navy2,alignItems:"center",justifyContent:"center",marginRight:12},
  backText:{color:COLORS.white,fontSize:34,lineHeight:38},
  title:{color:COLORS.white,fontSize:25,fontWeight:"800"},
  subtitle:{color:"#DCE3FF",marginTop:3,fontSize:13}
});