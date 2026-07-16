import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader, HeaderIconButton } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";
import { PdfPicker } from "@/src/components/pdf-picker";

type FieldDef = { key: string; label: string; type?: "text" | "number" | "textarea" | "pdf"; placeholder?: string };

type EntityCfg = {
  title: string;
  emptyIcon: any;
  emptyTitle: string;
  fields: FieldDef[];
  list: () => Promise<any[]>;
  create: (b: any) => Promise<any>;
  del: (id: string) => Promise<any>;
  itemTitle: (i: any) => string;
  itemSubtitle: (i: any) => string;
  itemMeta?: (i: any) => string;
  icon: any;
  createLabel?: string;
};

const configs: Record<string, EntityCfg> = {
  students: {
    title: "Manage Students",
    emptyIcon: "account-multiple-outline",
    emptyTitle: "No students yet",
    icon: "account",
    fields: [
      { key: "student_id", label: "Student ID", placeholder: "STU001" },
      { key: "name", label: "Full Name" },
      { key: "email", label: "Email" },
      { key: "course", label: "Course", placeholder: "B.Tech CSE" },
      { key: "semester", label: "Semester", type: "number" },
      { key: "phone", label: "Phone" },
    ],
    list: () => api.listStudents() as any,
    create: (b) => api.createStudent(b),
    del: (id) => api.deleteStudent(id),
    itemTitle: (i) => i.name,
    itemSubtitle: (i) => `${i.student_id} • ${i.course || ""}`,
    itemMeta: (i) => `Sem ${i.semester ?? "-"}`,
  },
  teachers: {
    title: "Manage Teachers",
    emptyIcon: "human-male-board",
    emptyTitle: "No teachers yet",
    icon: "human-male-board",
    fields: [
      { key: "name", label: "Full Name" },
      { key: "email", label: "Email" },
      { key: "subject", label: "Subject" },
      { key: "phone", label: "Phone" },
    ],
    list: () => api.listTeachers() as any,
    create: (b) => api.createTeacher(b),
    del: (id) => api.deleteTeacher(id),
    itemTitle: (i) => i.name,
    itemSubtitle: (i) => i.subject || "",
    itemMeta: (i) => i.email || "",
  },
  notices: {
    title: "Manage Notices",
    emptyIcon: "bullhorn-outline",
    emptyTitle: "No notices",
    icon: "bullhorn",
    createLabel: "Publish Notice",
    fields: [
      { key: "title", label: "Title" },
      { key: "body", label: "Notice body", type: "textarea" },
      { key: "category", label: "Category (Exam/Event/General)" },
    ],
    list: () => api.listNotices() as any,
    create: (b) => api.createNotice(b),
    del: (id) => api.deleteNotice(id),
    itemTitle: (i) => i.title,
    itemSubtitle: (i) => i.body,
    itemMeta: (i) => new Date(i.created_at).toLocaleDateString(),
  },
  notes: {
    title: "Manage Notes",
    emptyIcon: "file-pdf-box",
    emptyTitle: "No notes uploaded",
    icon: "file-pdf-box",
    createLabel: "Upload Note",
    fields: [
      { key: "title", label: "Title" },
      { key: "subject", label: "Subject" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "pdf_base64", label: "PDF File", type: "pdf" },
    ],
    list: () => api.listNotes() as any,
    create: (b) => api.createNote(b),
    del: (id) => api.deleteNote(id),
    itemTitle: (i) => i.title,
    itemSubtitle: (i) => i.subject,
    itemMeta: (i) => new Date(i.created_at).toLocaleDateString(),
  },
  events: {
    title: "Manage Events",
    emptyIcon: "calendar-star",
    emptyTitle: "No events",
    icon: "calendar-star",
    fields: [
      { key: "title", label: "Title" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "date", label: "Date (YYYY-MM-DD)" },
      { key: "location", label: "Location" },
    ],
    list: () => api.listEvents() as any,
    create: (b) => api.createEvent(b),
    del: (id) => api.deleteEvent(id),
    itemTitle: (i) => i.title,
    itemSubtitle: (i) => i.description || "",
    itemMeta: (i) => i.date,
  },
  timetable: {
    title: "Manage Timetable",
    emptyIcon: "calendar-clock",
    emptyTitle: "No slots",
    icon: "calendar-clock",
    fields: [
      { key: "day", label: "Day (Mon/Tue/Wed/Thu/Fri/Sat)" },
      { key: "start_time", label: "Start (09:00)" },
      { key: "end_time", label: "End (10:00)" },
      { key: "subject", label: "Subject" },
      { key: "room", label: "Room" },
      { key: "teacher", label: "Teacher" },
    ],
    list: () => api.listTimetable() as any,
    create: (b) => api.createTimetable(b),
    del: (id) => api.deleteTimetable(id),
    itemTitle: (i) => `${i.day} • ${i.subject}`,
    itemSubtitle: (i) => `${i.start_time} – ${i.end_time}`,
    itemMeta: (i) => `${i.room || ""} ${i.teacher ? "• " + i.teacher : ""}`,
  },
  assignments: {
    title: "Manage Assignments",
    emptyIcon: "clipboard-text-outline",
    emptyTitle: "No assignments",
    icon: "clipboard-text",
    fields: [
      { key: "title", label: "Title" },
      { key: "subject", label: "Subject" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "due_date", label: "Due Date (YYYY-MM-DD)" },
    ],
    list: () => api.listAssignments() as any,
    create: (b) => api.createAssignment(b),
    del: (id) => api.deleteAssignment(id),
    itemTitle: (i) => i.title,
    itemSubtitle: (i) => `${i.subject} • Due ${i.due_date}`,
    itemMeta: (i) => i.description || "",
  },
  results: {
    title: "Manage Results",
    emptyIcon: "chart-line",
    emptyTitle: "No results",
    icon: "chart-line",
    fields: [
      { key: "student_id", label: "Student ID" },
      { key: "exam_name", label: "Exam", placeholder: "Mid Sem" },
      { key: "subject", label: "Subject" },
      { key: "marks", label: "Marks", type: "number" },
      { key: "max_marks", label: "Max Marks", type: "number", placeholder: "100" },
      { key: "grade", label: "Grade (A/B/...)" },
    ],
    list: () => api.listResults() as any,
    create: (b) => api.createResult(b),
    del: (id) => api.deleteResult(id),
    itemTitle: (i) => `${i.subject} — ${i.marks}/${i.max_marks}`,
    itemSubtitle: (i) => `Student ${i.student_id} • ${i.exam_name || ""}`,
    itemMeta: (i) => i.grade || "",
  },
};

