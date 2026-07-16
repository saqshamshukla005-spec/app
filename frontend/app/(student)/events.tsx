import { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function Events() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(((await api.listEvents()) as any[]));
    } catch {}
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen>
      <ScreenHeader title="Events" />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} />
      ) : items.length === 0 ? (
        <EmptyState icon="calendar-blank-outline" title="No events" subtitle="Check back later for upcoming events" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
          renderItem={({ item }) => {
            const d = new Date(item.date);
            return (
              <Card>
                <View style={{ flexDirection: "row", gap: spacing.md }}>
                  <View style={styles.dateBox}>
                    <Text style={styles.day}>{d.getDate() || "—"}</Text>
                    <Text style={styles.month}>
                      {isNaN(d.getMonth()) ? "" : d.toLocaleString("default", { month: "short" })}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{item.title}</Text>
                    {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}
                    {item.location ? (
                      <View style={styles.loc}>
                        <MaterialCommunityIcons name="map-marker" size={14} color={colors.muted} />
                        <Text style={styles.locText}>{item.location}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Card>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateBox: {
    width: 60, height: 68, borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: "center", justifyContent: "center",
  },
  day: { color: "#fff", fontSize: 24, fontWeight: "800" },
  month: { color: "#DBEAFE", fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  title: { fontSize: 15, fontWeight: "800", color: colors.onSurface },
  desc: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: 4 },
  loc: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  locText: { fontSize: 12, color: colors.muted },
});
