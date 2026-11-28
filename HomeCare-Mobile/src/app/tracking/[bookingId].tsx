import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

export default function TrackingAndChatScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;
  const [msg, setMsg] = useState('');

  const trackingQ = useQuery({
    queryKey: ['tracking', bookingId],
    queryFn: async () => (await api.get(`/bookings/${bookingId}/tracking`)).data.data,
    refetchInterval: 8000,
  });

  const chatQ = useQuery({
    queryKey: ['chat', bookingId],
    queryFn: async () => (await api.get(`/bookings/${bookingId}/chat`)).data.data as any[],
    refetchInterval: 4000,
  });

  const sendMsg = async () => {
    if (!msg.trim()) return;
    await api.post(`/bookings/${bookingId}/chat`, { content: msg.trim() });
    setMsg('');
    qc.invalidateQueries({ queryKey: ['chat', bookingId] });
  };

  const t = trackingQ.data;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: c.orange, fontWeight: '700', marginBottom: 10 }}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>Live Tracking & Chat</Text>

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={{ color: c.teal, fontWeight: '800', fontSize: 13 }}>
            Status: {t?.status || 'LOADING'}
          </Text>
          <Text style={{ color: c.text, marginTop: 6 }}>
            {t?.trackingEnabled
              ? `Technician ETA: ${t?.providerLocation?.etaMinutes ?? 10} mins (${t?.providerLocation?.latitude ?? t?.customerLat}, ${t?.providerLocation?.longitude ?? t?.customerLng})`
              : 'Live GPS sharing activates when technician is ON THE WAY.'}
          </Text>
        </View>

        <Text style={[styles.sub, { color: c.text }]}>In-App Chat</Text>
        <View style={[styles.chatBox, { backgroundColor: c.card, borderColor: c.border }]}>
          {(chatQ.data || []).map((m) => (
            <View key={m.id} style={[styles.bubble, { backgroundColor: c.peach }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: c.orange }}>{m.senderName}</Text>
              <Text style={{ fontSize: 14, color: c.text, marginTop: 2 }}>{m.content}</Text>
            </View>
          ))}
          {(chatQ.data || []).length === 0 && (
            <Text style={{ color: c.textSecondary, fontSize: 13 }}>No messages yet. Say hello to your technician!</Text>
          )}
        </View>

        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.text }]}
            placeholder="Type a message..."
            placeholderTextColor={c.textSecondary}
            value={msg}
            onChangeText={setMsg}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMsg}>
            <Text style={{ color: '#FFF', fontWeight: '700' }}>Send</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20 },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 14 },
  card: { padding: 16, borderRadius: 18, borderWidth: 1, marginBottom: 18 },
  sub: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  chatBox: { padding: 14, borderRadius: 18, borderWidth: 1, minHeight: 200, gap: 10 },
  bubble: { padding: 10, borderRadius: 12 },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12 },
  sendBtn: { backgroundColor: '#06B6D4', paddingHorizontal: 20, borderRadius: 999, justifyContent: 'center' },
});
