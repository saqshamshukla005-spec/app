import { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, Modal } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { WebView } from "react-native-webview";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { Screen, ScreenHeader } from "@/src/components/screen";
import { Card, EmptyState } from "@/src/components/ui";

export default function Notes() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState<{ title: string; pdf: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listNotes();
      setItems(data as any[]);
    } catch {}
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openNote = async (id: string, title: string) => {
    try {
      const doc: any = await api.getNote(id);
      setViewer({ title, pdf: doc.pdf_base64 });
    } catch {}
  };

  return (
    <Screen>
      <ScreenHeader title="Notes & PDFs" />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} />
      ) : items.length === 0 ? (
        <EmptyState icon="file-pdf-box" title="No notes yet" subtitle="Admins will upload notes here" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl }}
          renderItem={({ item }) => (
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <View style={styles.pdfBadge}>
                  <MaterialCommunityIcons name="file-pdf-box" size={22} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.sub}>{item.subject}</Text>
                  {item.description ? <Text style={styles.desc} numberOfLines={2}>{item.description}</Text> : null}
                </View>
                <Pressable
                  testID={`view-note-${item.id}`}
                  onPress={() => openNote(item.id, item.title)}
                  style={styles.action}
                >
                  <MaterialCommunityIcons name="eye" size={16} color={colors.brand} />
                  <Text style={styles.actionText}>View</Text>
                </Pressable>
              </View>
            </Card>
          )}
        />
      )}

      <Modal visible={!!viewer} animationType="slide" onRequestClose={() => setViewer(null)}>
        <View style={{ flex: 1, backgroundColor: "#000" }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>{viewer?.title}</Text>
            <Pressable onPress={() => setViewer(null)} style={styles.close}>
              <MaterialCommunityIcons name="close" size={22} color="#fff" />
            </Pressable>
          </View>
          {viewer && (
            <WebView
              originWhitelist={["*"]}
              source={{ uri: `data:application/pdf;base64,${viewer.pdf}` }}
              style={{ flex: 1, backgroundColor: "#fff" }}
            />
          )}
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pdfBadge: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 15, fontWeight: "800", color: colors.onSurface },
  sub: { fontSize: 12, color: colors.brand, fontWeight: "600", marginTop: 2 },
  desc: { fontSize: 12, color: colors.muted, marginTop: 2 },
  action: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: colors.brandSecondary,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  actionText: { fontSize: 12, fontWeight: "700", color: colors.brand },
  modalHeader: {
    flexDirection: "row", alignItems: "center",
    padding: spacing.lg, paddingTop: spacing.xxl,
    backgroundColor: colors.brand,
  },
  modalTitle: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "800" },
  close: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center", justifyContent: "center",
  },
});
