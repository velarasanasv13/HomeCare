import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

export default function AiAssistantScreen() {
  const router = useRouter();
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;

  const [message, setMessage] = useState('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.6,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      setImageBase64(res.assets[0].base64);
    }
  };

  const askAssistant = async () => {
    if (!message.trim() && !imageBase64) return;
    setLoading(true);
    try {
      const res = await api.post('/ai/repair-assistant', {
        message,
        imageBase64,
        imageMimeType: 'image/jpeg',
      });
      setResult(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: c.text }]}>AI Repair Assistant</Text>
        <Text style={[styles.sub, { color: c.textSecondary }]}>
          Describe your household issue or upload a photo for instant service guidance.
        </Text>

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <TextInput
            style={[styles.input, { color: c.text }]}
            placeholder="e.g. My kitchen tap is leaking or AC is not cooling..."
            placeholderTextColor={c.textSecondary}
            multiline
            value={message}
            onChangeText={setMessage}
          />
          <View style={styles.row}>
            <TouchableOpacity style={[styles.photoBtn, { backgroundColor: c.peach }]} onPress={pickImage}>
              <MaterialCommunityIcons name="camera-outline" size={18} color={c.orange} />
              <Text style={{ color: c.orange, fontWeight: '700', fontSize: 12 }}>
                {imageBase64 ? 'Photo Attached' : 'Attach Photo'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sendBtn} onPress={askAssistant} disabled={loading}>
              <Text style={styles.sendText}>{loading ? 'Analyzing...' : 'Analyze Issue'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading && <ActivityIndicator color={c.orange} style={{ marginTop: 20 }} />}

        {result && (
          <View style={[styles.resultCard, { backgroundColor: c.card, borderColor: c.border }]}>
            {result.safetyWarning && (
              <View style={styles.warnBox}>
                <Text style={styles.warnText}>{result.safetyWarning}</Text>
              </View>
            )}
            <Text style={[styles.replyText, { color: c.text }]}>{result.reply}</Text>
            <Text style={[styles.disclaimer, { color: c.textSecondary }]}>{result.disclaimer}</Text>

            {(result.suggestedServices || []).map((s: any) => (
              <TouchableOpacity
                key={s.serviceId}
                style={[styles.svcChip, { backgroundColor: c.peach }]}
                onPress={() => router.push({ pathname: '/booking/[serviceId]', params: { serviceId: String(s.serviceId) } })}
              >
                <View>
                  <Text style={{ color: c.text, fontWeight: '700', fontSize: 14 }}>{s.serviceName}</Text>
                  <Text style={{ color: c.textSecondary, fontSize: 12 }}>{s.categoryName} · ₹{s.basePrice}</Text>
                </View>
                <Text style={{ color: c.orange, fontWeight: '800', fontSize: 13 }}>Book →</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20 },
  title: { fontSize: 24, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 4, marginBottom: 16 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1 },
  input: { minHeight: 90, fontSize: 15, textAlignVertical: 'top' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  photoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  sendBtn: { backgroundColor: '#06B6D4', paddingHorizontal: 20, paddingVertical: 11, borderRadius: 999 },
  sendText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  resultCard: { marginTop: 18, padding: 16, borderRadius: 20, borderWidth: 1, gap: 12 },
  warnBox: { backgroundColor: '#FEE2E2', padding: 12, borderRadius: 12 },
  warnText: { color: '#DC2626', fontSize: 12, fontWeight: '700' },
  replyText: { fontSize: 14, lineHeight: 20 },
  disclaimer: { fontSize: 11, fontStyle: 'italic' },
  svcChip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 16 },
});
