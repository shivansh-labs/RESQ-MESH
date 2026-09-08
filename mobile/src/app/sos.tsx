import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function SOS() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>🆘 SOS</Text>
      <Text style={styles.text}>Emergency assistance screen</Text>

      <TouchableOpacity style={styles.button}>
        <Text style={styles.buttonText}>I NEED HELP</Text>
      </TouchableOpacity>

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
    backgroundColor: "#16204D",
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
  },
  text: {
    color: "#fff",
    textAlign: "center",
    marginVertical: 20,
    fontSize: 17,
  },
  button: {
    backgroundColor: "#C63B3B",
    padding: 20,
    borderRadius: 14,
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "800",
    fontSize: 18,
  },
  back: {
    color: "#fff",
    textAlign: "center",
    marginTop: 30,
    fontSize: 16,
  },
});