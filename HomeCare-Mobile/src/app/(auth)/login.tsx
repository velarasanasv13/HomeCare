import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginFormValues } from '../../schemas/authSchemas';
import { api, API_BASE_URL } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { HomeCareLogo } from '../../components/HomeCareLogo';
import { ResponsiveContainer } from '../../components/MotionPrimitives';

export default function LoginScreen() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, setValue, formState: { errors } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', values);
      const { accessToken, refreshToken, user } = res.data.data;
      await setSession(accessToken, refreshToken, user);
      if (user.role === 'PROVIDER') {
        router.replace('/(provider)/dashboard');
      } else {
        router.replace('/(customer)/home');
      }
    } catch (err: any) {
      const detail =
        err.response?.data?.message ||
        `Cannot reach backend (${API_BASE_URL}). Ensure backend is running.`;
      Alert.alert('Sign In Failed', detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 20}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ResponsiveContainer maxWidth={480}>
            <HomeCareLogo size={42} />
            <Text style={styles.title}>Access Portal</Text>
            <Text style={styles.subtitle}>Sign in to book smart home maintenance pros</Text>

            <View style={styles.form}>
              <Text style={styles.label}>Email</Text>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={styles.input}
                    placeholder="you@example.com"
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.email && <Text style={styles.err}>{errors.email.message}</Text>}

              <View style={styles.pwRow}>
                <Text style={styles.label}>Password</Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor="#64748B"
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.password && <Text style={styles.err}>{errors.password.message}</Text>}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleSubmit(onSubmit)()}
                disabled={loading}
                style={{ marginTop: 16 }}
              >
                <LinearGradient
                  colors={['#0B3558', '#0EA5A4']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>{loading ? 'Authenticating...' : 'Sign In →'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>INSTANT DEMO ACCESS</Text>
              <View style={styles.demoRow}>
                <TouchableOpacity
                  style={styles.demoChip}
                  onPress={() => {
                    setValue('email', 'customer@homecare.in');
                    setValue('password', 'Customer@123');
                  }}
                >
                  <Text style={styles.demoChipText}>Customer Demo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.demoChip}
                  onPress={() => {
                    setValue('email', 'rajesh.plumber@homecare.in');
                    setValue('password', 'Provider@123');
                  }}
                >
                  <Text style={styles.demoChipText}>Provider Demo</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.footer}>
              <TouchableOpacity onPress={() => router.push('/(auth)/register-customer')}>
                <Text style={styles.link}>New Customer? <Text style={styles.linkBold}>Create Account</Text></Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/(auth)/register-provider')}>
                <Text style={styles.link}>Service Provider? <Text style={styles.linkBold}>Register Here</Text></Text>
              </TouchableOpacity>
            </View>
          </ResponsiveContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F6FA' },
  scroll: { padding: 24, paddingTop: 32, paddingBottom: 120 },
  title: { fontSize: 28, fontWeight: '800', color: '#0F172A', marginTop: 24 },
  subtitle: { fontSize: 14, color: '#64748B', marginTop: 6, marginBottom: 24 },
  form: { gap: 10 },
  pwRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  label: { fontSize: 11, fontWeight: '700', color: '#059669', textTransform: 'uppercase', letterSpacing: 0.8 },
  forgotText: { fontSize: 12, fontWeight: '700', color: '#0284C7' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0F172A',
  },
  err: { color: '#DC2626', fontSize: 12 },
  primaryBtn: { paddingVertical: 16, borderRadius: 999, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  demoBox: {
    marginTop: 28,
    padding: 16,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 20,
  },
  demoTitle: { fontSize: 11, fontWeight: '800', color: '#059669', marginBottom: 10, letterSpacing: 0.8 },
  demoRow: { flexDirection: 'row', gap: 10 },
  demoChip: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 11, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1' },
  demoChipText: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  footer: { marginTop: 28, alignItems: 'center', gap: 12 },
  link: { fontSize: 14, color: '#64748B' },
  linkBold: { color: '#059669', fontWeight: '700' },
});
