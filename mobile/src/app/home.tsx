import { router } from "expo-router";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { alerts, safePlaces } from "../lib/data";
import { COLORS, RADIUS, SPACING } from "../lib/theme";

export default function Home() {
  const criticalAlert = alerts.find((a) => a.level === "Critical");

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good afternoon 👋</Text>
            <Text style={styles.title}>RESQ</Text>
          </View>

          <Pressable
            style={styles.settings}
            onPress={() => router.push("/settings" as any)}
          >
            <Text style={styles.settingsText}>⚙️</Text>
          </Pressable>
        </View>

        {/* LOCATION */}
        <View style={styles.locationCard}>
          <Text style={styles.locationIcon}>📍</Text>

          <View style={{ flex: 1 }}>
            <Text style={styles.locationLabel}>YOUR LOCATION</Text>
            <Text style={styles.location}>Delhi, India</Text>
          </View>

          <View style={styles.onlineBadge}>
            <View style={styles.dot} />
            <Text style={styles.onlineText}>ONLINE</Text>
          </View>
        </View>

        {/* CRITICAL ALERT */}
        {criticalAlert && (
          <Pressable
            style={styles.alertCard}
            onPress={() =>
              router.push(`/alert/${criticalAlert.id}` as any)
            }
          >
            <View style={styles.alertTop}>
              <View style={styles.alertIcon}>
                <Text>{criticalAlert.icon}</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.alertLevel}>CRITICAL ALERT</Text>
                <Text style={styles.alertTitle}>
                  {criticalAlert.title}
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </View>

            <Text style={styles.alertMessage}>
              {criticalAlert.message}
            </Text>

            <View style={styles.actionBox}>
              <Text style={styles.actionIcon}>⚠️</Text>
              <Text style={styles.actionText}>
                {criticalAlert.action}
              </Text>
            </View>
          </Pressable>
        )}

        {/* WHAT DO I DO */}
        <Text style={styles.sectionTitle}>What do I do now?</Text>

        <View style={styles.grid}>
          <Pressable
            style={styles.actionCard}
            onPress={() => router.push("/safety-guide" as any)}
          >
            <Text style={styles.actionEmoji}>🛡️</Text>
            <Text style={styles.actionCardTitle}>Safety Guide</Text>
            <Text style={styles.actionCardText}>
              Step-by-step emergency actions
            </Text>
          </Pressable>

          <Pressable
            style={styles.actionCard}
            onPress={() => router.push("/safe-places" as any)}
          >
            <Text style={styles.actionEmoji}>📍</Text>
            <Text style={styles.actionCardTitle}>Safe Places</Text>
            <Text style={styles.actionCardText}>
              Find nearby safe locations
            </Text>
          </Pressable>
        </View>

        {/* SOS */}
        <Pressable
          style={styles.sosCard}
          onPress={() => router.push("/sos" as any)}
        >
          <View style={styles.sosCircle}>
            <Text style={styles.sosEmoji}>🆘</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.sosTitle}>Emergency SOS</Text>
            <Text style={styles.sosText}>
              Need help? Choose what you need.
            </Text>
          </View>

          <Text style={styles.sosArrow}>›</Text>
        </Pressable>

        {/* SAFE PLACE */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Safe Places</Text>

          <Pressable
            onPress={() => router.push("/safe-places" as any)}
          >
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {safePlaces.slice(0, 2).map((place) => (
          <Pressable
            key={place.id}
            style={styles.placeCard}
            onPress={() =>
              router.push(`/safe-place/${place.id}` as any)
            }
          >
            <Text style={styles.placeIcon}>{place.icon}</Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.placeName}>{place.name}</Text>
              <Text style={styles.placeAddress}>
                {place.address}
              </Text>

              <View style={styles.placeMeta}>
                <Text style={styles.distance}>
                  📍 {place.distance}
                </Text>

                <Text style={styles.available}>
                  ● Available
                </Text>
              </View>
            </View>

            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ))}

        {/* OFFLINE */}
        <View style={styles.offlineCard}>
          <Text style={styles.offlineIcon}>📡</Text>

          <View style={{ flex: 1 }}>
            <Text style={styles.offlineTitle}>
              RESQ works offline
            </Text>
            <Text style={styles.offlineText}>
              Emergency information stays available even without
              internet.
            </Text>
          </View>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* BOTTOM NAV */}
      <View style={styles.bottomNav}>
        <Pressable style={styles.navItem}>
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={styles.navActive}>Home</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.push("/alerts" as any)}
        >
          <Text style={styles.navIcon}>🔔</Text>
          <Text style={styles.navText}>Alerts</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.push("/safe-places" as any)}
        >
          <Text style={styles.navIcon}>📍</Text>
          <Text style={styles.navText}>Places</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.push("/safety-guide" as any)}
        >
          <Text style={styles.navIcon}>🛡️</Text>
          <Text style={styles.navText}>Guide</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },

  container: {
    padding: SPACING.md,
    paddingBottom: 100,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.lg,
  },

  greeting: {
    fontSize: 14,
    color: COLORS.muted,
    marginBottom: 3,
  },

  title: {
    fontSize: 30,
    fontWeight: "900",
    color: COLORS.navy,
    letterSpacing: 1,
  },

  settings: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  settingsText: {
    fontSize: 21,
  },

  locationCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.line,
    marginBottom: SPACING.md,
  },

  locationIcon: {
    fontSize: 25,
    marginRight: 12,
  },

  locationLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.muted,
    letterSpacing: 1,
  },

  location: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.ink,
    marginTop: 2,
  },

  onlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F7EF",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.safe,
    marginRight: 5,
  },

  onlineText: {
    fontSize: 9,
    fontWeight: "800",
    color: COLORS.safe,
  },

  alertCard: {
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },

  alertTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  alertIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  alertLevel: {
    color: "#FFE8E8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },

  alertTitle: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: "800",
    marginTop: 3,
  },

  arrow: {
    fontSize: 30,
    color: COLORS.muted,
  },

  alertMessage: {
    color: COLORS.white,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },

  actionBox: {
    backgroundColor: "rgba(0,0,0,0.14)",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    marginTop: 14,
    alignItems: "center",
  },

  actionIcon: {
    fontSize: 18,
    marginRight: 8,
  },

  actionText: {
    color: COLORS.white,
    fontWeight: "800",
    flex: 1,
    lineHeight: 19,
  },

  sectionTitle: {
    color: COLORS.ink,
    fontSize: 19,
    fontWeight: "900",
    marginBottom: 12,
  },

  grid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: SPACING.md,
  },

  actionCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: 16,
    minHeight: 145,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  actionEmoji: {
    fontSize: 30,
    marginBottom: 12,
  },

  actionCardTitle: {
    color: COLORS.ink,
    fontSize: 15,
    fontWeight: "800",
  },

  actionCardText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 5,
  },

  sosCard: {
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.lg,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },

  sosCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.danger,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  sosEmoji: {
    fontSize: 25,
  },

  sosTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "900",
  },

  sosText: {
    color: "#CBD2ED",
    fontSize: 12,
    marginTop: 3,
  },

  sosArrow: {
    color: COLORS.white,
    fontSize: 30,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  seeAll: {
    color: COLORS.focus,
    fontWeight: "800",
    marginBottom: 12,
  },

  placeCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.line,
    marginBottom: 10,
  },

  placeIcon: {
    fontSize: 30,
    marginRight: 12,
  },

  placeName: {
    color: COLORS.ink,
    fontSize: 14,
    fontWeight: "800",
  },

  placeAddress: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 3,
  },

  placeMeta: {
    flexDirection: "row",
    gap: 12,
    marginTop: 7,
  },

  distance: {
    fontSize: 11,
    color: COLORS.focus,
    fontWeight: "700",
  },

  available: {
    fontSize: 11,
    color: COLORS.safe,
    fontWeight: "700",
  },

  offlineCard: {
    marginTop: 8,
    backgroundColor: "#EEF2FA",
    borderRadius: RADIUS.md,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
  },

  offlineIcon: {
    fontSize: 27,
    marginRight: 12,
  },

  offlineTitle: {
    color: COLORS.ink,
    fontSize: 13,
    fontWeight: "800",
  },

  offlineText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },

  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 76,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },

  navItem: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 60,
  },

  navIcon: {
    fontSize: 21,
    marginBottom: 3,
  },

  navActive: {
    fontSize: 10,
    fontWeight: "900",
    color: COLORS.navy,
  },

  navText: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.muted,
  },
});