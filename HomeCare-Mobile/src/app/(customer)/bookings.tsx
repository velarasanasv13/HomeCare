import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api } from '../../api/client';
import { BookingItem } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

const TABS = ['ALL', 'PENDING', 'ACCEPTED', 'ON_THE_WAY', 'COMPLETED', 'CANCELLED'] as const;

export default function CustomerBookingsScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;
  const [filter, setFilter] = useState<string>('ALL');

  const bookingsQ = useQuery({
    queryKey: ['my-bookings', filter],
    queryFn: async () => {
      const res = await api.get('/bookings', {
        params: filter !== 'ALL' ? { status: filter } : {},
      });
      return (res.data.data.content || []) as BookingItem[];
    },
  });

  const cancelBooking = async (id: number) => {
    try {
      await api.put(`/bookings/${id}/cancel`, { reason: 'Cancelled via mobile app' });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    } catch (err: any) {
      Alert.alert('Cannot Cancel', err.response?.data?.message || 'Unable to cancel booking');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>My Bookings</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsRow} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {TABS.map((t) => {
          const active = filter === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setFilter(t)}
              style={[styles.tabPill, { backgroundColor: active ? c.orange : c.card, borderColor: c.border }]}
            >
              <Text style={{ color: active ? '#FFFFFF' : c.textSecondary, fontSize: 12, fontWeight: '700' }}>
                {t.replace('_', ' ')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list}>
        {(bookingsQ.data || []).length === 0 ? (
          <View style={[styles.empty, { backgroundColor: c.card }]}>
            <Text style={[styles.emptyText, { color: c.textSecondary }]}>No bookings found in this category.</Text>
          </View>
        ) : (
          (bookingsQ.data || []).map((b) => (
            <View key={b.id} style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={styles.cardTop}>
                <Text style={[styles.code, { color: c.textSecondary }]}>{b.bookingCode}</Text>
                <View style={[styles.statusBadge, { backgroundColor: c.peach }]}>
                  <Text style={[styles.statusText, { color: c.orange }]}>{b.status}</Text>
                </View>
              </View>
              <Text style={[styles.svcName, { color: c.text }]}>{b.serviceName}</Text>
              <Text style={[styles.meta, { color: c.textSecondary }]}>
                {b.appointmentDate} · {b.timeSlot} · Tech: {b.providerName}
              </Text>
              <Text style={[styles.price, { color: c.text }]}>Total: ₹{b.totalAmount}</Text>

              <View style={styles.actions}>
                {b.status === 'ON_THE_WAY' && (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: c.teal }]}
                    onPress={() => router.push({ pathname: '/tracking/[bookingId]', params: { bookingId: String(b.id) } })}
                  >
                    <Text style={styles.actionBtnText}>Live Track</Text>
                  </TouchableOpacity>
                )}
                {(b.status === 'PENDING' || b.status === 'ACCEPTED' || b.status === 'COMPLETED') && (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: c.indigo }]}
                    onPress={() => router.push({ pathname: '/payment/[bookingId]', params: { bookingId: String(b.id) } })}
                  >
                    <Text style={styles.actionBtnText}>Pay / Invoice</Text>
                  </TouchableOpacity>
                )}
                {b.status !== 'COMPLETED' && b.status !== 'CANCELLED' && (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]}
                    onPress={() => cancelBooking(b.id)}
                  >
                    <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '700' }}>Cancel</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 10 },
  title: { fontSize: 24, fontWeight: '800' },
  tabsRow: { maxHeight: 46, marginBottom: 8 },
  tabPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, height: 36, justifyContent: 'center' },
  list: { padding: 20, gap: 12, paddingBottom: 40 },
  empty: { padding: 32, borderRadius: 20, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  code: { fontSize: 12, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  statusText: { fontSize: 11, fontWeight: '800' },
  svcName: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 4 },
  price: { fontSize: 15, fontWeight: '800', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  actionBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
