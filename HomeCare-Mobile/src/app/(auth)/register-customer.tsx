import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { customerRegisterSchema, CustomerRegisterValues } from '../../schemas/authSchemas';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { HomeCareLogo } from '../../components/HomeCareLogo';
import { ResponsiveContainer } from '../../components/MotionPrimitives';

export default function RegisterCustomerScreen() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<CustomerRegisterValues>({
    resolver: zodResolver(customerRegisterSchema),
  });

  const onSubmit = async (values: CustomerRegisterValues) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register/customer', {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        mobileNumber: values.mobileNumber,
        password: values.password,
      });
      const { accessToken, refreshToken, user } = res.data.data;
      await setSession(accessToken, refreshToken, user);
      router.replace('/(customer)/home');
    } catch (err: any) {
      Alert.alert('Registration Failed', err.response?.data?.message || 'Unable to register');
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
          <ResponsiveContainer maxWidth={500}>
            <HomeCareLogo size={38} />
          <Text style={styles.title}>Create Customer Account</Text>
          <Text style={styles.subtitle}>Book verified home services in minutes</Text>

          {(['firstName', 'lastName', 'email', 'mobileNumber', 'password', 'confirmPassword'] as const).map((fieldName) => (
            <View key={fieldName} style={styles.field}>
              <Text style={styles.label}>{fieldName.replace(/([A-Z])/g, ' $1')}</Text>
              <Controller
                control={control}
                name={fieldName}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={styles.input}
                    placeholderTextColor="#64748B"
                    secureTextEntry={fieldName.toLowerCase().includes('password')}
                    autoCapitalize={fieldName === 'email' ? 'none' : 'words'}
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors[fieldName] && <Text style={styles.err}>{errors[fieldName]?.message}</Text>}
            </View>
          ))}

          <TouchableOpacity activeOpacity={0.85} onPress={() => handleSubmit(onSubmit)()} disabled={loading} style={{ marginTop: 14 }}>
            <LinearGradient colors={['#10B981', '#0EA5E9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
              <Text style={styles.btnText}>{loading ? 'Creating Account...' : 'Create Account →'}</Text>
            </LinearGradient>
          </TouchableOpacity>
          </ResponsiveContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F6FA' },
  scroll: { padding: 24, paddingBottom: 140 },
  title: { fontSize: 26, fontWeight: '800', color: '#0F172A', marginTop: 18 },
  subtitle: { fontSize: 14, color: '#64748B', marginTop: 4, marginBottom: 20 },
  field: { marginBottom: 12 },
  label: { fontSize: 11, fontWeight: '700', color: '#059669', textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.7 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: '#0F172A',
  },
  err: { color: '#F43F5E', fontSize: 12, marginTop: 4 },
  btn: { paddingVertical: 16, borderRadius: 999, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
