import React from "react";
import { View, ScrollView, StyleSheet } from "react-native";
import { COLORS, SPACING } from "../lib/theme";

export default function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  if (!scroll) return <View style={styles.container}>{children}</View>;
  return <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>{children}</ScrollView>;
}
const styles=StyleSheet.create({container:{flex:1,backgroundColor:COLORS.paper},content:{padding:SPACING.md,paddingBottom:45}});
