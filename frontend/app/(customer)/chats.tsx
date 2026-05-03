import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { api } from "../../src/api";
import { COLORS, FONTS, SPACING, RADIUS } from "../../src/theme";
import { Avatar } from "../../src/ui";
import { timeAgo } from "../../src/utils";
import { Ionicons } from "@expo/vector-icons";

type Chat = {
  room_id: string;
  other_user: { id: string; name: string; avatar?: string; role: string };
  last_message: { body?: string; image?: boolean; created_at: string; from_me: boolean; read: boolean };
};

export default function Chats() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<Chat[]>("/chats");
      setRooms(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>الرسائل</Text>
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={rooms}
          keyExtractor={(r) => r.room_id}
          contentContainerStyle={{ padding: SPACING.lg, gap: SPACING.sm }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={42} color={COLORS.textDisabled} />
              <Text style={styles.emptyText}>لا توجد محادثات بعد</Text>
              <Text style={styles.emptySub}>تواصل مع فني من الصفحة الرئيسية لتظهر المحادثة هنا</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`chat-${item.other_user.id}`}
              onPress={() => router.push(`/chat/${item.other_user.id}`)}
              style={styles.row}
            >
              <Avatar name={item.other_user.name} uri={item.other_user.avatar} size={52} />
              <View style={{ flex: 1 }}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{item.other_user.name}</Text>
                  <Text style={styles.time}>{timeAgo(item.last_message.created_at)}</Text>
                </View>
                <View style={styles.rowBottom}>
                  <Text style={styles.preview} numberOfLines={1}>
                    {item.last_message.from_me ? "أنت: " : ""}
                    {item.last_message.body || (item.last_message.image ? "📷 صورة" : "موقع جغرافي")}
                  </Text>
                  {!item.last_message.from_me && !item.last_message.read && <View style={styles.unread} />}
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { padding: SPACING.lg },
  title: { fontFamily: FONTS.h1, fontSize: 26, color: COLORS.textPrimary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowBottom: { flexDirection: "row", alignItems: "center", marginTop: 4, gap: SPACING.sm },
  name: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.textPrimary },
  time: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary },
  preview: { flex: 1, fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  unread: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  empty: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.textPrimary },
  emptySub: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
});
