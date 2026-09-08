import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function SafetyGuide() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>🛡️ Safety Guide</Text>
      <Text style={styles.text}>
        Emergency safety instructions will appear here.
      </Text>

      <TouchableOpacity onPress={() => router.replace("/emergency" as any)}>
        <Text style={styles.back}>← Back</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F6F8FC",
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#16204D",
    textAlign: "center",
  },
  text: {
    textAlign: "center",
    marginVertical: 20,
    fontSize: 17,
  },
  back: {
    textAlign: "center",
    color: "#16204D",
    fontWeight: "700",
    fontSize: 17,
  },
});