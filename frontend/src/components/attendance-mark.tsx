import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function AttendanceMark() {
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [presence, setPresence] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = (await api.listStudents()) as any[];
      setStudents(list);
      const initial: Record<string, boolean> = {};
      list.forEach((s) => (initial[s.student_id] = true));
      setPresence(initial);
    } catch {}
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = (sid: string) =>
    setPresence((p) => ({ ...p, [sid]: !p[sid] }));

  const markAll = (val: boolean) => {
    const next: Record<string, boolean> = {};
    students.forEach((s) => (next[s.student_id] = val));
    setPresence(next);
  };

  const presentCount = useMemo(
    () => students.reduce((n, s) => n + (presence[s.student_id] ? 1 : 0), 0),
    [presence, students]
  );

  const submit = async () => {
    if (!subject.trim()) {
      setToast("Please enter subject");
      setTimeout(() => setToast(null), 2500);
      return;
    }
    if (!date.trim()) {
      setToast("Please enter date");
      setTimeout(() => setToast(null), 2500);
      return;
    }
    setSaving(true);
    try {
      const entries = students.map((s) => ({
        student_id: s.student_id,
        present: !!presence[s.student_id],
      }));
      await api.markAttendanceBulk({ subject: subject.trim(), date: date.trim(), entries });
      setToast(`✓ Attendance saved for ${entries.length} students`);
      setTimeout(() => {
        setToast(null);
        router.back();
      }, 1500);
    } catch (e: any) {
      setToast(e.message || "Failed to save");
      setTimeout(() => setToast(null), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Mark Attendance" />

      <View style={styles.metaBar}>
        <View style={styles.metaChip}>
          <MaterialCommunityIcons name="book-open-variant" size={14} color={colors.brand} />
          <Text style={styles.metaText} numberOfLines={1}>{subject || "No subject"}</Text>
        </View>
        <View style={styles.metaChip}>
          <MaterialCommunityIcons name="calendar" size={14} color={colors.brand} />
          <Text style={styles.metaText}>{date}</Text>
        </View>
        <Pressable onPress={() => setShowSetup(true)} style={styles.editBtn} testID="edit-meta-btn">
          <MaterialCommunityIcons name="pencil" size={14} color="#fff" />
          <Text style={styles.editText}>Edit</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: 40 }} />
      ) : students.length === 0 ? (
        <EmptyState icon="account-multiple-outline" title="No students" subtitle="Admin needs to add students first" />
      ) : (
        <>
          <View style={styles.actionBar}>
            <Text style={styles.count}>
              {presentCount}/{students.length} present
            </Text>
            <View style={{ flex: 1 }} />
            <Pressable style={styles.bulkBtn} onPress={() => markAll(true)} testID="mark-all-present">
              <Text style={styles.bulkText}>All Present</Text>
            </Pressable>
            <Pressable style={[styles.bulkBtn, styles.bulkBtnGhost]} onPress={() => markAll(false)} testID="mark-all-absent">
              <Text style={[styles.bulkText, { color: colors.error }]}>All Absent</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 140, gap: spacing.sm }}>
            {students.map((s) => {
              const present = !!presence[s.student_id];
              return (
                <Pressable
                  key={s.student_id}
                  testID={`att-row-${s.student_id}`}
                  onPress={() => toggle(s.student_id)}
                  style={[styles.row, present ? styles.rowPresent : styles.rowAbsent]}
                >
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{s.name?.[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{s.name}</Text>
                    <Text style={styles.sid}>{s.student_id}</Text>
                  </View>
                  <View style={[styles.statusPill, present ? styles.pillPresent : styles.pillAbsent]}>
                    <MaterialCommunityIcons
                      name={present ? "check-circle" : "close-circle"}
                      size={16}
                      color={present ? colors.success : colors.error}
                    />
                    <Text style={[styles.pillText, { color: present ? colors.success : colors.error }]}>
                      {present ? "Present" : "Absent"}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.fabWrap}>
            <Pressable
              onPress={submit}
              disabled={saving}
              style={styles.submitBtn}
              testID="submit-attendance-btn"
            >
              {saving ? <ActivityIndicator color="#fff" /> : (
                <>
                  <MaterialCommunityIcons name="content-save" size={20} color="#fff" />
                  <Text style={styles.submitText}>Save Attendance</Text>
                </>
              )}
            </Pressable>
          </View>
        </>
      )}

      {toast && (
        <View style={styles.toast} testID="toast">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {/* Setup modal */}
      <Modal visible={showSetup} animationType="slide" transparent onRequestClose={() => setShowSetup(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetRoot}
        >
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setShowSetup(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Session details</Text>
            <Text style={styles.sheetSub}>What subject & date are you marking?</Text>

            <Text style={styles.label}>Subject</Text>
            <TextInput
              testID="subject-input"
              placeholder="e.g. Data Structures"
              placeholderTextColor={colors.muted}
              value={subject}
              onChangeText={setSubject}
              style={styles.input}
            />
            <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
            <TextInput
              testID="date-input"
              placeholder="2026-07-16"
              placeholderTextColor={colors.muted}
              value={date}
              onChangeText={setDate}
              style={styles.input}
              autoCapitalize="none"
            />
            <Pressable
              onPress={() => setShowSetup(false)}
              style={styles.doneBtn}
              testID="setup-done-btn"
            >
              <Text style={styles.doneText}>Start Marking</Text>
              <MaterialCommunityIcons name="arrow-right" size={20} color="#fff" />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metaBar: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    padding: spacing.md, backgroundColor: colors.brandSecondary,
  },
  metaChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#fff",
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill,
  },
  metaText: { fontSize: 12, fontWeight: "700", color: colors.brand, maxWidth: 140 },
  editBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill, marginLeft: "auto",
  },
  editText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  actionBar: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  count: { fontSize: 13, fontWeight: "800", color: colors.brand },
  bulkBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill,
  },
  bulkBtnGhost: { backgroundColor: "#FEE2E2" },
  bulkText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md, padding: spacing.md,
    borderLeftWidth: 4,
  },
  rowPresent: { borderLeftColor: colors.success },
  rowAbsent: { borderLeftColor: colors.error, opacity: 0.75 },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontWeight: "800", color: colors.brand },
  name: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  sid: { fontSize: 12, color: colors.muted, marginTop: 2 },
  statusPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: spacing.md, paddingVertical: 4,
    borderRadius: radius.pill,
  },
  pillPresent: { backgroundColor: "#D1FAE5" },
  pillAbsent: { backgroundColor: "#FEE2E2" },
  pillText: { fontSize: 11, fontWeight: "800" },
  fabWrap: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    padding: spacing.lg, paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1, borderTopColor: colors.divider,
  },
  submitBtn: {
    backgroundColor: colors.brand,
    paddingVertical: 14, borderRadius: radius.md,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  toast: {
    position: "absolute", bottom: 100, alignSelf: "center",
    backgroundColor: "#111827", paddingVertical: 10, paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  toastText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  sheetRoot: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    backgroundColor: colors.surfaceSecondary,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.xl, paddingBottom: spacing.xxl,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border,
    alignSelf: "center", marginBottom: spacing.md,
  },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: colors.onSurface },
  sheetSub: { fontSize: 13, color: colors.muted, marginTop: 4, marginBottom: spacing.md },
  label: { fontSize: 12, fontWeight: "700", color: colors.muted, marginTop: spacing.md, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 12,
    color: colors.onSurface, fontSize: 14, backgroundColor: "#fff",
  },
  doneBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand,
    padding: 14, borderRadius: radius.md,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  doneText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
