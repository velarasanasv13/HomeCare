import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { BookingItem } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

const NEXT_STATUS: Record<string, string> = {
  ACCEPTED: 'ON_THE_WAY',
  CONFIRMED: 'ON_THE_WAY',
  ON_THE_WAY: 'ARRIVED',
  ARRIVED: 'IN_PROGRESS',
  IN_PROGRESS: 'COMPLETED',
};

export default function ProviderJobsScreen() {
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;

  const jobsQ = useQuery({
    queryKey: ['provider-jobs'],
    queryFn: async () => (await api.get('/bookings')).data.data.content as BookingItem[],
  });

  const accept = async (id: number) => {
    await api.put(`/providers/bookings/${id}/accept`);
    qc.invalidateQueries({ queryKey: ['provider-jobs'] });
  };

  const reject = async (id: number) => {
    await api.put(`/providers/bookings/${id}/reject`, { reason: 'Technician unavailable for slot' });
    qc.invalidateQueries({ queryKey: ['provider-jobs'] });
  };

  const advanceStatus = async (id: number, next: string) => {
    try {
      await api.put(`/providers/bookings/${id}/status`, { status: next });
      if (next === 'ON_THE_WAY') {
        await api.put('/providers/location', { bookingId: id, latitude: 12.974, longitude: 77.601, etaMinutes: 10 });
      }
      qc.invalidateQueries({ queryKey: ['provider-jobs'] });
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Unable to update status');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: c.text }]}>Assigned Jobs</Text>
        {(jobsQ.data || []).length === 0 && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, alignItems: 'center' }]}>
            <Text style={{ color: c.textSecondary }}>No assigned jobs yet.</Text>
          </View>
        )}
        {(jobsQ.data || []).map((b) => {
          const next = NEXT_STATUS[b.status];
          return (
            <View key={b.id} style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={styles.row}>
                <Text style={[styles.code, { color: c.textSecondary }]}>{b.bookingCode}</Text>
                <Text style={[styles.status, { color: c.orange }]}>{b.status}</Text>
              </View>
              <Text style={[styles.svc, { color: c.text }]}>{b.serviceName}</Text>
              <Text style={[styles.meta, { color: c.textSecondary }]}>{b.customerName} · {b.customerMobile}</Text>
              <Text style={[styles.meta, { color: c.textSecondary }]}>{b.addressSummary}</Text>
              <Text style={[styles.meta, { color: c.textSecondary }]}>{b.appointmentDate} at {b.timeSlot}</Text>

              <View style={styles.actions}>
                {b.status === 'PENDING' && (
                  <>
                    <TouchableOpacity style={[styles.acceptBtn, { backgroundColor: c.teal }]} onPress={() => accept(b.id)}>
                      <Text style={styles.btnText}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => reject(b.id)}>
                      <Text style={{ color: '#F43F5E', fontWeight: '700', fontSize: 12 }}>Reject</Text>
                    </TouchableOpacity>
                  </>
                )}
                {next && (
                  <TouchableOpacity style={[styles.nextBtn, { backgroundColor: c.indigo }]} onPress={() => advanceStatus(b.id, next)}>
                    <Text style={styles.btnText}>Mark {next.replace('_', ' ')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, gap: 12, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 6 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  code: { fontSize: 12, fontWeight: '700' },
  status: { fontSize: 12, fontWeight: '800' },
  svc: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 3 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  acceptBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999 },
  rejectBtn: { backgroundColor: 'rgba(244, 63, 94, 0.14)', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999 },
  nextBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
});
