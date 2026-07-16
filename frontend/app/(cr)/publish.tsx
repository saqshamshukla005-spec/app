import { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";

type F = { key: string; label: string; multiline?: boolean; placeholder?: string };

const forms: Record<string, { title: string; fields: F[]; submit: (b: any) => Promise<any> }> = {
  notices: {
    title: "Publish Notice",
    fields: [
      { key: "title", label: "Title", placeholder: "Class rescheduled" },
      { key: "body", label: "Notice body", multiline: true, placeholder: "Details..." },
      { key: "category", label: "Category", placeholder: "General / Exam / Event" },
    ],
    submit: (b) => api.createNotice(b),
  },
  events: {
    title: "Publish Event",
    fields: [
      { key: "title", label: "Event title" },
      { key: "description", label: "Description", multiline: true },
      { key: "date", label: "Date (YYYY-MM-DD)" },
      { key: "location", label: "Location" },
    ],
    submit: (b) => api.createEvent(b),
  },
};

export default function Publish() {
  const params = useLocalSearchParams<{ entity: string }>();
  const router = useRouter();
  const cfg = forms[params.entity as string] || forms.notices;
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const submit = async () => {
    setErr(null);
    setSaving(true);
    try {
      await cfg.submit({ ...form });
      setOk(true);
      setTimeout(() => router.back(), 1200);
    } catch (e: any) {
      setErr(e.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title={cfg.title} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}>
          <View style={styles.card}>
            <View style={styles.banner}>
              <MaterialCommunityIcons name="bullhorn" size={16} color={colors.brand} />
              <Text style={styles.bannerText}>Will notify all students instantly</Text>
            </View>
            {cfg.fields.map((f) => (
              <View key={f.key} style={{ marginTop: spacing.md }}>
                <Text style={styles.label}>{f.label}</Text>
                <TextInput
                  testID={`publish-${f.key}`}
                  placeholder={f.placeholder || f.label}
                  placeholderTextColor={colors.muted}
                  value={form[f.key] || ""}
                  onChangeText={(v) => setForm({ ...form, [f.key]: v })}
                  multiline={f.multiline}
                  style={[styles.input, f.multiline && { height: 100, textAlignVertical: "top" }]}
                />
              </View>
            ))}
            {err && <Text style={styles.err}>{err}</Text>}
            {ok && (
              <View style={styles.okBox}>
                <MaterialCommunityIcons name="check-circle" size={18} color={colors.success} />
                <Text style={styles.okText}>Published to all students</Text>
              </View>
            )}
            <Pressable
              onPress={submit}
              disabled={saving}
              style={styles.submitBtn}
              testID="publish-submit-btn"
            >
              {saving ? <ActivityIndicator color="#fff" /> : (
                <>
                  <MaterialCommunityIcons name="send" size={18} color="#fff" />
                  <Text style={styles.submitText}>Publish Now</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg,
    shadowColor: "#0F172A", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06,
    shadowRadius: 12, elevation: 2,
  },
  banner: {
    flexDirection: "row", gap: 6, alignItems: "center",
    backgroundColor: colors.brandSecondary,
    padding: spacing.sm, borderRadius: radius.md,
  },
  bannerText: { fontSize: 12, fontWeight: "700", color: colors.brand },
  label: { fontSize: 12, fontWeight: "700", color: colors.muted, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 12,
    fontSize: 14, color: colors.onSurface, backgroundColor: "#fff",
  },
  err: { color: colors.error, fontSize: 13, marginTop: spacing.md, fontWeight: "700" },
  okBox: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#D1FAE5", padding: spacing.md,
    borderRadius: radius.md, marginTop: spacing.md,
  },
  okText: { color: colors.success, fontSize: 13, fontWeight: "800" },
  submitBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand,
    padding: 14, borderRadius: radius.md,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
