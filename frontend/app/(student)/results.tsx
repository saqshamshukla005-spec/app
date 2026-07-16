import { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function Results() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(((await api.listResults()) as any[])); } catch {}
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const total = items.reduce((s, r) => s + (r.marks || 0), 0);
  const max = items.reduce((s, r) => s + (r.max_marks || 0), 0);
  const overall = max ? Math.round((total / max) * 100) : 0;

  return (
    <Screen>
      <ScreenHeader title="Results" />
      {loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} /> :
        items.length === 0 ? <EmptyState icon="chart-line" title="No results yet" /> :
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          ListHeaderComponent={
            <Card style={{ backgroundColor: colors.brand, marginBottom: spacing.md }}>
              <Text style={styles.heroLabel}>Overall Percentage</Text>
              <Text style={styles.heroValue}>{overall}%</Text>
              <Text style={styles.heroSub}>{total} / {max} marks</Text>
            </Card>
          }
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          renderItem={({ item }) => {
            const pct = item.max_marks ? Math.round((item.marks / item.max_marks) * 100) : 0;
            return (
              <Card>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <View style={styles.icon}>
                    <MaterialCommunityIcons name="book-open-page-variant" size={20} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subject}>{item.subject}</Text>
                    <Text style={styles.exam}>{item.exam_name}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.marks}>{item.marks}/{item.max_marks}</Text>
                    <Text style={styles.pct}>{pct}% {item.grade ? `• ${item.grade}` : ""}</Text>
                  </View>
                </View>
              </Card>
            );
          }}
        />
      }
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroLabel: { color: "#DBEAFE", fontSize: 13, fontWeight: "600" },
  heroValue: { color: "#fff", fontSize: 44, fontWeight: "900", marginTop: 4 },
  heroSub: { color: "#DBEAFE", fontSize: 12, marginTop: 2 },
  icon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  subject: { fontSize: 15, fontWeight: "800", color: colors.onSurface },
  exam: { fontSize: 12, color: colors.muted, marginTop: 2 },
  marks: { fontSize: 15, fontWeight: "800", color: colors.brand },
  pct: { fontSize: 11, color: colors.muted, marginTop: 2 },
});
