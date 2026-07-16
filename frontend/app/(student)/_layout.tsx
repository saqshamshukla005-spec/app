import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";

import { api, getRole, getStoredUser, getToken } from "@/src/api";

async function registerForPush(user_id: string) {
  if (Platform.OS === "web") return;
  if (!Device.isDevice) return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    let status = perm.status;
    if (status !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== "granted") return;
    const tokenResp = await Notifications.getDevicePushTokenAsync();
    await api.registerPush({
      user_id,
      platform: Platform.OS,
      device_token: tokenResp.data,
    });
  } catch (e) {
    // Silent — Expo Go may not have push
  }
}

export default function StudentLayout() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const t = await getToken();
      const r = await getRole();
      if (!t || r !== "student") {
        router.replace("/");
        return;
      }
      const u = await getStoredUser();
      if (u?.student_id) registerForPush(u.student_id);
      setReady(true);
    })();
  }, [router]);

  if (!ready) return null;

  return <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }} />;
}
