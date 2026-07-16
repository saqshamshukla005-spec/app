import { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function Assignments() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(((await api.listAssignments()) as any[])); } catch {}
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen>
      <ScreenHeader title="Assignments" />
      {loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} /> :
        items.length === 0 ? <EmptyState icon="clipboard-text-outline" title="No assignments" subtitle="Nothing pending — enjoy!" /> :
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
          renderItem={({ item }) => {
            const due = new Date(item.due_date);
            const overdue = due < new Date();
            return (
              <Card>
                <View style={{ flexDirection: "row", gap: spacing.md }}>
                  <View style={styles.icon}>
                    <MaterialCommunityIcons name="clipboard-text" size={20} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subject}>{item.subject}</Text>
                    <Text style={styles.title}>{item.title}</Text>
                    {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}
                    <View style={[styles.dueChip, { backgroundColor: overdue ? "#FEE2E2" : colors.brandSecondary }]}>
                      <MaterialCommunityIcons
                        name="clock-outline" size={13}
                        color={overdue ? colors.error : colors.brand}
                      />
                      <Text style={[styles.dueText, { color: overdue ? colors.error : colors.brand }]}>
                        Due {due.toLocaleDateString()}
                      </Text>
                    </View>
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
  icon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  subject: { fontSize: 11, fontWeight: "800", color: colors.brand, textTransform: "uppercase" },
  title: { fontSize: 15, fontWeight: "800", color: colors.onSurface, marginTop: 2 },
  desc: { fontSize: 12, color: colors.muted, marginTop: 4 },
  dueChip: {
    flexDirection: "row", gap: 4, alignItems: "center",
    alignSelf: "flex-start", paddingHorizontal: spacing.sm, paddingVertical: 4,
    borderRadius: radius.pill, marginTop: 8,
  },
  dueText: { fontSize: 11, fontWeight: "700" },
});
