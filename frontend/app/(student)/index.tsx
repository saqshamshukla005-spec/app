import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

import { api, clearSession, getStoredUser } from "@/src/api";
import { colors, radius, shadow, spacing } from "@/src/theme";
import { Card, IconTile, SectionHeader } from "@/src/components/ui";

export default function StudentDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [attendance, setAttendance] = useState<any>(null);
  const [notices, setNotices] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const u = await getStoredUser();
      setUser(u);
      const [att, nts] = await Promise.all([
        api.attendanceSummary().catch(() => ({ overall_percent: 0 })),
        api.listNotices().catch(() => []),
      ]);
      setAttendance(att);
      setNotices((nts as any[]).slice(0, 3));
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const logout = async () => {
    await clearSession();
    router.replace("/");
  };

  const tiles = [
    { icon: "account-circle", label: "Profile", route: "/(student)/profile" },
    { icon: "chart-donut", label: "Attendance", route: "/(student)/attendance" },
    { icon: "file-pdf-box", label: "Notes", route: "/(student)/notes" },
    { icon: "bullhorn", label: "Notices", route: "/(student)/notices" },
    { icon: "calendar-star", label: "Events", route: "/(student)/events" },
    { icon: "calendar-clock", label: "Timetable", route: "/(student)/timetable" },
    { icon: "clipboard-text", label: "Assignments", route: "/(student)/assignments" },
    { icon: "chart-line", label: "Results", route: "/(student)/results" },
  ];

  const pct = attendance?.overall_percent ?? 0;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.brand }}>
        <LinearGradient colors={[colors.brand, "#1D4ED8"]} style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hi}>Hi, {user?.name?.split(" ")[0] || "Student"} 👋</Text>
            <Text style={styles.roll}>ID: {user?.student_id}</Text>
          </View>
          <Pressable testID="logout-btn" onPress={logout} style={styles.iconBtn}>
            <MaterialCommunityIcons name="logout" size={20} color="#fff" />
          </Pressable>
        </LinearGradient>
      </SafeAreaView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Card style={styles.attCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.attLabel}>Overall Attendance</Text>
            <Text style={styles.attValue}>{pct}%</Text>
            <Text style={styles.attSub}>
              {attendance?.present ?? 0} / {attendance?.total_classes ?? 0} classes
            </Text>
          </View>
          <View style={styles.attRing}>
            <MaterialCommunityIcons name="chart-donut" size={44} color={colors.brand} />
          </View>
        </Card>

        <SectionHeader title="Quick Access" />
        <View style={styles.grid}>
          {tiles.map((t) => (
            <IconTile
              key={t.route}
              testID={`tile-${t.label.toLowerCase()}`}
              icon={t.icon as any}
              label={t.label}
              onPress={() => router.push(t.route as any)}
            />
          ))}
        </View>

        <SectionHeader
          title="Latest Notices"
          right={
            <Pressable onPress={() => router.push("/(student)/notices")}>
              <Text style={styles.link}>See all</Text>
            </Pressable>
          }
        />
        {notices.length === 0 ? (
          <Card>
            <Text style={styles.muted}>No notices yet.</Text>
          </Card>
        ) : (
          notices.map((n) => (
            <Card key={n.id} style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <View style={styles.noticeIcon}>
                  <MaterialCommunityIcons name="bullhorn" size={20} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.noticeTitle} numberOfLines={1}>
                    {n.title}
                  </Text>
                  <Text style={styles.noticeBody} numberOfLines={2}>
                    {n.body}
                  </Text>
                </View>
              </View>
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  hi: { color: "#fff", fontSize: 20, fontWeight: "800" },
  roll: { color: "#DBEAFE", fontSize: 13, marginTop: 2 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  attCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.brandSecondary,
  },
  attLabel: { fontSize: 13, color: colors.onBrandSecondary, fontWeight: "600" },
  attValue: {
    fontSize: 38,
    fontWeight: "900",
    color: colors.brand,
    marginTop: 4,
    letterSpacing: -1,
  },
  attSub: { fontSize: 12, color: colors.muted },
  attRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  link: { color: colors.brand, fontWeight: "700", fontSize: 13 },
  muted: { color: colors.muted, fontSize: 13 },
  noticeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  noticeTitle: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  noticeBody: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
