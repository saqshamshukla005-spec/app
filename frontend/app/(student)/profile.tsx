import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { useEffect, useState } from "react";

import { getStoredUser } from "@/src/api";
import { colors, radius, shadow, spacing } from "@/src/theme";
import { Card } from "@/src/components/ui";

export default function StudentProfile() {
  const router = useRouter();
  const [u, setU] = useState<any>(null);

  useEffect(() => {
    getStoredUser().then(setU);
  }, []);

  const rows = [
    { icon: "identifier", label: "Student ID", value: u?.student_id },
    { icon: "school", label: "Course", value: u?.course },
    { icon: "numeric", label: "Semester", value: String(u?.semester ?? "") },
    { icon: "email", label: "Email", value: u?.email || "—" },
    { icon: "phone", label: "Phone", value: u?.phone || "—" },
  ];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.brand }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <MaterialCommunityIcons name="arrow-left" size={20} color="#fff" />
          </Pressable>
          <Text style={styles.title}>My Profile</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}>
        <Card style={{ alignItems: "center" }}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {u?.name?.[0]?.toUpperCase() || "S"}
            </Text>
          </View>
          <Text style={styles.name}>{u?.name}</Text>
          <Text style={styles.subLabel}>{u?.course} • Sem {u?.semester}</Text>
        </Card>

        <Card style={{ marginTop: spacing.md, alignItems: "center", paddingVertical: spacing.xl }}>
          <Text style={styles.qrHeader}>Digital Student ID</Text>
          <View style={styles.qrBox}>
            <QRCode
              value={JSON.stringify({
                id: u?.student_id,
                name: u?.name,
                course: u?.course,
              })}
              size={180}
              backgroundColor="#FFFFFF"
              color={colors.onSurface}
            />
          </View>
          <Text style={styles.qrHint}>Show this at gate / library / lab</Text>
        </Card>

        <Card style={{ marginTop: spacing.md, padding: 0 }}>
          {rows.map((r, i) => (
            <View
              key={r.label}
              style={[
                styles.row,
                i !== rows.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.divider },
              ]}
            >
              <View style={styles.rowIcon}>
                <MaterialCommunityIcons name={r.icon as any} size={18} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{r.label}</Text>
                <Text style={styles.rowValue}>{r.value}</Text>
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.brand,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: "#fff", fontSize: 18, fontWeight: "800" },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  avatarText: { color: "#fff", fontSize: 34, fontWeight: "800" },
  name: { fontSize: 20, fontWeight: "800", color: colors.onSurface, marginTop: spacing.md },
  subLabel: { fontSize: 13, color: colors.muted, marginTop: 4 },
  qrHeader: { fontSize: 14, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md },
  qrBox: {
    padding: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qrHint: { fontSize: 12, color: colors.muted, marginTop: spacing.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { fontSize: 11, color: colors.muted, textTransform: "uppercase", fontWeight: "700" },
  rowValue: { fontSize: 15, color: colors.onSurface, fontWeight: "600", marginTop: 2 },
});
