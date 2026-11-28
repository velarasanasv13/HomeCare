import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../../api/client';
import { AddressItem } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

const LABELS = ['HOME', 'OFFICE', 'OTHER'] as const;

export default function AddressesScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const setSelectedAddress = useAuthStore((s) => s.setSelectedAddress);
  const c = isDark ? darkPalette : lightPalette;

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [label, setLabel] = useState<string>('HOME');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [stateName, setStateName] = useState('Karnataka');
  const [postalCode, setPostalCode] = useState('560001');
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({});

  const addressesQ = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => (await api.get('/addresses')).data.data as AddressItem[],
  });

  const fillGps = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Location permission is required to detect your current address.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      Alert.alert('GPS Captured', `Lat: ${pos.coords.latitude.toFixed(4)}, Lng: ${pos.coords.longitude.toFixed(4)}`);
    } catch {
      Alert.alert('GPS Unavailable', 'Using default city coordinates.');
    }
  };

  const openEdit = (a: AddressItem) => {
    setEditingId(a.id);
    setLabel(a.label);
    setStreet(a.streetAddress);
    setLandmark(a.landmark || '');
    setCity(a.city);
    setStateName(a.state);
    setPostalCode(a.postalCode);
    setCoords({ lat: a.latitude, lng: a.longitude });
    setShowForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setLabel('HOME');
    setStreet('');
    setLandmark('');
    setCity('Bengaluru');
    setStateName('Karnataka');
    setPostalCode('560001');
    setShowForm(false);
  };

  const saveAddress = async () => {
    if (!street.trim() || !city.trim()) {
      Alert.alert('Missing Fields', 'Please enter street address and city.');
      return;
    }
    try {
      const payload = {
        label,
        streetAddress: street.trim(),
        landmark: landmark.trim() || undefined,
        city: city.trim(),
        state: stateName.trim() || 'Karnataka',
        postalCode: postalCode.trim() || '560001',
        latitude: coords.lat ?? 12.9716,
        longitude: coords.lng ?? 77.5946,
        defaultAddress: true,
      };
      const res = editingId
        ? await api.put(`/addresses/${editingId}`, payload)
        : await api.post('/addresses', payload);
      setSelectedAddress(res.data.data);
      resetForm();
      qc.invalidateQueries({ queryKey: ['addresses'] });
    } catch (err: any) {
      Alert.alert('Save Failed', err.response?.data?.message || 'Unable to save address');
    }
  };

  const setDefault = async (a: AddressItem) => {
    await api.put(`/addresses/${a.id}/default`);
    setSelectedAddress({ ...a, defaultAddress: true });
    qc.invalidateQueries({ queryKey: ['addresses'] });
  };

  const remove = async (id: number) => {
    await api.delete(`/addresses/${id}`);
    qc.invalidateQueries({ queryKey: ['addresses'] });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>Saved Addresses</Text>
        <TouchableOpacity onPress={() => (showForm ? resetForm() : setShowForm(true))}>
          <Text style={{ color: c.orange, fontWeight: '700' }}>{showForm ? 'Close' : '+ Add'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {showForm && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={{ fontWeight: '800', color: c.text, fontSize: 15 }}>
              {editingId ? 'Edit Address' : 'Add New Address'}
            </Text>
            <View style={styles.labelRow}>
              {LABELS.map((l) => (
                <TouchableOpacity
                  key={l}
                  onPress={() => setLabel(l)}
                  style={[styles.chip, { backgroundColor: label === l ? c.orange : c.chipBg }]}
                >
                  <Text style={{ color: label === l ? '#FFF' : c.text, fontSize: 12, fontWeight: '700' }}>{l}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={fillGps} style={[styles.chip, { backgroundColor: c.peach }]}>
                <Text style={{ color: c.navy, fontSize: 12, fontWeight: '700' }}>Use GPS</Text>
              </TouchableOpacity>
            </View>
            <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="Street / Flat / Building" placeholderTextColor={isDark ? '#CBD5E1' : c.textSecondary} value={street} onChangeText={setStreet} />
            <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="Landmark (optional)" placeholderTextColor={isDark ? '#CBD5E1' : c.textSecondary} value={landmark} onChangeText={setLandmark} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[styles.input, { flex: 1, borderColor: c.border, color: c.text }]} placeholder="City" placeholderTextColor={isDark ? '#CBD5E1' : c.textSecondary} value={city} onChangeText={setCity} />
              <TextInput style={[styles.input, { flex: 1, borderColor: c.border, color: c.text }]} placeholder="PIN Code" placeholderTextColor={isDark ? '#CBD5E1' : c.textSecondary} value={postalCode} onChangeText={setPostalCode} />
            </View>
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: c.navy }]} onPress={saveAddress}>
              <Text style={styles.saveText}>{editingId ? 'Update Address' : 'Save & Use Address'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {addressesQ.isLoading && <ActivityIndicator color={c.orange} style={{ marginTop: 24 }} />}

        {!addressesQ.isLoading && (addressesQ.data || []).length === 0 && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, alignItems: 'center', paddingVertical: 28 }]}>
            <MaterialCommunityIcons name="map-marker-plus-outline" size={36} color={c.orange} />
            <Text style={{ color: c.text, fontWeight: '700', marginTop: 8 }}>No saved addresses yet</Text>
            <Text style={{ color: c.textSecondary, fontSize: 12, textAlign: 'center' }}>
              Tap "+ Add" above to save your home or office address.
            </Text>
          </View>
        )}

        {(addressesQ.data || []).map((a) => (
          <View key={a.id} style={[styles.card, { backgroundColor: c.card, borderColor: a.defaultAddress ? c.orange : c.border }]}>
            <View style={styles.row}>
              <View style={[styles.badge, { backgroundColor: c.peach }]}>
                <Text style={{ color: c.navy, fontSize: 11, fontWeight: '800' }}>{a.label}</Text>
              </View>
              {a.defaultAddress && <Text style={{ color: c.teal, fontSize: 12, fontWeight: '700' }}>Default</Text>}
            </View>
            <Text style={[styles.addrText, { color: c.text }]}>{a.streetAddress}</Text>
            <Text style={{ color: c.textSecondary, fontSize: 12 }}>{a.city}, {a.state} - {a.postalCode}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => openEdit(a)}>
                <Text style={{ color: c.indigo, fontWeight: '700', fontSize: 12 }}>Edit</Text>
              </TouchableOpacity>
              {!a.defaultAddress && (
                <TouchableOpacity onPress={() => setDefault(a)}>
                  <Text style={{ color: c.teal, fontWeight: '700', fontSize: 12 }}>Set Default</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => remove(a.id)}>
                <Text style={{ color: '#DC2626', fontWeight: '700', fontSize: 12 }}>Delete</Text>
              </TouchableOpacity>
            </View>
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
  scroll: { padding: 20, gap: 12, paddingBottom: 40 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 8 },
  labelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  saveBtn: { paddingVertical: 13, borderRadius: 999, alignItems: 'center', marginTop: 4 },
  saveText: { color: '#FFF', fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  addrText: { fontSize: 15, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 18, marginTop: 6 },
});
