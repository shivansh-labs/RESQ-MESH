import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function Auth() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>RESQ</Text>
        <Text style={styles.title}>Stay prepared. Stay safe.</Text>
        <Text style={styles.subtitle}>
          Your personal disaster preparedness and emergency communication
          system.
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push("/auth/register")}
        >
          <Text style={styles.primaryText}>Create Account</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push("/auth/login")}
        >
          <Text style={styles.secondaryText}>Log In</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.line} />
          <Text style={styles.or}>OR</Text>
          <View style={styles.line} />
        </View>

        <TouchableOpacity
          style={styles.emergencyButton}
          onPress={() => router.replace("/emergency" as any)}
        >
          <Text style={styles.emergencyIcon}>🚨</Text>
          <View>
            <Text style={styles.emergencyText}>Continue in Emergency</Text>
            <Text style={styles.emergencySubtext}>
              No account or login required
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <Text style={styles.note}>
        Emergency services remain accessible without signing in.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F8FC",
    padding: 24,
    justifyContent: "space-between",
  },

  header: {
    marginTop: 55,
  },

  logo: {
    color: "#16204D",
    fontSize: 42,
    fontWeight: "900",
    letterSpacing: 4,
  },

  title: {
    color: "#1B2140",
    fontSize: 27,
    fontWeight: "800",
    marginTop: 30,
    lineHeight: 34,
  },

  subtitle: {
    color: "#5B6480",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 12,
  },

  actions: {
    gap: 14,
  },

  primaryButton: {
    height: 56,
    backgroundColor: "#16204D",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  primaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  secondaryButton: {
    height: 56,
    borderWidth: 2,
    borderColor: "#16204D",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  secondaryText: {
    color: "#16204D",
    fontSize: 16,
    fontWeight: "700",
  },

  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 4,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#E1E6F2",
  },

  or: {
    color: "#7B839C",
    fontSize: 12,
    fontWeight: "700",
  },

  emergencyButton: {
    minHeight: 70,
    borderRadius: 14,
    backgroundColor: "#FFF0F0",
    borderWidth: 2,
    borderColor: "#C63B3B",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    gap: 14,
  },

  emergencyIcon: {
    fontSize: 27,
  },

  emergencyText: {
    color: "#C63B3B",
    fontSize: 16,
    fontWeight: "800",
  },

  emergencySubtext: {
    color: "#7B4A4A",
    fontSize: 12,
    marginTop: 3,
  },

  note: {
    color: "#7B839C",
    textAlign: "center",
    fontSize: 12,
    marginBottom: 10,
  },
});