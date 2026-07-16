import { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function Attendance() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSummary(await api.attendanceSummary());
    } catch {}
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const bySubject: [string, any][] = summary?.by_subject
    ? Object.entries(summary.by_subject)
    : [];

  return (
    <Screen>
      <ScreenHeader title="Attendance" />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} />
      ) : !summary || summary.total_classes === 0 ? (
        <EmptyState icon="chart-donut-variant" title="No attendance yet" subtitle="Attendance records will show here" />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}>
          <Card style={{ backgroundColor: colors.brand }}>
            <Text style={styles.heroLabel}>Overall Attendance</Text>
            <Text style={styles.heroValue}>{summary.overall_percent}%</Text>
            <Text style={styles.heroSub}>
              {summary.present} present of {summary.total_classes} classes
            </Text>
          </Card>
          {bySubject.map(([subj, v]) => {
            const pct = v.total ? Math.round((v.present / v.total) * 100) : 0;
            return (
              <Card key={subj}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <View style={styles.subjIcon}>
                    <MaterialCommunityIcons name="book-open-variant" size={20} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subjName}>{subj}</Text>
                    <View style={styles.barBg}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${pct}%`,
                            backgroundColor: pct >= 75 ? colors.success : pct >= 50 ? colors.warning : colors.error,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.subjMeta}>
                      {v.present}/{v.total} classes
                    </Text>
                  </View>
                  <Text style={styles.pct}>{pct}%</Text>
                </View>
              </Card>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroLabel: { color: "#DBEAFE", fontSize: 13, fontWeight: "600" },
  heroValue: { color: "#fff", fontSize: 44, fontWeight: "900", marginTop: 4, letterSpacing: -1 },
  heroSub: { color: "#DBEAFE", fontSize: 12, marginTop: 2 },
  subjIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  subjName: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  barBg: {
    marginTop: 6, height: 6, backgroundColor: colors.border,
    borderRadius: 3, overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 3 },
  subjMeta: { fontSize: 11, color: colors.muted, marginTop: 4 },
  pct: { fontSize: 16, fontWeight: "800", color: colors.brand },
});
