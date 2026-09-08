import { router } from "expo-router";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function Login() {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>‹ Back</Text>
      </TouchableOpacity>

      <Text style={styles.logo}>RESQ</Text>
      <Text style={styles.title}>Welcome back</Text>
      <Text style={styles.subtitle}>
        Log in to access your personalized RESQ experience.
      </Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Email address"
          placeholderTextColor="#8A91A8"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#8A91A8"
          secureTextEntry
        />

        <TouchableOpacity>
          <Text style={styles.forgot}>Forgot password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/home")}
        >
          <Text style={styles.buttonText}>Log In</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.emergency}
         onPress={() => router.replace("/emergency" as any)}
        >
          <Text style={styles.emergencyText}>🚨 Emergency Access</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={() => router.replace("/auth/register")}>
        <Text style={styles.register}>
          Don't have an account? <Text style={styles.bold}>Create one</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F8FC",
    padding: 24,
  },
  back: {
    color: "#16204D",
    fontSize: 17,
    fontWeight: "600",
    marginTop: 15,
  },
  logo: {
    color: "#16204D",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 3,
    marginTop: 45,
  },
  title: {
    color: "#1B2140",
    fontSize: 28,
    fontWeight: "800",
    marginTop: 24,
  },
  subtitle: {
    color: "#5B6480",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  form: {
    marginTop: 35,
    gap: 14,
  },
  input: {
    height: 56,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E1E6F2",
    borderRadius: 14,
    paddingHorizontal: 16,
    color: "#1B2140",
    fontSize: 15,
  },
  forgot: {
    color: "#2B6CF6",
    fontWeight: "600",
    textAlign: "right",
  },
  button: {
    height: 56,
    backgroundColor: "#16204D",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  emergency: {
    height: 52,
    borderRadius: 14,
    backgroundColor: "#FFF0F0",
    borderWidth: 1,
    borderColor: "#C63B3B",
    alignItems: "center",
    justifyContent: "center",
  },
  emergencyText: {
    color: "#C63B3B",
    fontWeight: "800",
  },
  register: {
    color: "#5B6480",
    textAlign: "center",
    marginTop: "auto",
    marginBottom: 25,
  },
  bold: {
    color: "#16204D",
    fontWeight: "800",
  },
});