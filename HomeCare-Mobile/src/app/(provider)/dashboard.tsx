import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

export default function ProviderDashboardScreen() {
  const router = useRouter();
  const { user, clearSession, isDarkMode } = useAuthStore();
  const c = isDarkMode ? darkPalette : lightPalette;

  const dashQ = useQuery({
    queryKey: ['provider-dashboard'],
    queryFn: async () => (await api.get('/providers/me/dashboard')).data.data,
  });

  const d = dashQ.data;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.hi, { color: c.orange }]}>TECHNICIAN PORTAL</Text>
            <Text style={[styles.name, { color: c.text }]}>{user?.firstName} {user?.lastName}</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutChip}
            onPress={async () => {
              await clearSession();
              router.replace('/(auth)/login');
            }}
          >
            <Text style={{ color: '#F43F5E', fontWeight: '700', fontSize: 12 }}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.statusBanner, { backgroundColor: c.peach, borderColor: c.border }]}>
          <Text style={[styles.statusLabel, { color: c.orange }]}>
            Verification Status: {d?.verificationStatus || user?.providerVerificationStatus || 'PENDING'}
          </Text>
        </View>

        <View style={styles.grid}>
          <StatCard label="Pending Requests" value={String(d?.pendingRequests ?? 0)} accent={c.orange} c={c} />
          <StatCard label="Active Jobs" value={String(d?.acceptedBookings ?? 0)} accent={c.teal} c={c} />
          <StatCard label="Completed Jobs" value={String(d?.completedJobs ?? 0)} accent={c.indigo} c={c} />
          <StatCard label="Total Earnings" value={`₹${d?.totalEarnings ?? 0}`} accent={c.success} c={c} />
        </View>

        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/(provider)/jobs')}>
          <LinearGradient colors={['#06B6D4', '#6366F1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.jobsBtn}>
            <Text style={styles.jobsBtnText}>Manage Assigned Jobs →</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value, accent, c }: { label: string; value: string; accent: string; c: any }) {
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.cardLabel, { color: c.textSecondary }]}>{label}</Text>
      <Text style={[styles.cardValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, gap: 16, paddingBottom: 32 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hi: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  name: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  logoutChip: { backgroundColor: 'rgba(244, 63, 94, 0.14)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  statusBanner: { padding: 14, borderRadius: 16, borderWidth: 1 },
  statusLabel: { fontWeight: '700', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '48%', padding: 16, borderRadius: 20, borderWidth: 1 },
  cardLabel: { fontSize: 12 },
  cardValue: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  jobsBtn: { paddingVertical: 16, borderRadius: 999, alignItems: 'center', marginTop: 6 },
  jobsBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
