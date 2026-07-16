import { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, TextInput,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function AssignCR() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setStudents(((await api.listStudents(q)) as any[])); } catch {}
    setLoading(false);
  }, [q]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = async (s: any, role: "CR" | "DC" | null) => {
    setBusy(s.student_id);
    try {
      await api.toggleCR(s.student_id, { is_cr: role !== null, cr_role: role });
      await load();
    } catch {}
    setBusy(null);
  };

  return (
    <Screen>
      <ScreenHeader title="Assign CR / DC" />
      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={18} color={colors.muted} />
        <TextInput
          testID="search-students"
          placeholder="Search students..."
          placeholderTextColor={colors.muted}
          value={q}
          onChangeText={setQ}
          style={styles.searchInput}
        />
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} />
      ) : students.length === 0 ? (
        <EmptyState icon="account-search-outline" title="No students found" />
      ) : (
        <FlatList
          data={students}
          keyExtractor={(s) => s.student_id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
          renderItem={({ item }) => {
            const isCR = !!item.is_cr;
            return (
              <Card>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.name?.[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={styles.name}>{item.name}</Text>
                      {isCR && (
                        <View style={styles.crBadge}>
                          <MaterialCommunityIcons name="star" size={10} color={colors.brand} />
                          <Text style={styles.crBadgeText}>{item.cr_role || "CR"}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.sid}>{item.student_id}</Text>
                  </View>
                </View>
                <View style={styles.actions}>
                  <Pressable
                    testID={`btn-cr-${item.student_id}`}
                    style={[styles.actionBtn, item.cr_role === "CR" && styles.actionBtnActive]}
                    onPress={() => toggle(item, isCR && item.cr_role === "CR" ? null : "CR")}
                    disabled={busy === item.student_id}
                  >
                    <Text style={[styles.actionText, item.cr_role === "CR" && styles.actionTextActive]}>
                      {item.cr_role === "CR" ? "✓ CR" : "Make CR"}
                    </Text>
                  </Pressable>
                  <Pressable
                    testID={`btn-dc-${item.student_id}`}
                    style={[styles.actionBtn, item.cr_role === "DC" && styles.actionBtnActive]}
                    onPress={() => toggle(item, isCR && item.cr_role === "DC" ? null : "DC")}
                    disabled={busy === item.student_id}
                  >
                    <Text style={[styles.actionText, item.cr_role === "DC" && styles.actionTextActive]}>
                      {item.cr_role === "DC" ? "✓ DC" : "Make DC"}
                    </Text>
                  </Pressable>
                  {isCR && (
                    <Pressable
                      testID={`btn-remove-${item.student_id}`}
                      style={[styles.actionBtn, styles.removeBtn]}
                      onPress={() => toggle(item, null)}
                      disabled={busy === item.student_id}
                    >
                      <MaterialCommunityIcons name="close" size={14} color={colors.error} />
                      <Text style={[styles.actionText, { color: colors.error }]}>Remove</Text>
                    </Pressable>
                  )}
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
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    backgroundColor: "#fff", margin: spacing.lg, marginBottom: 0,
    paddingHorizontal: spacing.md, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.onSurface },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontWeight: "800", color: colors.brand },
  name: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  sid: { fontSize: 12, color: colors.muted, marginTop: 2 },
  crBadge: {
    flexDirection: "row", alignItems: "center", gap: 2,
    backgroundColor: colors.brandSecondary,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill,
  },
  crBadgeText: { fontSize: 10, fontWeight: "800", color: colors.brand },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSecondary,
  },
  actionBtnActive: { backgroundColor: colors.brand },
  actionText: { fontSize: 12, fontWeight: "700", color: colors.brand },
  actionTextActive: { color: "#fff" },
  removeBtn: { backgroundColor: "#FEE2E2" },
});
