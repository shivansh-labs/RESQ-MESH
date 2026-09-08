import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function Emergency() {
  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.warning}>🚨 EMERGENCY ACCESS</Text>

        <Text style={styles.title}>You don't need an account.</Text>

        <Text style={styles.subtitle}>
          Essential disaster information and emergency features are available
          immediately.
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.danger}
          onPress={() => router.replace("/home")}
        >
          <Text style={styles.dangerText}>View Active Alerts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/safety-guide" as any)}
        >
          <Text style={styles.cardTitle}>🛡 Safety Guide</Text>
          <Text style={styles.cardText}>
            Immediate protective actions for disasters.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/safe-places" as any)}
        >
          <Text style={styles.cardTitle}>📍 Find Safe Places</Text>
          <Text style={styles.cardText}>
            Locate nearby shelters and emergency centres.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sos}
          onPress={() => router.push("/sos" as any)}
        >
          <Text style={styles.sosText}>🆘 I NEED HELP</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={() => router.replace("/auth")}>
        <Text style={styles.back}>Back to account options</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111111",
    padding: 24,
    justifyContent: "space-between",
  },
  warning: {
    color: "#FF5A5A",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 20,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "900",
    marginTop: 25,
    lineHeight: 38,
  },
  subtitle: {
    color: "#D0D0D0",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 12,
  },
  actions: {
    gap: 12,
  },
  danger: {
    height: 58,
    backgroundColor: "#C63B3B",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dangerText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
  },
  card: {
    backgroundColor: "#202020",
    borderWidth: 1,
    borderColor: "#444444",
    borderRadius: 14,
    padding: 17,
  },
  cardTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  cardText: {
    color: "#BDBDBD",
    fontSize: 13,
    marginTop: 5,
    lineHeight: 19,
  },
  sos: {
    height: 60,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sosText: {
    color: "#B00000",
    fontSize: 18,
    fontWeight: "900",
  },
  back: {
    color: "#AAAAAA",
    textAlign: "center",
    marginBottom: 20,
  },
});