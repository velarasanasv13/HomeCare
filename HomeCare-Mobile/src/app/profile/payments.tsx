import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api, API_BASE_URL } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

export default function PaymentHistoryScreen() {
  const router = useRouter();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  const historyQ = useQuery({
    queryKey: ['payment-history'],
    queryFn: async () => (await api.get('/payments/history')).data.data.content as any[],
  });

  const viewInvoice = async (paymentId: number) => {
    const res = await api.get(`/payments/${paymentId}/invoice`);
    setSelectedInvoice({ ...res.data.data, paymentId });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>Payments & Invoices</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {selectedInvoice && (
          <View style={[styles.card, { backgroundColor: c.peach, borderColor: c.orange }]}>
            <Text style={{ fontWeight: '800', color: c.orange }}>{selectedInvoice.invoiceNumber}</Text>
            <Text style={{ color: c.text, fontWeight: '700', marginTop: 4 }}>{selectedInvoice.serviceName}</Text>
            <Text style={{ color: c.textSecondary, fontSize: 12 }}>Subtotal: ₹{selectedInvoice.subtotal} · Tax: ₹{selectedInvoice.taxAmount}</Text>
            <Text style={{ color: c.text, fontWeight: '800', marginTop: 4 }}>Total Paid: ₹{selectedInvoice.totalAmount}</Text>
            <TouchableOpacity
              style={styles.pdfBtn}
              onPress={() => Linking.openURL(`${API_BASE_URL}/payments/${selectedInvoice.paymentId}/invoice/pdf`)}
            >
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>Download PDF Invoice</Text>
            </TouchableOpacity>
          </View>
        )}

        {(historyQ.data || []).length === 0 && (
          <View style={[styles.empty, { backgroundColor: c.card }]}>
            <Text style={{ color: c.textSecondary }}>No payment transactions yet.</Text>
          </View>
        )}

        {(historyQ.data || []).map((p) => (
          <View key={p.id} style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.row}>
              <Text style={{ color: c.textSecondary, fontSize: 12 }}>{p.bookingCode}</Text>
              <Text style={{ color: c.teal, fontWeight: '800', fontSize: 12 }}>{p.status}</Text>
            </View>
            <Text style={{ color: c.text, fontWeight: '700', fontSize: 15, marginTop: 4 }}>{p.serviceName}</Text>
            <Text style={{ color: c.orange, fontWeight: '800', fontSize: 16, marginTop: 4 }}>₹{p.amount} · {p.paymentMethod}</Text>
            {p.status === 'PAID' && (
              <TouchableOpacity onPress={() => viewInvoice(p.id)} style={{ marginTop: 8 }}>
                <Text style={{ color: c.navy, fontWeight: '700', fontSize: 12 }}>View Digital Invoice →</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12 },
  title: { fontSize: 18, fontWeight: '800' },
  scroll: { padding: 20, gap: 12 },
  empty: { padding: 32, borderRadius: 20, alignItems: 'center' },
  card: { padding: 16, borderRadius: 20, borderWidth: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  pdfBtn: { backgroundColor: '#06B6D4', paddingVertical: 10, borderRadius: 999, alignItems: 'center', marginTop: 10 },
});
