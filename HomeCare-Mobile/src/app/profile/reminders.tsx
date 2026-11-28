import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

export default function RemindersScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;

  const [title, setTitle] = useState('');
  const [months, setMonths] = useState('6');

  const remindersQ = useQuery({
    queryKey: ['reminders'],
    queryFn: async () => (await api.get('/reminders')).data.data as any[],
  });

  const addReminder = async () => {
    if (!title.trim()) return;
    await api.post('/reminders', { title: title.trim(), intervalMonths: Number(months) || 6 });
    setTitle('');
    qc.invalidateQueries({ queryKey: ['reminders'] });
  };

  const remove = async (id: number) => {
    await api.delete(`/reminders/${id}`);
    qc.invalidateQueries({ queryKey: ['reminders'] });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>Maintenance Reminders</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.sec, { color: c.text }]}>Schedule Recurring Care</Text>
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="e.g. Split AC Servicing" placeholderTextColor={c.textSecondary} value={title} onChangeText={setTitle} />
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="Repeat every (months)" keyboardType="numeric" value={months} onChangeText={setMonths} />
          <TouchableOpacity style={styles.btn} onPress={addReminder}>
            <Text style={styles.btnText}>Add Reminder</Text>
          </TouchableOpacity>
        </View>

        {(remindersQ.data || []).map((r) => (
          <View key={r.id} style={[styles.card, { backgroundColor: c.card, borderColor: c.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
            <View>
              <Text style={{ color: c.text, fontWeight: '700', fontSize: 15 }}>{r.title}</Text>
              <Text style={{ color: c.textSecondary, fontSize: 12 }}>Every {r.intervalMonths} months · Next: {r.nextDueDate}</Text>
            </View>
            <TouchableOpacity onPress={() => remove(r.id)}>
              <Text style={{ color: '#DC2626', fontWeight: '700', fontSize: 12 }}>Remove</Text>
            </TouchableOpacity>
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
  card: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 10 },
  sec: { fontSize: 15, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  btn: { backgroundColor: '#06B6D4', paddingVertical: 13, borderRadius: 999, alignItems: 'center' },
  btnText: { color: '#FFF', fontWeight: '700' },
});