export default function ManageScreen() {
  const params = useLocalSearchParams<{ entity: string }>();
  const entity = (params.entity || "students") as string;
  const cfg = configs[entity] || configs.students;

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await cfg.list()); } catch {}
    setLoading(false);
  }, [cfg]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openCreate = () => {
    setForm({});
    setErr(null);
    setModal(true);
  };

  const submit = async () => {
    setErr(null);
    setSaving(true);
    try {
      const payload: any = { ...form };
      for (const f of cfg.fields) {
        if (f.type === "number" && payload[f.key] !== undefined) {
          payload[f.key] = parseFloat(payload[f.key]);
        }
      }
      await cfg.create(payload);
      setModal(false);
      await load();
    } catch (e: any) {
      setErr(e.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await cfg.del(id);
      await load();
    } catch {}
  };

  return (
    <Screen>
      <ScreenHeader
        title={cfg.title}
        right={<HeaderIconButton testID="add-btn" icon="plus" onPress={openCreate} />}
      />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} />
      ) : items.length === 0 ? (
        <EmptyState icon={cfg.emptyIcon} title={cfg.emptyTitle} subtitle="Tap + to add one" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id || i.student_id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
          renderItem={({ item }) => (
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <View style={styles.icon}>
                  <MaterialCommunityIcons name={cfg.icon} size={20} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title} numberOfLines={1}>{cfg.itemTitle(item)}</Text>
                  <Text style={styles.sub} numberOfLines={2}>{cfg.itemSubtitle(item)}</Text>
                  {cfg.itemMeta ? <Text style={styles.meta}>{cfg.itemMeta(item)}</Text> : null}
                </View>
                <Pressable
                  testID={`delete-${item.id || item.student_id}`}
                  onPress={() => remove(item.id || item.student_id)}
                  style={styles.deleteBtn}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.error} />
                </Pressable>
              </View>
            </Card>
          )}
        />
      )}

      <Pressable onPress={openCreate} style={styles.fab} testID="fab-add">
        <MaterialCommunityIcons name="plus" size={26} color="#fff" />
      </Pressable>

      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalRoot}
        >
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setModal(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{cfg.createLabel || `New ${cfg.title.replace("Manage ", "")}`}</Text>
            <ScrollView style={{ maxHeight: 420 }}>
              {cfg.fields.map((f) => (
                <View key={f.key} style={{ marginTop: spacing.md }}>
                  <Text style={styles.label}>{f.label}</Text>
                  {f.type === "pdf" ? (
                    <PdfPicker
                      testID={`field-${f.key}`}
                      value={form[f.key] || ""}
                      onChange={(b64) => setForm({ ...form, [f.key]: b64 })}
                    />
                  ) : (
                    <TextInput
                      testID={`field-${f.key}`}
                      placeholder={f.placeholder || f.label}
                      placeholderTextColor={colors.muted}
                      value={form[f.key] || ""}
                      onChangeText={(v) => setForm({ ...form, [f.key]: v })}
                      keyboardType={f.type === "number" ? "numeric" : "default"}
                      multiline={f.type === "textarea"}
                      style={[styles.input, f.type === "textarea" && { height: 90, textAlignVertical: "top" }]}
                      autoCapitalize={f.key === "email" || f.key === "student_id" ? "none" : "sentences"}
                    />
                  )}
                </View>
              ))}
              {err && <Text style={styles.err}>{err}</Text>}
            </ScrollView>
            <Pressable
              onPress={submit}
              disabled={saving}
              style={styles.submitBtn}
              testID="submit-btn"
            >
              {saving ? <ActivityIndicator color="#fff" /> : (
                <>
                  <Text style={styles.submitText}>Save & Publish</Text>
                  <MaterialCommunityIcons name="check" size={20} color="#fff" />
                </>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 15, fontWeight: "800", color: colors.onSurface },
  sub: { fontSize: 12, color: colors.onSurfaceSecondary, marginTop: 2 },
  meta: { fontSize: 11, color: colors.muted, marginTop: 4 },
  deleteBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "#FEE2E2",
    alignItems: "center", justifyContent: "center",
  },
  fab: {
    position: "absolute", right: spacing.lg, bottom: spacing.lg,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.brand,
    alignItems: "center", justifyContent: "center",
    shadowColor: colors.brand, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 6,
  },
  modalRoot: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    backgroundColor: colors.surfaceSecondary,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border,
    alignSelf: "center", marginBottom: spacing.md,
  },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: colors.onSurface },
  label: { fontSize: 12, fontWeight: "700", color: colors.muted, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 12,
    color: colors.onSurface, fontSize: 14, backgroundColor: "#fff",
  },
  err: { color: colors.error, fontSize: 13, marginTop: spacing.md, fontWeight: "600" },
  submitBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand,
    padding: 14, borderRadius: radius.md,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
