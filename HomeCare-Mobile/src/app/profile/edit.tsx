import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, accessToken, refreshToken, setSession, clearSession, isDarkMode } = useAuthStore();
  const c = isDarkMode ? darkPalette : lightPalette;

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const saveProfile = async () => {
    try {
      const res = await api.put('/users/me', { firstName, lastName, mobileNumber });
      if (accessToken && refreshToken) {
        await setSession(accessToken, refreshToken, res.data.data);
      }
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Unable to update profile');
    }
  };

  const changePassword = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Invalid Password', 'New password must be at least 6 characters.');
      return;
    }
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Success', 'Password updated successfully.');
    } catch (err: any) {
      Alert.alert('Failed', err.response?.data?.message || 'Incorrect current password');
    }
  };

  const deleteAccount = () => {
    Alert.alert('Delete Account', 'Are you sure you want to deactivate your HomeCare account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          await api.delete('/users/me');
          await clearSession();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.text }]}>Edit Profile & Security</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.secTitle, { color: c.text }]}>Personal Details</Text>
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="First Name" placeholderTextColor={isDarkMode ? '#E2E8F0' : c.textSecondary} value={firstName} onChangeText={setFirstName} />
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="Last Name" placeholderTextColor={isDarkMode ? '#E2E8F0' : c.textSecondary} value={lastName} onChangeText={setLastName} />
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="Mobile Number" placeholderTextColor={isDarkMode ? '#E2E8F0' : c.textSecondary} value={mobileNumber} onChangeText={setMobileNumber} />
          <TouchableOpacity style={styles.btn} onPress={saveProfile}>
            <Text style={styles.btnText}>Save Changes</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.secTitle, { color: c.text }]}>Change Password</Text>
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="Current Password" placeholderTextColor={isDarkMode ? '#FFFFFF' : c.textSecondary} secureTextEntry value={currentPassword} onChangeText={setCurrentPassword} />
          <TextInput style={[styles.input, { borderColor: c.border, color: c.text }]} placeholder="New Password" placeholderTextColor={isDarkMode ? '#FFFFFF' : c.textSecondary} secureTextEntry value={newPassword} onChangeText={setNewPassword} />
          <TouchableOpacity style={[styles.btn, { backgroundColor: c.orange }]} onPress={changePassword}>
            <Text style={styles.btnText}>Update Password</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.delBtn} onPress={deleteAccount}>
          <Text style={{ color: '#DC2626', fontWeight: '700' }}>Deactivate Account</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12 },
  title: { fontSize: 18, fontWeight: '800' },
  scroll: { padding: 20, gap: 16 },
  card: { padding: 18, borderRadius: 20, borderWidth: 1, gap: 10 },
  secTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  btn: { backgroundColor: '#06B6D4', paddingVertical: 14, borderRadius: 999, alignItems: 'center', marginTop: 6 },
  btnText: { color: '#FFF', fontWeight: '700' },
  delBtn: { backgroundColor: '#FEE2E2', paddingVertical: 14, borderRadius: 999, alignItems: 'center' },
});
