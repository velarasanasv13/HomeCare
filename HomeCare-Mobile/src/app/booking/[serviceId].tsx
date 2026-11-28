import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../../api/client';
import { HomeServiceItem, ProviderCard, AddressItem } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

const TIME_SLOTS = ['08:00 AM', '10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM'];

export default function BookServiceScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const selectedAddress = useAuthStore((s) => s.selectedAddress);
  const setSelectedAddress = useAuthStore((s) => s.setSelectedAddress);
  const c = isDark ? darkPalette : lightPalette;
  const insets = useSafeAreaInsets();

  const dates = useMemo(() => {
    const arr: { iso: string; day: string; num: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      arr.push({
        iso: d.toISOString().split('T')[0],
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        num: String(d.getDate()),
      });
    }
    return arr;
  }, []);

  const [selectedDate, setSelectedDate] = useState(dates[0].iso);
  const [selectedSlot, setSelectedSlot] = useState('10:00 AM');
  const [selectedProviderId, setSelectedProviderId] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [emergency, setEmergency] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [bookedResult, setBookedResult] = useState<{ id: number; bookingCode: string } | null>(null);

  const serviceQ = useQuery({
    queryKey: ['service', serviceId],
    queryFn: async () => (await api.get(`/services/${serviceId}`)).data.data as HomeServiceItem,
  });

  const addressesQ = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const list = (await api.get('/addresses')).data.data as AddressItem[];
      if (!selectedAddress && list.length > 0) {
        setSelectedAddress(list[0]);
      }
      return list;
    },
  });

  const activeAddress = selectedAddress ?? addressesQ.data?.[0] ?? null;

  const providersQ = useQuery({
    queryKey: ['service-providers', serviceId, activeAddress?.latitude, activeAddress?.longitude],
    queryFn: async () =>
      (
        await api.get('/providers/nearby', {
          params: {
            serviceId,
            lat: activeAddress?.latitude ?? 12.9716,
            lng: activeAddress?.longitude ?? 77.5946,
          },
        })
      ).data.data as ProviderCard[],
  });

  const effectiveProviderId = selectedProviderId ?? providersQ.data?.[0]?.id ?? null;

  const availabilityQ = useQuery({
    queryKey: ['availability', effectiveProviderId, selectedDate],
    queryFn: async () =>
      (await api.get('/providers/availability', { params: { providerId: effectiveProviderId, date: selectedDate } })).data.data as { slot: string; available: boolean }[],
    enabled: !!effectiveProviderId,
  });

  // Auto-select first available slot if current slot is already booked
  useEffect(() => {
    const slots = availabilityQ.data;
    if (!slots || slots.length === 0) return;
    const current = slots.find((s) => s.slot === selectedSlot);
    if (current && !current.available) {
      const firstFree = slots.find((s) => s.available);
      if (firstFree) setSelectedSlot(firstFree.slot);
    }
  }, [availabilityQ.data, selectedSlot]);

  const estimateQ = useQuery({
    queryKey: ['estimate', serviceId, selectedProviderId, emergency, couponCode],
    queryFn: async () =>
      (
        await api.post('/bookings/estimate', {
          serviceId: Number(serviceId),
          providerId: selectedProviderId,
          emergency,
          couponCode: couponCode.trim() || undefined,
        })
      ).data.data,
    enabled: !!serviceId,
  });

  const handleBook = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      let addressId = activeAddress?.id;
      if (!addressId) {
        const created = await api.post('/addresses', {
          label: 'HOME',
          streetAddress: 'Default Residency, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          latitude: 12.9716,
          longitude: 77.5946,
          defaultAddress: true,
        });
        addressId = created.data.data.id;
        setSelectedAddress(created.data.data);
        qc.invalidateQueries({ queryKey: ['addresses'] });
      }

      const res = await api.post('/bookings', {
        serviceId: Number(serviceId),
        providerId: selectedProviderId,
        addressId,
        appointmentDate: selectedDate,
        timeSlot: selectedSlot,
        problemDescription: description.trim() || undefined,
        emergency,
        couponCode: couponCode.trim() || undefined,
      });

      const created = res.data?.data;
      await qc.invalidateQueries({ queryKey: ['my-bookings'] });
      await qc.invalidateQueries({ queryKey: ['availability'] });
      setBookedResult({ id: created.id, bookingCode: created.bookingCode });
      Alert.alert('Successfully Booked!', `Booking ${created.bookingCode} added to My Bookings.`);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Unable to create booking';
      setErrorMsg(msg);
      Alert.alert('Booking Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const svc = serviceQ.data;
  const total = estimateQ.data?.totalAmount ?? svc?.basePrice ?? 0;
  const slotMap = useMemo(() => {
    const m: Record<string, boolean> = {};
    (availabilityQ.data || []).forEach((s) => { m[s.slot] = s.available; });
    return m;
  }, [availabilityQ.data]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.circleBtn, { backgroundColor: c.card }]}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: c.text }]}>Book Service</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {bookedResult && (
          <View style={styles.successCard}>
            <MaterialCommunityIcons name="check-circle" size={28} color="#16A34A" />
            <View style={{ flex: 1 }}>
              <Text style={styles.successTitle}>Successfully Booked! ({bookedResult.bookingCode})</Text>
              <Text style={styles.successSub}>Your appointment has been added to My Bookings.</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <TouchableOpacity style={styles.myBookingsBtn} onPress={() => router.replace('/(customer)/bookings')}>
                  <Text style={styles.myBookingsText}>View My Bookings</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.payNowBtn}
                  onPress={() => router.replace({ pathname: '/payment/[bookingId]', params: { bookingId: String(bookedResult.id) } })}
                >
                  <Text style={styles.myBookingsText}>Pay Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {errorMsg !== '' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {svc && (
          <View style={[styles.heroCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={[styles.heroIcon, { backgroundColor: c.peach }]}>
              <MaterialCommunityIcons name="wrench" size={34} color={c.orange} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.svcTitle, { color: c.text }]}>{svc.name}</Text>
              <Text style={{ color: c.textSecondary, fontSize: 12, marginTop: 2 }}>
                ★ {svc.averageRating} ({svc.totalReviews} reviews)
              </Text>
              <View style={[styles.startBadge, { backgroundColor: c.peach }]}>
                <Text style={{ color: c.navy, fontSize: 12, fontWeight: '700' }}>
                  Starting at ₹{svc.basePrice}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Read-only Saved Service Address from Home */}
        <View style={[styles.addrBanner, { backgroundColor: c.card, borderColor: c.border }]}>
          <MaterialCommunityIcons name="map-marker-check" size={20} color={c.teal} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 10, fontWeight: '800', color: c.teal }}>
              SERVICE ADDRESS {activeAddress ? `(${activeAddress.label})` : ''}
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: c.text, marginTop: 2 }}>
              {activeAddress
                ? `${activeAddress.streetAddress}, ${activeAddress.city}`
                : addressesQ.isLoading
                ? 'Loading your saved address...'
                : 'Default Residency, Bengaluru (select on Home to change)'}
            </Text>
          </View>
        </View>

        {/* Technician Selection */}
        <Text style={[styles.sectionLabel, { color: c.text }]}>Select Technician</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginBottom: 18 }}>
          <TouchableOpacity
            onPress={() => setSelectedProviderId(null)}
            style={[
              styles.techOption,
              {
                backgroundColor: selectedProviderId === null ? c.peach : c.card,
                borderColor: selectedProviderId === null ? c.orange : c.border,
              },
            ]}
          >
            <Text style={{ fontWeight: '700', color: c.text, fontSize: 13 }}>Auto-Assign Best</Text>
            <Text style={{ color: c.textSecondary, fontSize: 11 }}>Closest available</Text>
          </TouchableOpacity>
          {(providersQ.data || []).map((p) => {
            const active = selectedProviderId === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => setSelectedProviderId(p.id)}
                style={[
                  styles.techOption,
                  { backgroundColor: active ? c.peach : c.card, borderColor: active ? c.orange : c.border },
                ]}
              >
                <Text style={{ fontWeight: '700', color: c.text, fontSize: 13 }}>{p.fullName}</Text>
                <Text style={{ color: c.textSecondary, fontSize: 11 }}>★ {p.averageRating} · {p.experienceYears}y exp</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Horizontal Date Picker */}
        <Text style={[styles.sectionLabel, { color: c.text }]}>Select Date</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 18 }}>
          {dates.map((d) => {
            const active = selectedDate === d.iso;
            return (
              <TouchableOpacity
                key={d.iso}
                onPress={() => setSelectedDate(d.iso)}
                style={[
                  styles.datePill,
                  {
                    backgroundColor: active ? c.orange : c.card,
                    borderColor: active ? c.orange : c.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, color: active ? '#FFF' : c.textSecondary, fontWeight: '600' }}>{d.day}</Text>
                <Text style={{ fontSize: 15, color: active ? '#FFF' : c.text, fontWeight: '800', marginTop: 4 }}>{d.num}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Time Slot Grid (Disables already booked slots) */}
        <Text style={[styles.sectionLabel, { color: c.text }]}>Select Available Time</Text>
        <View style={styles.slotGrid}>
          {TIME_SLOTS.map((slot) => {
            const available = slotMap[slot] !== false;
            const active = selectedSlot === slot && available;
            return (
              <TouchableOpacity
                key={slot}
                disabled={!available}
                onPress={() => setSelectedSlot(slot)}
                style={[
                  styles.slotPill,
                  {
                    backgroundColor: !available ? c.chipBg : active ? c.orange : c.card,
                    borderColor: active ? c.orange : c.border,
                    opacity: available ? 1 : 0.45,
                  },
                ]}
              >
                <Text style={{ color: active ? '#FFF' : c.text, fontSize: 12, fontWeight: '700' }}>
                  {slot}{!available ? ' (Booked)' : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Problem Notes & Coupon */}
        <Text style={[styles.sectionLabel, { color: c.text, marginTop: 14 }]}>Problem Details</Text>
        <TextInput
          style={[styles.textArea, { backgroundColor: c.card, borderColor: c.border, color: c.text }]}
          placeholder="Describe the issue..."
          placeholderTextColor={isDark ? '#CBD5E1' : c.textSecondary}
          multiline
          value={description}
          onChangeText={setDescription}
        />

        <View style={styles.couponRow}>
          <TextInput
            style={[styles.couponInput, { backgroundColor: c.card, borderColor: c.border, color: c.text }]}
            placeholder="Promo code (e.g. WELCOME25)"
            placeholderTextColor={isDark ? '#CBD5E1' : c.textSecondary}
            autoCapitalize="characters"
            value={couponCode}
            onChangeText={setCouponCode}
          />
          <TouchableOpacity
            onPress={() => setEmergency((v) => !v)}
            style={[styles.emergToggle, { backgroundColor: emergency ? '#DC2626' : c.card, borderColor: c.border }]}
          >
            <Text style={{ color: emergency ? '#FFF' : c.text, fontSize: 12, fontWeight: '700' }}>
              {emergency ? 'Urgent ON' : 'Urgent?'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom Sticky Total + Confirm Button */}
      <View style={[styles.bottomBar, { backgroundColor: c.card, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 14) }]}>
        <View>
          <Text style={{ fontSize: 12, color: c.textSecondary }}>Total price</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: c.orange }}>₹{total}</Text>
        </View>
        <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: c.navy }]} onPress={handleBook} disabled={submitting}>
          <Text style={styles.confirmText}>{submitting ? 'Booking...' : 'Confirm Booking'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10 },
  circleBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 17, fontWeight: '800' },
  scroll: { padding: 20, paddingBottom: 120 },
  successCard: { flexDirection: 'row', gap: 12, backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC', padding: 14, borderRadius: 18, marginBottom: 14, alignItems: 'flex-start' },
  successTitle: { fontSize: 14, fontWeight: '800', color: '#166534' },
  successSub: { fontSize: 12, color: '#15803D', marginTop: 2 },
  myBookingsBtn: { backgroundColor: '#0B3558', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  payNowBtn: { backgroundColor: '#0EA5A4', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  myBookingsText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  errorBox: { backgroundColor: '#FEE2E2', padding: 12, borderRadius: 12, marginBottom: 14 },
  errorText: { color: '#DC2626', fontSize: 13, fontWeight: '700' },
  heroCard: { flexDirection: 'row', padding: 14, borderRadius: 20, borderWidth: 1, gap: 14, alignItems: 'center', marginBottom: 14 },
  heroIcon: { width: 70, height: 70, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  svcTitle: { fontSize: 17, fontWeight: '800' },
  startBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginTop: 8 },
  addrBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, marginBottom: 18 },
  sectionLabel: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  techOption: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, borderWidth: 1, minWidth: 130 },
  datePill: { width: 52, paddingVertical: 12, borderRadius: 18, borderWidth: 1, alignItems: 'center' },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotPill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, borderWidth: 1 },
  textArea: { borderRadius: 16, borderWidth: 1, padding: 14, minHeight: 80, textAlignVertical: 'top', marginBottom: 14 },
  couponRow: { flexDirection: 'row', gap: 10 },
  couponInput: { flex: 1, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 13 },
  emergToggle: { paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, justifyContent: 'center' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  confirmBtn: { paddingHorizontal: 26, paddingVertical: 15, borderRadius: 999 },
  confirmText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
