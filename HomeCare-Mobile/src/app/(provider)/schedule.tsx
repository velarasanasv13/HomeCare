import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export default function ProviderScheduleScreen() {
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;

  const [online, setOnline] = useState(true);
  const [emergency, setEmergency] = useState(false);
  const [day, setDay] = useState('MONDAY');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('20:00');
  const [blockDate, setBlockDate] = useState('');

  const saveStatus = async () => {
    await api.put('/providers/me/profile', { online, availableForEmergency: emergency });
    Alert.alert('Updated', 'Availability status saved.');
  };

  const saveHours = async () => {
    await api.put('/providers/me/availability', { dayOfWeek: day, startTime, endTime, available: true });
    Alert.alert('Saved', `Working hours updated for ${day}`);
  };

  const addBlockedDate = async () => {
    if (!blockDate.trim()) return;
    await api.post('/providers/me/blocked-dates', { date: blockDate.trim(), reason: 'Personal leave' });
    setBlockDate('');
    Alert.alert('Blocked', 'Date marked as unavailable.');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: c.text }]}>Schedule & Availability</Text>

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: c.text }]}>Accepting Bookings (Online)</Text>
            <Switch value={online} onValueChange={setOnline} />
          </View>
          <View style={styles.row}>
            <Text style={[styles.label, { color: c.text }]}>Available for 24/7 Emergencies</Text>
            <Switch value={emergency} onValueChange={setEmergency} />
          </View>
          <TouchableOpacity style={[styles.btn, { backgroundColor: c.navy }]} onPress={saveStatus}>
            <Text style={styles.btnText}>Save Status</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.sec, { color: c.text }]}>Working Hours</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {DAYS.map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setDay(d)}
                style={[styles.chip, { backgroundColor: day === d ? c.orange : c.chipBg }]}
              >
                <Text style={{ color: day === d ? '#070B14' : c.text, fontSize: 11, fontWeight: '700' }}>{d.slice(0, 3)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} value={startTime} onChangeText={setStartTime} placeholder="08:00" placeholderTextColor={c.textSecondary} />
            <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} value={endTime} onChangeText={setEndTime} placeholder="20:00" placeholderTextColor={c.textSecondary} />
          </View>
          <TouchableOpacity style={[styles.btn, { backgroundColor: c.indigo }]} onPress={saveHours}>
            <Text style={styles.btnText}>Update Day Hours</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.sec, { color: c.text }]}>Block Unavailable Date</Text>
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} value={blockDate} onChangeText={setBlockDate} placeholder="YYYY-MM-DD (e.g. 2026-12-01)" placeholderTextColor={c.textSecondary} />
          <TouchableOpacity style={[styles.btn, { backgroundColor: c.navy }]} onPress={addBlockedDate}>
            <Text style={styles.btnText}>Block Date</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, gap: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800' },
  card: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '600' },
  sec: { fontSize: 15, fontWeight: '800' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  btn: { paddingVertical: 13, borderRadius: 999, alignItems: 'center' },
  btnText: { color: '#FFF', fontWeight: '700' },
});
