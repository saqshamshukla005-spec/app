import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { getRole, getToken } from "@/src/api";

export default function AdminLayout() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const t = await getToken();
      const r = await getRole();
      if (!t || r !== "admin") {
        router.replace("/");
        return;
      }
      setReady(true);
    })();
  }, [router]);

  if (!ready) return null;

  return <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }} />;
}
