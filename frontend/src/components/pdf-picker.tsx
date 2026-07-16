import { useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";

import { colors, radius, spacing } from "@/src/theme";

async function fileUriToBase64(uri: string): Promise<string> {
  const resp = await fetch(uri);
  const blob = await resp.blob();
  return await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result || "");
      resolve(s.includes(",") ? s.split(",")[1] : s);
    };
    r.onerror = () => reject(new Error("Failed to read file"));
    r.readAsDataURL(blob);
  });
}

export function PdfPicker({
  value,
  onChange,
  testID,
}: {
  value: string;
  onChange: (b64: string, name: string, sizeKB: number) => void;
  testID?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const [size, setSize] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled) {
        setLoading(false);
        return;
      }
      const asset = res.assets?.[0];
      if (!asset) throw new Error("No file selected");
      const base64 = await fileUriToBase64(asset.uri);
      const sizeKB = Math.round((asset.size || base64.length * 0.75) / 1024);
      setName(asset.name || "document.pdf");
      setSize(sizeKB);
      onChange(base64, asset.name || "document.pdf", sizeKB);
    } catch (e: any) {
      setError(e?.message || "Failed to pick PDF");
    } finally {
      setLoading(false);
    }
  };

  const hasFile = !!value;

  return (
    <View>
      <Pressable
        onPress={pick}
        testID={testID || "pdf-picker-btn"}
        style={[styles.pickerBox, hasFile && styles.pickerBoxFilled]}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={colors.brand} />
        ) : hasFile ? (
          <>
            <View style={styles.iconWrap}>
              <MaterialCommunityIcons name="file-pdf-box" size={24} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fileName} numberOfLines={1}>{name || "PDF selected"}</Text>
              <Text style={styles.fileMeta}>
                {size != null ? `${size} KB` : "Ready to upload"} • Tap to replace
              </Text>
            </View>
            <MaterialCommunityIcons name="check-circle" size={22} color={colors.success} />
          </>
        ) : (
          <>
            <View style={styles.iconWrap}>
              <MaterialCommunityIcons name="cloud-upload" size={24} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Choose PDF from device</Text>
              <Text style={styles.sub}>Tap to browse & select a PDF file</Text>
            </View>
          </>
        )}
      </Pressable>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  pickerBox: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.brand,
    borderRadius: radius.md, padding: spacing.md,
    backgroundColor: colors.brandSecondary,
  },
  pickerBoxFilled: {
    borderStyle: "solid",
    backgroundColor: "#F0FDF4",
    borderColor: colors.success,
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 14, fontWeight: "800", color: colors.onSurface },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  fileName: { fontSize: 14, fontWeight: "800", color: colors.onSurface },
  fileMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  errorText: { fontSize: 12, color: colors.error, marginTop: 6, fontWeight: "600" },
});
