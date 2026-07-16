import { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function Notices() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listNotices();
      setItems(data as any[]);
    } catch {}
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen>
      <ScreenHeader title="Notices" />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} />
      ) : items.length === 0 ? (
        <EmptyState icon="bullhorn-outline" title="No notices yet" subtitle="Check back later" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
          renderItem={({ item }) => (
            <Card>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.md }}>
                <View style={styles.iconWrap}>
                  <MaterialCommunityIcons name="bullhorn" size={20} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.chip}>
                    <Text style={styles.chipText}>{item.category || "General"}</Text>
                  </View>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.body}>{item.body}</Text>
                  <Text style={styles.date}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  chip: {
    alignSelf: "flex-start", backgroundColor: colors.brandSecondary,
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, marginBottom: 6,
  },
  chipText: { fontSize: 11, fontWeight: "700", color: colors.onBrandSecondary },
  title: { fontSize: 16, fontWeight: "800", color: colors.onSurface },
  body: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: 4, lineHeight: 19 },
  date: { fontSize: 11, color: colors.muted, marginTop: 6 },
});
