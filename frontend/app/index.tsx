import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { api, getToken, getRole, saveSession } from "@/src/api";
import { colors, radius, shadow, spacing } from "@/src/theme";

type Role = "student" | "admin";

export default function LoginScreen() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("student");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const t = await getToken();
      const r = await getRole();
      if (t && r) {
        router.replace(r === "admin" ? "/(admin)" : r === "cr" ? "/(cr)" : "/(student)");
      } else {
        setBootLoading(false);
      }
    })();
  }, [router]);

  const handleLogin = async () => {
    if (!id.trim()) {
      setError("Please enter your ID");
      return;
    }
    if (role === "admin" && !password.trim()) {
      setError("Please enter your password");
      return;
    }
    setError(null);
    setLoading(true);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const resp: any =
        role === "student"
          ? await api.loginStudent(id.trim(), "")
          : await api.loginAdmin(id.trim(), password);
      await saveSession(resp.access_token, resp.role, resp.user);
      if (resp.role === "admin") router.replace("/(admin)");
      else if (resp.role === "cr") router.replace("/(cr)");
      else router.replace("/(student)");
    } catch (e: any) {
      setError(e.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  if (bootLoading) {
    return (
      <View style={styles.bootScreen}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.hero}>
        <Image
          source={{
            uri: "https://images.pexels.com/photos/27907978/pexels-photo-27907978.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
          }}
          style={StyleSheet.absoluteFillObject}
          contentFit="cover"
        />
        <LinearGradient
          colors={["rgba(15,82,186,0.35)", "rgba(15,23,42,0.85)"]}
          style={StyleSheet.absoluteFillObject}
        />
        <SafeAreaView edges={["top"]} style={styles.heroContent}>
          <View style={styles.logoWrap}>
            <View style={styles.logoBadge}>
              <MaterialCommunityIcons name="school" size={32} color={colors.brand} />
            </View>
            <Text style={styles.brandTitle}>ClassHub</Text>
            <Text style={styles.brandSubtitle}>College Management System</Text>
          </View>
        </SafeAreaView>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.formWrap}
      >
        <ScrollView
          contentContainerStyle={styles.formScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card} testID="login-card">
            <Text style={styles.welcome}>Welcome back</Text>
            <Text style={styles.welcomeSub}>Sign in to continue</Text>

            <View style={styles.segment}>
              <Pressable
                testID="role-student-tab"
                style={[styles.segmentBtn, role === "student" && styles.segmentBtnActive]}
                onPress={() => setRole("student")}
              >
                <MaterialCommunityIcons
                  name="account-school"
                  size={18}
                  color={role === "student" ? colors.onBrandPrimary : colors.brand}
                />
                <Text
                  style={[
                    styles.segmentText,
                    role === "student" && styles.segmentTextActive,
                  ]}
                >
                  Student
                </Text>
              </Pressable>
              <Pressable
                testID="role-admin-tab"
                style={[styles.segmentBtn, role === "admin" && styles.segmentBtnActive]}
                onPress={() => setRole("admin")}
              >
                <MaterialCommunityIcons
                  name="shield-account"
                  size={18}
                  color={role === "admin" ? colors.onBrandPrimary : colors.brand}
                />
                <Text
                  style={[
                    styles.segmentText,
                    role === "admin" && styles.segmentTextActive,
                  ]}
                >
                  Admin
                </Text>
              </Pressable>
            </View>

            <View style={styles.field}>
              <MaterialCommunityIcons
                name={role === "student" ? "identifier" : "account"}
                size={20}
                color={colors.muted}
              />
              <TextInput
                testID="login-id-input"
                placeholder={role === "student" ? "Student ID" : "Username"}
                placeholderTextColor={colors.muted}
                value={id}
                onChangeText={setId}
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            {role === "admin" ? (
              <View style={styles.field}>
                <MaterialCommunityIcons name="lock" size={20} color={colors.muted} />
                <TextInput
                  testID="login-password-input"
                  placeholder="Password"
                  placeholderTextColor={colors.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  style={styles.input}
                />
              </View>
            ) : null}

            {error && (
              <Text style={styles.error} testID="login-error">
                {error}
              </Text>
            )}

            <Pressable
              testID="login-submit-button"
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { opacity: 0.85 },
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.onBrandPrimary} />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Sign In</Text>
                  <MaterialCommunityIcons
                    name="arrow-right"
                    size={20}
                    color={colors.onBrandPrimary}
                  />
                </>
              )}
            </Pressable>

            <View style={styles.hintBox}>
              <MaterialCommunityIcons name="information-outline" size={16} color={colors.muted} />
              <Text style={styles.hintText}>
                {role === "admin"
                  ? "Default admin: admin / admin123"
                  : "Just enter your Student ID — no password needed"}
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  bootScreen: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: { height: 260, width: "100%", overflow: "hidden" },
  heroContent: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: "flex-end",
  },
  logoWrap: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  brandSubtitle: { color: "#DBEAFE", fontSize: 13, marginTop: 2 },
  formWrap: { flex: 1, marginTop: -32 },
  formScroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.xl,
    ...shadow.card,
  },
  welcome: { fontSize: 22, fontWeight: "800", color: colors.onSurface },
  welcomeSub: { fontSize: 14, color: colors.muted, marginTop: 4 },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.pill,
    padding: 4,
    marginTop: spacing.lg,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  segmentBtnActive: { backgroundColor: colors.brand },
  segmentText: { fontSize: 14, fontWeight: "600", color: colors.brand },
  segmentTextActive: { color: colors.onBrandPrimary },
  field: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.onSurface,
  },
  error: {
    color: colors.error,
    fontSize: 13,
    marginTop: spacing.md,
    fontWeight: "600",
  },
  primaryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.brand,
    paddingVertical: 15,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnText: { color: colors.onBrandPrimary, fontSize: 16, fontWeight: "700" },
  hintBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.brandSecondary,
    borderRadius: radius.md,
  },
  hintText: { fontSize: 12, color: colors.onBrandSecondary, flex: 1 },
});
