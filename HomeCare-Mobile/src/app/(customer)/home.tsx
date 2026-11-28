import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, useWindowDimensions, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';
import { AddressItem, ServiceCategory, HomeServiceItem, ProviderCard } from '../../types';
import { ServiceCard } from '../../components/ServiceCard';
import { FloatingWatermark, RadarPulse, ResponsiveContainer, ScalePressable, ShimmerSweep, SkeletonCard } from '../../components/MotionPrimitives';

const CAT_ICON_MAP: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  plumbing: 'water-pump',
  electrical: 'flash',
  carpentry: 'hammer-wrench',
  cleaning: 'broom',
  'ac-services': 'air-conditioner',
  painting: 'format-paint',
  'appliance-repair': 'washing-machine',
  'pest-control': 'bug',
};

const PROMOS = [
  {
    title: '25% OFF First Care',
    sub: 'Apply code WELCOME25 at checkout',
    badge: '%',
    icon: 'tag-outline' as const,
    bgImage: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80',
    cta: 'Launch AI Scan',
    route: '/(customer)/assistant',
  },
  {
    title: '30-Min Rapid SOS',
    sub: 'Live-tracked emergency plumbing & electrical',
    badge: '⚡',
    icon: 'flash' as const,
    bgImage: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80',
    cta: 'Urgent Dispatch',
    route: 'EMERGENCY',
  },
  {
    title: 'Smart AC Tune-Up',
    sub: 'Foam-jet coil & pressure diagnostics ₹599',
    badge: '❄',
    icon: 'snowflake' as const,
    bgImage: 'https://images.unsplash.com/photo-1631545806609-65a52333e79b?auto=format&fit=crop&w=900&q=80',
    cta: 'View Bookings',
    route: '/(customer)/bookings',
  },
];

