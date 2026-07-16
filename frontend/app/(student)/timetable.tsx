import { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Timetable() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [day, setDay] = useState("Mon");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(((await api.listTimetable()) as any[]));
    } catch {}
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = items
    .filter((i) => i.day === day)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <Screen>
      <ScreenHeader title="Timetable" />
      <View style={styles.tabsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
        >
          {DAYS.map((d) => (
            <Pressable
              key={d}
              onPress={() => setDay(d)}
              style={[styles.chip, day === d && styles.chipActive]}
              testID={`day-${d}`}
            >
              <Text style={[styles.chipText, day === d && styles.chipTextActive]}>{d}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="calendar-blank" title={`No classes on ${day}`} subtitle="Enjoy your day off" />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
          {filtered.map((c: any) => (
            <Card key={c.id}>
              <View style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
                <View style={styles.timeBox}>
                  <Text style={styles.time}>{c.start_time}</Text>
                  <View style={styles.divider} />
                  <Text style={styles.time}>{c.end_time}</Text>
                </View>
                <View style={styles.leftBar} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.subject}>{c.subject}</Text>
                  <View style={styles.metaRow}>
                    {c.room ? (
                      <View style={styles.metaChip}>
                        <MaterialCommunityIcons name="door" size={13} color={colors.brand} />
                        <Text style={styles.metaText}>{c.room}</Text>
                      </View>
                    ) : null}
                    {c.teacher ? (
                      <View style={styles.metaChip}>
                        <MaterialCommunityIcons name="account" size={13} color={colors.brand} />
                        <Text style={styles.metaText}>{c.teacher}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
            </Card>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabsWrap: { paddingVertical: spacing.md, backgroundColor: colors.surface },
  chip: {
    height: 36, paddingHorizontal: spacing.lg, borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: 13, fontWeight: "700", color: colors.onSurface },
  chipTextActive: { color: "#fff" },
  timeBox: { alignItems: "center", width: 60 },
  time: { fontSize: 12, fontWeight: "700", color: colors.brand },
  divider: { width: 20, height: 1, backgroundColor: colors.border, marginVertical: 3 },
  leftBar: { width: 4, height: 40, backgroundColor: colors.brand, borderRadius: 2 },
  subject: { fontSize: 15, fontWeight: "800", color: colors.onSurface },
  metaRow: { flexDirection: "row", gap: spacing.sm, marginTop: 6, flexWrap: "wrap" },
  metaChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: spacing.sm, paddingVertical: 3,
    borderRadius: radius.pill,
  },
  metaText: { fontSize: 11, color: colors.onBrandTertiary, fontWeight: "700" },
});
