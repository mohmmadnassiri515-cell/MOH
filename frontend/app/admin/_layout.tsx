import React, { useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import { useAuth } from "../../src/AuthContext";

export default function AdminLayout() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace("/(auth)/login" as any); return; }
    if (user.role !== "admin") router.replace("/(tabs)" as any);
  }, [user, loading]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
