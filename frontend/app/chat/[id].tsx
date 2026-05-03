import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { api, buildWsUrl, tokenStore } from "../../src/api";
import { useAuth } from "../../src/auth";
import { COLORS, FONTS, SPACING, RADIUS } from "../../src/theme";
import { Avatar, Input } from "../../src/ui";
import { timeAgo } from "../../src/utils";

type Msg = {
  id: string;
  from_user_id: string;
  to_user_id: string;
  body?: string;
  image?: string | null;
  location?: { lat: number; lng: number };
  read?: boolean;
  created_at: string;
};

export default function ChatRoom() {
  const { id: otherId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [other, setOther] = useState<any | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showImg, setShowImg] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<FlatList<Msg>>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/chats/${otherId}`);
      setOther(data.other_user);
      setMessages(data.messages || []);
    } finally {
      setLoading(false);
    }
  }, [otherId]);

  useEffect(() => {
    load();
  }, [load]);

  // WebSocket
  useEffect(() => {
    let stopped = false;
    (async () => {
      const token = await tokenStore.get();
      if (!token) return;
      try {
        const ws = new WebSocket(buildWsUrl(token));
        wsRef.current = ws;
        ws.onmessage = (e) => {
          try {
            const p = JSON.parse(e.data);
            if (p.type === "message" && p.data) {
              const m: Msg = p.data;
              // Only if for this room
              if (
                (m.from_user_id === otherId && m.to_user_id === user?.id) ||
                (m.from_user_id === user?.id && m.to_user_id === otherId)
              ) {
                setMessages((prev) => {
                  if (prev.some((x) => x.id === m.id)) return prev;
                  return [...prev, m];
                });
                setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
              }
            }
          } catch {}
        };
        ws.onclose = () => { if (!stopped) wsRef.current = null; };
      } catch {}
    })();
    return () => {
      stopped = true;
      wsRef.current?.close();
    };
  }, [otherId, user?.id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function send() {
    if (!text.trim()) return;
    try {
      setSending(true);
      const body = text.trim();
      setText("");
      const { data } = await api.post("/chats/send", { to_user_id: otherId, body });
      setMessages((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]));
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch {
      Alert.alert("خطأ", "تعذر إرسال الرسالة");
    } finally {
      setSending(false);
    }
  }

  async function sendImage() {
    try {
      if (Platform.OS !== "web") {
        const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!p.granted) return;
      }
      const r = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 });
      if (r.canceled || !r.assets?.[0]?.base64) return;
      const image = `data:image/jpeg;base64,${r.assets[0].base64}`;
      const { data } = await api.post("/chats/send", { to_user_id: otherId, image });
      setMessages((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]));
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch {}
  }

  async function sendLocation() {
    try {
      let lat = 33.3152,
        lng = 44.3661;
      if (Platform.OS !== "web") {
        const p = await Location.requestForegroundPermissionsAsync();
        if (p.granted) {
          const loc = await Location.getCurrentPositionAsync({});
          lat = loc.coords.latitude;
          lng = loc.coords.longitude;
        }
      }
      const { data } = await api.post("/chats/send", { to_user_id: otherId, location: { lat, lng } });
      setMessages((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]));
    } catch {
      Alert.alert("خطأ", "تعذر إرسال الموقع");
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.surfaceAlt }} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back} testID="chat-back">
          <Ionicons name="chevron-forward" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Avatar name={other?.name} uri={other?.avatar} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{other?.name || "..."}</Text>
          <Text style={styles.sub}>{other?.role === "technician" ? "فني" : "زبون"}</Text>
        </View>
        <TouchableOpacity
          onPress={() => other?.role === "technician" && router.push(`/technician/${other.id}`)}
          style={styles.infoBtn}
        >
          <Ionicons name="information-circle" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={80}
          style={{ flex: 1 }}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            contentContainerStyle={{ padding: SPACING.md, gap: 6 }}
            renderItem={({ item }) => {
              const fromMe = item.from_user_id === user?.id;
              return (
                <View
                  style={[
                    styles.bubbleRow,
                    { justifyContent: fromMe ? "flex-end" : "flex-start" },
                  ]}
                >
                  <View
                    style={[
                      styles.bubble,
                      {
                        backgroundColor: fromMe ? COLORS.primary : COLORS.surface,
                        borderColor: fromMe ? COLORS.primary : COLORS.border,
                        borderBottomRightRadius: fromMe ? 4 : RADIUS.lg,
                        borderBottomLeftRadius: fromMe ? RADIUS.lg : 4,
                      },
                    ]}
                  >
                    {item.image && (
                      <TouchableOpacity onPress={() => setShowImg(item.image || null)}>
                        <Image source={{ uri: item.image }} style={styles.bubbleImage} />
                      </TouchableOpacity>
                    )}
                    {item.location && (
                      <View style={styles.locBox}>
                        <Ionicons name="location" size={16} color={COLORS.primary} />
                        <Text style={styles.locText}>
                          الموقع: {item.location.lat.toFixed(4)}, {item.location.lng.toFixed(4)}
                        </Text>
                      </View>
                    )}
                    {item.body && (
                      <Text style={[styles.body, { color: fromMe ? COLORS.textInverse : COLORS.textPrimary }]}>
                        {item.body}
                      </Text>
                    )}
                    <View style={styles.meta}>
                      <Text style={[styles.time, { color: fromMe ? COLORS.goldLight : COLORS.textSecondary }]}>
                        {timeAgo(item.created_at)}
                      </Text>
                      {fromMe && (
                        <Ionicons
                          name={item.read ? "checkmark-done" : "checkmark"}
                          size={14}
                          color={item.read ? COLORS.gold : COLORS.goldLight}
                        />
                      )}
                    </View>
                  </View>
                </View>
              );
            }}
          />

          <View style={styles.inputBar}>
            <TouchableOpacity testID="chat-attach-img" onPress={sendImage} style={styles.iconBtn}>
              <Ionicons name="image" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity testID="chat-attach-loc" onPress={sendLocation} style={styles.iconBtn}>
              <Ionicons name="location" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Input
                testID="chat-input"
                value={text}
                onChangeText={setText}
                placeholder="اكتب رسالة..."
              />
            </View>
            <TouchableOpacity
              testID="chat-send"
              onPress={send}
              disabled={sending || !text.trim()}
              style={[styles.sendBtn, { opacity: sending || !text.trim() ? 0.6 : 1 }]}
            >
              <Ionicons name="send" size={20} color={COLORS.textInverse} />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      <Modal visible={!!showImg} transparent onRequestClose={() => setShowImg(null)}>
        <TouchableOpacity style={styles.imgView} onPress={() => setShowImg(null)} activeOpacity={1}>
          {showImg && <Image source={{ uri: showImg }} style={styles.imgFull} resizeMode="contain" />}
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  name: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.textPrimary },
  sub: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  infoBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  bubbleRow: { flexDirection: "row" },
  bubble: {
    maxWidth: "78%",
    padding: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  bubbleImage: { width: 200, height: 150, borderRadius: 10, marginBottom: 6, backgroundColor: COLORS.surfaceAlt },
  locBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.8)",
    padding: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  locText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.primary },
  body: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20 },
  meta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4, justifyContent: "flex-end" },
  time: { fontFamily: FONTS.body, fontSize: 10 },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  imgView: { flex: 1, backgroundColor: "rgba(0,0,0,0.9)", justifyContent: "center", alignItems: "center" },
  imgFull: { width: "100%", height: "80%" },
});
