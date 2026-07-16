import { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

import { api, clearSession } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Card, IconTile, SectionHeader, StatCard } from "@/src/components/ui";

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<any>({});
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setStats(await api.adminStats()); } catch {}
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  const logout = async () => { await clearSession(); router.replace("/"); };

  const modules: { icon: any; label: string; entity: string; color?: string }[] = [
    { icon: "clipboard-check", label: "Mark Attendance", entity: "__attendance" },
    { icon: "account-multiple", label: "Students", entity: "students" },
    { icon: "human-male-board", label: "Teachers", entity: "teachers" },
    { icon: "bullhorn", label: "Notices", entity: "notices" },
    { icon: "file-pdf-box", label: "Notes", entity: "notes" },
    { icon: "calendar-star", label: "Events", entity: "events" },
    { icon: "calendar-clock", label: "Timetable", entity: "timetable" },
    { icon: "clipboard-text", label: "Assignments", entity: "assignments" },
    { icon: "chart-line", label: "Results", entity: "results" },
    { icon: "star-circle", label: "Assign CR", entity: "__cr" },
  ];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.brand }}>
        <LinearGradient colors={[colors.brand, "#1D4ED8"]} style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hi}>Admin Console</Text>
            <Text style={styles.sub}>Manage your college in real-time</Text>
          </View>
          <Pressable testID="admin-logout-btn" onPress={logout} style={styles.iconBtn}>
            <MaterialCommunityIcons name="logout" size={20} color="#fff" />
          </Pressable>
        </LinearGradient>
      </SafeAreaView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.statsGrid}>
          <StatCard icon="account-multiple" label="Students" value={stats.students ?? 0} color={colors.brand} />
          <View style={{ width: spacing.md }} />
          <StatCard icon="human-male-board" label="Teachers" value={stats.teachers ?? 0} color={colors.success} />
        </View>
        <View style={[styles.statsGrid, { marginTop: spacing.md }]}>
          <StatCard icon="bullhorn" label="Notices" value={stats.notices ?? 0} color={colors.warning} />
          <View style={{ width: spacing.md }} />
          <StatCard icon="calendar-star" label="Events" value={stats.events ?? 0} color={colors.info} />
        </View>

        <SectionHeader title="Manage" subtitle="Publish instantly to all students" />
        <View style={styles.grid}>
          {modules.map((m) => (
            <IconTile
              key={m.entity}
              testID={`admin-tile-${m.entity}`}
              icon={m.icon}
              label={m.label}
              onPress={() => {
                if (m.entity === "__attendance") router.push("/(admin)/attendance-mark");
                else if (m.entity === "__cr") router.push("/(admin)/assign-cr");
                else router.push({ pathname: "/(admin)/manage", params: { entity: m.entity } });
              }}
            />
          ))}
        </View>

        <SectionHeader title="Settings" />
        <Card style={{ padding: 0 }}>
          <Pressable style={styles.settingRow} onPress={logout}>
            <MaterialCommunityIcons name="logout" size={20} color={colors.error} />
            <Text style={[styles.settingText, { color: colors.error }]}>Sign out</Text>
          </Pressable>
        </Card>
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
  hi: { color: "#fff", fontSize: 22, fontWeight: "800" },
  sub: { color: "#DBEAFE", fontSize: 13, marginTop: 2 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center", justifyContent: "center",
  },
  statsGrid: { flexDirection: "row" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  settingRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    padding: spacing.lg,
  },
  settingText: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
});