export default function CustomerHomeScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const user = useAuthStore((s) => s.user);
  const selectedAddress = useAuthStore((s) => s.selectedAddress);
  const setSelectedAddress = useAuthStore((s) => s.setSelectedAddress);
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [promoIndex, setPromoIndex] = useState(0);
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [newStreet, setNewStreet] = useState('');
  const [newCity, setNewCity] = useState('Bengaluru');
  const [locError, setLocError] = useState('');
  const [savingLoc, setSavingLoc] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setPromoIndex((i) => (i + 1) % PROMOS.length), 4200);
    return () => clearInterval(timer);
  }, []);

  const categoriesQ = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data as ServiceCategory[],
  });

  const servicesQ = useQuery({
    queryKey: ['services', selectedCategoryId, search, emergencyOnly],
    queryFn: async () => {
      const res = await api.get('/services/search', {
        params: {
          categoryId: selectedCategoryId || undefined,
          query: search.trim() || undefined,
          emergencyOnly,
        },
      });
      return (res.data.data.content || []) as HomeServiceItem[];
    },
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
    enabled: !!user,
  });

  const activeLat = selectedAddress?.latitude ?? 12.9716;
  const activeLng = selectedAddress?.longitude ?? 77.5946;

  const providersQ = useQuery({
    queryKey: ['providers-nearby', activeLat, activeLng, selectedCategoryId],
    queryFn: async () =>
      (await api.get('/providers/nearby', { params: { lat: activeLat, lng: activeLng } })).data.data as ProviderCard[],
  });

  const useCurrentGpsLocation = async () => {
    setLocError('');
    setSavingLoc(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let lat = 12.9716;
      let lng = 77.5946;
      let detectedStreet = 'Current GPS Location';
      let detectedCity = 'Bengaluru';
      let detectedState = 'Karnataka';
      let detectedPin = '560001';

      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        try {
          const geo = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
          if (geo && geo.length > 0) {
            const g = geo[0];
            detectedStreet = [g.name, g.street, g.district].filter(Boolean).join(', ') || `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
            detectedCity = g.city || g.subregion || 'Bengaluru';
            detectedState = g.region || 'Karnataka';
            detectedPin = g.postalCode || '560001';
          }
        } catch {
          detectedStreet = `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        }
      }

      const res = await api.post('/addresses', {
        label: 'CURRENT',
        streetAddress: detectedStreet,
        city: detectedCity,
        state: detectedState,
        postalCode: detectedPin,
        latitude: lat,
        longitude: lng,
        defaultAddress: true,
      });
      const savedAddr = res.data.data as AddressItem;
      setSelectedAddress(savedAddr);
      qc.setQueryData(['addresses'], (old: AddressItem[] | undefined) => [savedAddr, ...(old || []).filter((a) => a.id !== savedAddr.id)]);
      await qc.invalidateQueries({ queryKey: ['addresses'] });
      setLocModalOpen(false);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Could not detect current location';
      setLocError(msg);
      Alert.alert('Location Error', msg);
    } finally {
      setSavingLoc(false);
    }
  };

  const saveManualAddress = async () => {
    setLocError('');
    if (!newStreet.trim()) {
      setLocError('Please enter your house/street address.');
      Alert.alert('Address Required', 'Please enter your house/street address.');
      return;
    }
    setSavingLoc(true);
    try {
      const res = await api.post('/addresses', {
        label: 'HOME',
        streetAddress: newStreet.trim(),
        city: newCity.trim() || 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        latitude: 12.9716,
        longitude: 77.5946,
        defaultAddress: true,
      });
      const savedAddr = res.data.data as AddressItem;
      setSelectedAddress(savedAddr);
      qc.setQueryData(['addresses'], (old: AddressItem[] | undefined) => [savedAddr, ...(old || []).filter((a) => a.id !== savedAddr.id)]);
      await qc.invalidateQueries({ queryKey: ['addresses'] });
      setNewStreet('');
      setLocModalOpen(false);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Could not save address';
      setLocError(msg);
      Alert.alert('Save Failed', msg);
    } finally {
      setSavingLoc(false);
    }
  };

  const activePromo = PROMOS[promoIndex];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer maxWidth={960}>
          {/* Live Status & Location Header */}
          <View style={styles.headerRow}>
            <View>
              <View style={styles.liveRow}>
                <RadarPulse color={c.navy} size={7} />
                <Text style={[styles.greeting, { color: c.orange }]}>
                  {(providersQ.data?.length || 3)} PROS ACTIVE · {user?.firstName?.toUpperCase() || 'GUEST'}
                </Text>
              </View>
              <TouchableOpacity style={styles.locRow} onPress={() => setLocModalOpen(true)}>
                <MaterialCommunityIcons name="map-marker-radius" size={18} color={c.orange} />
                <Text style={[styles.locText, { color: c.text, maxWidth: 230 }]} numberOfLines={1}>
                  {selectedAddress
                    ? `${selectedAddress.label} · ${selectedAddress.streetAddress}`
                    : 'Select House Location'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={18} color={c.textSecondary} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.bellBtn, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={() => router.push('/profile/notifications')}
            >
              <MaterialCommunityIcons name="bell-ring-outline" size={21} color={c.orange} />
              <View style={[styles.bellDot, { backgroundColor: c.teal }]} />
            </TouchableOpacity>
          </View>

          {/* Glass Search Bar */}
          <View style={styles.searchRow}>
            <View style={[styles.searchBox, { backgroundColor: c.card, borderColor: c.border }]}>
              <MaterialCommunityIcons name="magnify" size={20} color={c.orange} />
              <TextInput
                style={[styles.searchInput, { color: c.text }]}
                placeholder="Search AI repair, plumbing, AC..."
                placeholderTextColor={c.textSecondary}
                value={search}
                onChangeText={setSearch}
              />
            </View>
            <TouchableOpacity
              style={[
                styles.filterBtn,
                { backgroundColor: emergencyOnly ? '#F43F5E' : c.card, borderColor: emergencyOnly ? '#F43F5E' : c.border },
              ]}
              onPress={() => setEmergencyOnly((v) => !v)}
            >
              <MaterialCommunityIcons
                name="alarm-light-outline"
                size={20}
                color={emergencyOnly ? '#FFFFFF' : '#F43F5E'}
              />
            </TouchableOpacity>
          </View>

          {/* Clean Navy-Teal Gradient Promo Banner */}
          <View style={styles.promoWrap}>
            <LinearGradient
              colors={['#0B3558', '#0EA5A4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.promoCard}
            >
              <FloatingWatermark spin={activePromo.icon === 'snowflake'}>
                <MaterialCommunityIcons name={activePromo.icon} size={135} color="#FFFFFF" />
              </FloatingWatermark>
              <ShimmerSweep />
            <View style={styles.promoLeft}>
              <Text style={styles.promoTitle}>{activePromo.title}</Text>
              <Text style={styles.promoSub}>{activePromo.sub}</Text>
              <ScalePressable
                style={styles.claimBtn}
                onPress={() => {
                  if (activePromo.route === 'EMERGENCY') {
                    setEmergencyOnly(true);
                  } else {
                    router.push(activePromo.route as any);
                  }
                }}
              >
                <Text style={styles.claimText}>{activePromo.cta}</Text>
              </ScalePressable>
              <View style={styles.dotsRow}>
                {PROMOS.map((_, idx) => (
                  <TouchableOpacity key={idx} onPress={() => setPromoIndex(idx)}>
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: idx === promoIndex ? '#FFFFFF' : 'rgba(255,255,255,0.35)', width: idx === promoIndex ? 18 : 6 },
                      ]}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.percentBadge}>
              <Text style={styles.percentText}>{activePromo.badge}</Text>
            </View>
            </LinearGradient>
          </View>

          {/* Responsive Smart Categories Grid (4 cols desktop / 3 cols mobile) */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Smart Categories</Text>
            {selectedCategoryId && (
              <TouchableOpacity onPress={() => setSelectedCategoryId(null)}>
                <Text style={{ color: c.orange, fontWeight: '700', fontSize: 13 }}>Reset</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.catGrid}>
            {(categoriesQ.data || []).map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <ScalePressable
                  key={cat.id}
                  containerStyle={{ width: isDesktop ? '23.5%' : '31.5%' }}
                  style={[
                    styles.catCard,
                    {
                      backgroundColor: active ? c.peach : c.card,
                      borderColor: active ? c.orange : c.border,
                    },
                  ]}
                  onPress={() => setSelectedCategoryId(active ? null : cat.id)}
                >
                  <View style={[styles.catIconWrap, { backgroundColor: active ? 'rgba(52, 211, 153, 0.22)' : c.peach }]}>
                    <MaterialCommunityIcons
                      name={CAT_ICON_MAP[cat.slug] || 'wrench'}
                      size={24}
                      color={c.orange}
                    />
                  </View>
                  <Text style={[styles.catName, { color: c.text }]} numberOfLines={2}>{cat.name}</Text>
                </ScalePressable>
              );
            })}
          </View>

          {/* Live Verified Specialists */}
          <Text style={[styles.sectionTitle, { color: c.text, marginTop: 8, marginBottom: 12 }]}>
            Live Verified Specialists
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.techScroll}>
            {(providersQ.data || []).map((p) => (
              <View key={p.id} style={[styles.techCard, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={styles.techTop}>
                  <View style={[styles.avatar, { backgroundColor: c.peach }]}>
                    <Text style={[styles.avatarText, { color: c.orange }]}>{p.fullName.charAt(0)}</Text>
                  </View>
                  <View style={styles.verifiedBadge}>
                    <RadarPulse color={c.navy} size={5} />
                    <Text style={{ fontSize: 10, fontWeight: '800', color: c.orange }}>ONLINE</Text>
                  </View>
                </View>
                <Text style={[styles.techName, { color: c.text }]} numberOfLines={1}>{p.fullName}</Text>
                <Text style={[styles.techSpec, { color: c.textSecondary }]} numberOfLines={1}>{p.specialization}</Text>
                <View style={styles.techFooter}>
                  <Text style={[styles.techMeta, { color: c.teal }]}>★ {p.averageRating} · {p.completedJobs}</Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: c.indigo }}>
                    {p.distanceKm != null ? `${p.distanceKm} km` : 'Nearby'}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Popular Services */}
          <Text style={[styles.sectionTitle, { color: c.text, marginTop: 18, marginBottom: 12 }]}>
            {emergencyOnly ? '24/7 Emergency Services' : 'Featured Services'}
          </Text>
          {servicesQ.isLoading ? (
            <>
              <SkeletonCard bg={c.card} />
              <SkeletonCard bg={c.card} />
            </>
          ) : (
            <View style={isDesktop ? styles.servicesGridDesktop : undefined}>
              {(servicesQ.data || []).map((svc) => (
                <View key={svc.id} style={isDesktop ? { width: '48.8%' } : undefined}>
                  <ServiceCard
                    service={svc}
                    onPress={() => router.push({ pathname: '/booking/[serviceId]', params: { serviceId: String(svc.id) } })}
                  />
                </View>
              ))}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <Modal visible={locModalOpen} transparent animationType="slide" onRequestClose={() => setLocModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Select House Location</Text>
              <TouchableOpacity onPress={() => setLocModalOpen(false)}>
                <MaterialCommunityIcons name="close" size={22} color={c.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={{ gap: 8 }}>
              {(addressesQ.data || []).map((addr) => {
                const isSel = selectedAddress?.id === addr.id;
                return (
                  <TouchableOpacity
                    key={addr.id}
                    onPress={() => {
                      setSelectedAddress(addr);
                      setLocModalOpen(false);
                    }}
                    style={[
                      styles.addrOption,
                      { borderColor: isSel ? c.orange : c.border, backgroundColor: isSel ? c.peach : c.background },
                    ]}
                  >
                    <Text style={{ fontWeight: '800', color: c.navy, fontSize: 12 }}>{addr.label}</Text>
                    <Text style={{ color: c.text, fontSize: 13, marginTop: 2 }}>{addr.streetAddress}, {addr.city}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {locError !== '' && (
              <View style={{ backgroundColor: '#FEE2E2', padding: 10, borderRadius: 10 }}>
                <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '700' }}>{locError}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.gpsBtn, { backgroundColor: c.peach, borderColor: c.orange }]}
              onPress={useCurrentGpsLocation}
              disabled={savingLoc}
            >
              <MaterialCommunityIcons name="crosshairs-gps" size={18} color={c.navy} />
              <Text style={{ color: c.navy, fontWeight: '800', fontSize: 13 }}>
                {savingLoc ? 'Detecting...' : 'Use Current Location (Google GPS)'}
              </Text>
            </TouchableOpacity>

            <Text style={[styles.modalSub, { color: c.textSecondary }]}>Or add & save a house address:</Text>
            <TextInput
              style={[styles.modalInput, { borderColor: c.border, color: c.text }]}
              placeholder="House / Street / Area"
              placeholderTextColor={c.textSecondary}
              value={newStreet}
              onChangeText={setNewStreet}
            />
            <TextInput
              style={[styles.modalInput, { borderColor: c.border, color: c.text }]}
              placeholder="City"
              placeholderTextColor={c.textSecondary}
              value={newCity}
              onChangeText={setNewCity}
            />
            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: c.navy }]} onPress={saveManualAddress} disabled={savingLoc}>
              <Text style={styles.modalBtnText}>{savingLoc ? 'Saving...' : 'Save & Set House Address'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  greeting: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  locText: { fontSize: 17, fontWeight: '800' },
  bellBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4 },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, height: 48 },
  searchInput: { flex: 1, fontSize: 14 },
  filterBtn: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  promoWrap: { borderRadius: 24, marginBottom: 22, overflow: 'hidden' },
  promoCard: { borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  promoLeft: { flex: 1, paddingRight: 12 },
  promoTitle: { fontSize: 21, fontWeight: '800', color: '#FFFFFF' },
  promoSub: { fontSize: 12, marginTop: 4, marginBottom: 12, color: 'rgba(255,255,255,0.9)' },
  claimBtn: { backgroundColor: '#090D16', alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999 },
  claimText: { color: '#34D399', fontSize: 12, fontWeight: '800' },
  dotsRow: { flexDirection: 'row', gap: 5, marginTop: 12 },
  dot: { height: 6, borderRadius: 3 },
  percentBadge: { width: 62, height: 62, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-10deg' }] },
  percentText: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 14 },
  catCard: { width: '100%', minHeight: 102, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  catIconWrap: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  catName: { fontSize: 12, fontWeight: '700', textAlign: 'center', lineHeight: 15 },
  techScroll: { marginHorizontal: -4 },
  techCard: { width: 178, padding: 14, borderRadius: 20, borderWidth: 1, marginHorizontal: 4 },
  techTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800' },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(16, 185, 129, 0.14)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 99 },
  techName: { fontSize: 14, fontWeight: '700' },
  techSpec: { fontSize: 11, marginTop: 2 },
  techFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  techMeta: { fontSize: 12, fontWeight: '700' },
  servicesGridDesktop: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11, 53, 88, 0.45)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, gap: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  addrOption: { padding: 12, borderRadius: 14, borderWidth: 1.5 },
  modalSub: { fontSize: 12, fontWeight: '700', marginTop: 6 },
  modalInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  modalBtn: { paddingVertical: 14, borderRadius: 999, alignItems: 'center', marginTop: 4 },
  modalBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  gpsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 14, borderWidth: 1.5, marginTop: 4 },
});
