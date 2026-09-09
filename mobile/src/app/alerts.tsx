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

import { alerts } from "../lib/data";
import { COLORS, RADIUS, SPACING } from "../lib/theme";

export default function Alerts() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Alerts</Text>
            <Text style={styles.subtitle}>
              Warnings relevant to your area
            </Text>
          </View>

          <View style={styles.count}>
            <Text style={styles.countText}>{alerts.length}</Text>
          </View>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>Monitoring active</Text>
            <Text style={styles.statusText}>
              RESQ is showing alerts currently relevant to your location.
            </Text>
          </View>
        </View>

        <View style={styles.filterRow}>
          <View style={styles.filterActive}>
            <Text style={styles.filterActiveText}>All</Text>
          </View>

          <View style={styles.filter}>
            <Text style={styles.filterText}>Critical</Text>
          </View>

          <View style={styles.filter}>
            <Text style={styles.filterText}>Warning</Text>
          </View>
        </View>

        {alerts.map((alert) => {
          const critical = alert.level === "Critical";
          const warning = alert.level === "Warning";

          return (
            <Pressable
              key={alert.id}
              style={[
                styles.alertCard,
                critical && styles.criticalCard,
              ]}
              onPress={() =>
                router.push(`/alert/${alert.id}` as any)
              }
            >
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.icon,
                    critical && styles.criticalIcon,
                    warning && styles.warningIcon,
                  ]}
                >
                  <Text style={styles.iconText}>{alert.icon}</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.levelRow}>
                    <Text
                      style={[
                        styles.level,
                        critical && styles.criticalText,
                        warning && styles.warningText,
                      ]}
                    >
                      {alert.level.toUpperCase()}
                    </Text>

                    <Text style={styles.time}>
                      {alert.issuedAt}
                    </Text>
                  </View>

                  <Text style={styles.alertTitle}>
                    {alert.title}
                  </Text>
                </View>

                <Text style={styles.arrow}>›</Text>
              </View>

              <Text style={styles.message}>{alert.message}</Text>

              <View style={styles.locationRow}>
                <Text style={styles.location}>
                  📍 {alert.location}
                </Text>

                <Text style={styles.distance}>
                  {alert.distance}
                </Text>
              </View>

              <View style={styles.action}>
                <Text style={styles.actionLabel}>WHAT TO DO</Text>
                <Text style={styles.actionText}>
                  {alert.action}
                </Text>
              </View>
            </Pressable>
          );
        })}

        <View style={styles.info}>
          <Text style={styles.infoIcon}>ℹ️</Text>
          <Text style={styles.infoText}>
            Always follow instructions from verified emergency
            authorities. RESQ is designed to help you understand
            and act on warnings.
          </Text>
        </View>
      </ScrollView>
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
    paddingBottom: 35,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },

  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.card,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  backText: {
    fontSize: 32,
    color: COLORS.ink,
    marginTop: -4,
  },

  title: {
    fontSize: 27,
    fontWeight: "900",
    color: COLORS.ink,
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 2,
  },

  count: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 9,
    borderRadius: 18,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },

  countText: {
    color: COLORS.white,
    fontWeight: "900",
  },

  statusCard: {
    backgroundColor: "#E8F7EF",
    borderRadius: RADIUS.md,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },

  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.safe,
    marginRight: 12,
  },

  statusTitle: {
    color: COLORS.safe,
    fontWeight: "900",
    fontSize: 14,
  },

  statusText: {
    color: "#456052",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },

  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },

  filterActive: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
  },

  filterActiveText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },

  filter: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  filterText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
  },

  alertCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: COLORS.line,
  },

  criticalCard: {
    borderColor: "#E8A0A0",
    borderWidth: 1.5,
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  icon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: "#EEF2FA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  criticalIcon: {
    backgroundColor: "#FDECEC",
  },

  warningIcon: {
    backgroundColor: "#FFF3DF",
  },

  iconText: {
    fontSize: 26,
  },

  levelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  level: {
    color: COLORS.focus,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  criticalText: {
    color: COLORS.danger,
  },

  warningText: {
    color: COLORS.watch,
  },

  time: {
    color: COLORS.muted,
    fontSize: 9,
  },

  alertTitle: {
    color: COLORS.ink,
    fontSize: 17,
    fontWeight: "900",
    marginTop: 4,
  },

  arrow: {
    color: COLORS.muted,
    fontSize: 28,
  },

  message: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 13,
  },

  locationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 13,
    alignItems: "center",
  },

  location: {
    color: COLORS.ink,
    fontSize: 11,
    fontWeight: "700",
    flex: 1,
  },

  distance: {
    color: COLORS.focus,
    fontSize: 11,
    fontWeight: "800",
  },

  action: {
    marginTop: 13,
    backgroundColor: "#F6F8FC",
    borderRadius: 10,
    padding: 11,
  },

  actionLabel: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  actionText: {
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },

  info: {
    flexDirection: "row",
    backgroundColor: "#EEF2FA",
    borderRadius: RADIUS.md,
    padding: 14,
    marginTop: 4,
  },

  infoIcon: {
    fontSize: 17,
    marginRight: 9,
  },

  infoText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
  },
});