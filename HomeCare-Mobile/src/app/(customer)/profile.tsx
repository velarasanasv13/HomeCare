import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { lightPalette, darkPalette } from '../../theme/colors';

const MENU_ITEMS = [
  { label: 'Saved Addresses', icon: 'map-marker-outline', route: '/profile/addresses' },
  { label: 'Payment History & Invoices', icon: 'receipt', route: '/profile/payments' },
  { label: 'Maintenance Reminders', icon: 'calendar-clock', route: '/profile/reminders' },
  { label: 'Notifications', icon: 'bell-outline', route: '/profile/notifications' },
  { label: 'Edit Profile & Security', icon: 'account-cog-outline', route: '/profile/edit' },
] as const;

export default function CustomerProfileScreen() {
  const router = useRouter();
  const { user, isDarkMode, toggleTheme, clearSession } = useAuthStore();
  const c = isDarkMode ? darkPalette : lightPalette;

  const logout = async () => {
    await clearSession();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.profileCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.avatar, { backgroundColor: c.peach }]}>
            <Text style={[styles.avatarText, { color: c.orange }]}>
              {user?.firstName?.charAt(0) || 'H'}
            </Text>
          </View>
          <View>
            <Text style={[styles.name, { color: c.text }]}>{user?.firstName} {user?.lastName}</Text>
            <Text style={{ color: c.textSecondary, fontSize: 13 }}>{user?.email}</Text>
            <Text style={{ color: c.teal, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{user?.role}</Text>
          </View>
        </View>

        <View style={[styles.menuCard, { backgroundColor: c.card, borderColor: c.border }]}>
          {MENU_ITEMS.map((item, idx) => (
            <TouchableOpacity
              key={item.route}
              onPress={() => router.push(item.route as any)}
              style={[
                styles.menuRow,
                idx < MENU_ITEMS.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.border },
              ]}
            >
              <View style={styles.menuLeft}>
                <MaterialCommunityIcons name={item.icon as any} size={20} color={c.orange} />
                <Text style={[styles.menuLabel, { color: c.text }]}>{item.label}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={c.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.menuCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.menuRow}>
            <View style={styles.menuLeft}>
              <MaterialCommunityIcons name="theme-light-dark" size={20} color={c.teal} />
              <Text style={[styles.menuLabel, { color: c.text }]}>Dark Mode</Text>
            </View>
            <Switch value={isDarkMode} onValueChange={toggleTheme} />
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, gap: 14 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 20, borderWidth: 1 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '800' },
  name: { fontSize: 18, fontWeight: '800' },
  menuCard: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuLabel: { fontSize: 15, fontWeight: '600' },
  logoutBtn: { backgroundColor: '#FEE2E2', paddingVertical: 15, borderRadius: 999, alignItems: 'center', marginTop: 8 },
  logoutText: { color: '#DC2626', fontWeight: '700', fontSize: 15 },
});
