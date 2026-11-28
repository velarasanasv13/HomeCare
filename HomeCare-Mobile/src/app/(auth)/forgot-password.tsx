import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../api/client';
import { HomeCareLogo } from '../../components/HomeCareLogo';
import { ResponsiveContainer } from '../../components/MotionPrimitives';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    if (!email.trim()) {
      Alert.alert('Email Required', 'Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      const returnedOtp = res.data?.data?.devOtp;
      if (returnedOtp) setDevOtpHint(returnedOtp);
      setStep(2);
      Alert.alert('OTP Sent', returnedOtp ? `Demo OTP: ${returnedOtp}` : 'Check your email for the 6-digit OTP.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Unable to generate reset OTP.');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (!otp.trim() || newPassword.length < 6) {
      Alert.alert('Invalid Input', 'Enter the 6-digit OTP and a password of at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        email: email.trim(),
        otpOrToken: otp.trim(),
        newPassword,
      });
      Alert.alert('Password Reset', 'Your password has been updated. Please sign in.');
      router.replace('/(auth)/login');
    } catch (err: any) {
      Alert.alert('Reset Failed', err.response?.data?.message || 'Invalid or expired OTP.');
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
            <HomeCareLogo size={40} />
            <Text style={styles.title}>Reset Password</Text>
            <Text style={styles.subtitle}>
              {step === 1
                ? 'Enter your registered email to receive a 6-digit verification OTP.'
                : `Enter the OTP sent to ${email} and choose a new password.`}
            </Text>

            {step === 1 ? (
              <View style={styles.form}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="customer@homecare.in"
                  placeholderTextColor="#64748B"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <TouchableOpacity activeOpacity={0.85} onPress={sendOtp} disabled={loading} style={{ marginTop: 14 }}>
                  <LinearGradient colors={['#10B981', '#0EA5E9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
                    <Text style={styles.btnText}>{loading ? 'Sending OTP...' : 'Send Reset OTP →'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.form}>
                {devOtpHint && (
                  <View style={styles.otpBanner}>
                    <Text style={styles.otpBannerText}>Demo OTP: {devOtpHint}</Text>
                  </View>
                )}
                <Text style={styles.label}>6-Digit OTP</Text>
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor="#64748B"
                  keyboardType="number-pad"
                  value={otp}
                  onChangeText={setOtp}
                />
                <Text style={styles.label}>New Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor="#64748B"
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <TouchableOpacity activeOpacity={0.85} onPress={resetPassword} disabled={loading} style={{ marginTop: 14 }}>
                  <LinearGradient colors={['#10B981', '#0EA5E9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
                    <Text style={styles.btnText}>{loading ? 'Updating...' : 'Confirm New Password →'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
              <Text style={styles.backText}>← Back to Sign In</Text>
            </TouchableOpacity>
          </ResponsiveContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F6FA' },
  scroll: { padding: 24, paddingTop: 32, paddingBottom: 120 },
  title: { fontSize: 28, fontWeight: '800', color: '#0F172A', marginTop: 22 },
  subtitle: { fontSize: 14, color: '#64748B', marginTop: 6, marginBottom: 24, lineHeight: 20 },
  form: { gap: 10 },
  label: { fontSize: 11, fontWeight: '700', color: '#059669', textTransform: 'uppercase', letterSpacing: 0.8 },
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
  otpBanner: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: 12,
    borderRadius: 12,
  },
  otpBannerText: { color: '#059669', fontWeight: '800', fontSize: 13, textAlign: 'center' },
  btn: { paddingVertical: 16, borderRadius: 999, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  backLink: { marginTop: 24, alignItems: 'center' },
  backText: { color: '#059669', fontWeight: '700', fontSize: 14 },
});
