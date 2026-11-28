import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { BookingItem } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

const METHODS = ['UPI', 'CARD', 'NETBANKING', 'WALLET', 'CASH'];

export default function PaymentAndReviewScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;

  const [method, setMethod] = useState('UPI');
  const [paying, setPaying] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const bookingQ = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => (await api.get(`/bookings/${bookingId}`)).data.data as BookingItem,
  });

  const handlePay = async () => {
    setPaying(true);
    try {
      const orderRes = await api.post('/payments/create-order', {
        bookingId: Number(bookingId),
        paymentMethod: method,
      });
      const { razorpayOrderId } = orderRes.data.data;
      await api.post('/payments/verify', {
        razorpayOrderId,
        razorpayPaymentId: 'pay_mobile_' + Date.now(),
        razorpaySignature: 'sig_dev_verified',
        paymentMethod: method,
      });
      Alert.alert('Payment Verified', 'Your digital invoice has been generated.');
      qc.invalidateQueries({ queryKey: ['booking', bookingId] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    } catch (err: any) {
      Alert.alert('Payment Failed', err.response?.data?.message || 'Unable to process payment');
    } finally {
      setPaying(false);
    }
  };

  const handleReview = async () => {
    try {
      await api.post(`/bookings/${bookingId}/reviews`, { rating, comment });
      Alert.alert('Thank You!', 'Your review has been submitted.');
      router.replace('/(customer)/bookings');
    } catch (err: any) {
      Alert.alert('Review Error', err.response?.data?.message || 'Only completed bookings can be reviewed');
    }
  };

  const b = bookingQ.data;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: c.orange, fontWeight: '700', marginBottom: 10 }}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>Payment & Invoice</Text>

        {b && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={{ color: c.textSecondary, fontSize: 12 }}>{b.bookingCode} · {b.status}</Text>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: 4 }}>{b.serviceName}</Text>
            <View style={styles.divider} />
            <Row label="Service Estimate" value={`₹${b.estimatedPrice}`} c={c} />
            <Row label="Discount" value={`- ₹${b.discountAmount}`} c={c} />
            <Row label="GST / Taxes" value={`₹${b.taxAmount}`} c={c} />
            <Row label="Total Amount" value={`₹${b.totalAmount}`} bold c={c} />
          </View>
        )}

        <Text style={[styles.subTitle, { color: c.text }]}>Payment Method</Text>
        <View style={styles.methods}>
          {METHODS.map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMethod(m)}
              style={[
                styles.methodChip,
                { backgroundColor: method === m ? c.orange : c.card, borderColor: c.border },
              ]}
            >
              <Text style={{ color: method === m ? '#FFF' : c.text, fontWeight: '700', fontSize: 12 }}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.payBtn} onPress={handlePay} disabled={paying}>
          <Text style={styles.payText}>{paying ? 'Verifying...' : `Pay ₹${b?.totalAmount ?? 0} Now`}</Text>
        </TouchableOpacity>

        {b?.status === 'COMPLETED' && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, marginTop: 22 }]}>
            <Text style={[styles.subTitle, { color: c.text, marginTop: 0 }]}>Rate Technician</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginVertical: 10 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                  <Text style={{ fontSize: 26, color: star <= rating ? '#F59E0B' : '#CBD5E1' }}>★</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.input, { borderColor: c.border, color: c.text }]}
              placeholder="Share your feedback..."
              placeholderTextColor={c.textSecondary}
              value={comment}
              onChangeText={setComment}
            />
            <TouchableOpacity style={[styles.payBtn, { backgroundColor: c.teal, marginTop: 12 }]} onPress={handleReview}>
              <Text style={styles.payText}>Submit Review</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, bold, c }: { label: string; value: string; bold?: boolean; c: any }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 }}>
      <Text style={{ color: bold ? c.text : c.textSecondary, fontWeight: bold ? '800' : '500' }}>{label}</Text>
      <Text style={{ color: bold ? c.orange : c.text, fontWeight: bold ? '800' : '600' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 16 },
  card: { padding: 18, borderRadius: 20, borderWidth: 1 },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 12 },
  subTitle: { fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  methodChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1 },
  payBtn: { backgroundColor: '#06B6D4', paddingVertical: 16, borderRadius: 999, alignItems: 'center' },
  payText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 14, padding: 12 },
});
