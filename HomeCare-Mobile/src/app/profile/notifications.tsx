import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../../api/client';
import { NotificationItem } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

export default function NotificationsScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;

  const notifQ = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data.content as NotificationItem[],
  });

  const markRead = async (id: number) => {
    await api.put(`/notifications/${id}/read`);
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>Notifications</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {(notifQ.data || []).length === 0 && (
          <View style={[styles.empty, { backgroundColor: c.card }]}>
            <Text style={{ color: c.textSecondary }}>You are all caught up!</Text>
          </View>
        )}
        {(notifQ.data || []).map((n) => (
          <TouchableOpacity
            key={n.id}
            onPress={() => !n.read && markRead(n.id)}
            style={[
              styles.card,
              {
                backgroundColor: n.read ? c.card : c.peach,
                borderColor: n.read ? c.border : c.orange,
              },
            ]}
          >
            <View style={styles.row}>
              <Text style={[styles.nTitle, { color: c.text }]}>{n.title}</Text>
              <Text style={{ fontSize: 10, fontWeight: '800', color: c.orange }}>{n.type}</Text>
            </View>
            <Text style={{ color: c.textSecondary, fontSize: 13, marginTop: 4 }}>{n.message}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12 },
  title: { fontSize: 18, fontWeight: '800' },
  scroll: { padding: 20, gap: 10 },
  empty: { padding: 32, borderRadius: 20, alignItems: 'center' },
  card: { padding: 16, borderRadius: 18, borderWidth: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nTitle: { fontSize: 15, fontWeight: '700' },
});
