import { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

import { api, clearSession, getStoredUser } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Card, IconTile, SectionHeader } from "@/src/components/ui";

export default function CRDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>({});
  const [notices, setNotices] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setUser(await getStoredUser());
    try {
      const [att, nts] = await Promise.all([
        api.attendanceSummary().catch(() => ({ overall_percent: 0 })),
        api.listNotices().catch(() => []),
      ]);
      setStats(att);
      setNotices((nts as any[]).slice(0, 3));
    } catch {}
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  const logout = async () => { await clearSession(); router.replace("/"); };

  // CR tiles — student features + admin-lite features (mark attendance, publish notices/events)
  const tiles = [
    { icon: "clipboard-check", label: "Mark Attendance", route: "/(cr)/attendance-mark", highlight: true },
    { icon: "bullhorn-outline", label: "Publish Notice", route: { pathname: "/(cr)/publish", params: { entity: "notices" } } as any, highlight: true },
    { icon: "calendar-plus", label: "Publish Event", route: { pathname: "/(cr)/publish", params: { entity: "events" } } as any, highlight: true },
    { icon: "account-circle", label: "Profile", route: "/(cr)/profile" },
    { icon: "chart-donut", label: "My Attendance", route: "/(cr)/my-attendance" },
    { icon: "file-pdf-box", label: "Notes", route: "/(cr)/notes" },
    { icon: "bullhorn", label: "Notices", route: "/(cr)/notices" },
    { icon: "calendar-clock", label: "Timetable", route: "/(cr)/timetable" },
    { icon: "calendar-star", label: "Events", route: "/(cr)/events" },
    { icon: "clipboard-text", label: "Assignments", route: "/(cr)/assignments" },
    { icon: "chart-line", label: "Results", route: "/(cr)/results" },
  ];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.brand }}>
        <LinearGradient colors={[colors.brand, "#1D4ED8"]} style={styles.header}>
          <View style={{ flex: 1 }}>
            <View style={styles.badge}>
              <MaterialCommunityIcons name="star-circle" size={14} color="#fff" />
              <Text style={styles.badgeText}>{user?.cr_role || "CR"} PORTAL</Text>
            </View>
            <Text style={styles.hi}>Hi, {user?.name?.split(" ")[0] || "CR"} 👋</Text>
            <Text style={styles.roll}>ID: {user?.student_id}</Text>
          </View>
          <Pressable testID="cr-logout-btn" onPress={logout} style={styles.iconBtn}>
            <MaterialCommunityIcons name="logout" size={20} color="#fff" />
          </Pressable>
        </LinearGradient>
      </SafeAreaView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Card style={styles.heroCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroLabel}>Class Representative Access</Text>
            <Text style={styles.heroTitle}>Mark attendance & publish updates</Text>
            <Text style={styles.heroSub}>Your class trusts you 💙</Text>
          </View>
          <View style={styles.heroIcon}>
            <MaterialCommunityIcons name="shield-star" size={30} color={colors.brand} />
          </View>
        </Card>

        <SectionHeader title="CR Actions" subtitle="Publish instantly to all classmates" />
        <View style={styles.grid}>
          {tiles.filter((t) => t.highlight).map((t) => (
            <IconTile
              key={t.label}
              testID={`cr-tile-${t.label.toLowerCase().replace(/\s+/g, "-")}`}
              icon={t.icon as any}
              label={t.label}
              onPress={() => router.push(t.route as any)}
            />
          ))}
        </View>

        <SectionHeader title="My College Feed" />
        <View style={styles.grid}>
          {tiles.filter((t) => !t.highlight).map((t) => (
            <IconTile
              key={t.label}
              testID={`cr-tile-${t.label.toLowerCase().replace(/\s+/g, "-")}`}
              icon={t.icon as any}
              label={t.label}
              onPress={() => router.push(t.route as any)}
            />
          ))}
        </View>

        <SectionHeader title="Latest Notices" />
        {notices.length === 0 ? (
          <Card><Text style={{ color: colors.muted }}>No notices yet.</Text></Card>
        ) : (
          notices.map((n) => (
            <Card key={n.id} style={{ marginBottom: spacing.sm }}>
              <Text style={styles.nTitle} numberOfLines={1}>{n.title}</Text>
              <Text style={styles.nBody} numberOfLines={2}>{n.body}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl,
    flexDirection: "row", alignItems: "center",
    borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg,
  },
  badge: {
    flexDirection: "row", alignSelf: "flex-start", alignItems: "center", gap: 4,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, marginBottom: 6,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  hi: { color: "#fff", fontSize: 20, fontWeight: "800" },
  roll: { color: "#DBEAFE", fontSize: 13, marginTop: 2 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center", justifyContent: "center",
  },
  heroCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.brandSecondary },
  heroLabel: { fontSize: 11, fontWeight: "800", color: colors.brand, textTransform: "uppercase" },
  heroTitle: { fontSize: 16, fontWeight: "800", color: colors.onSurface, marginTop: 4 },
  heroSub: { fontSize: 12, color: colors.onBrandSecondary, marginTop: 2 },
  heroIcon: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  nTitle: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  nBody: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
