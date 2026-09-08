import { router } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";

export default function Index() {
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/auth");
    }, 1800);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>RESQ</Text>
      <Text style={styles.tagline}>
        Emergency • Safety • Resilience
      </Text>

      <View style={styles.loader}>
        <View style={styles.loaderDot} />
      </View>

      <Text style={styles.footer}>Be prepared. Stay safe.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#16204D",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },

  logo: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "900",
    letterSpacing: 5,
  },

  tagline: {
    color: "#DDE3FF",
    fontSize: 15,
    marginTop: 10,
    textAlign: "center",
  },

  loader: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    marginTop: 45,
    alignItems: "center",
    justifyContent: "center",
  },

  loaderDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#F2994A",
  },

  footer: {
    position: "absolute",
    bottom: 40,
    color: "#BFC8E8",
    fontSize: 13,
  },
});