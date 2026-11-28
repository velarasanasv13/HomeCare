import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Platform, useWindowDimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Rect, Path, Circle, Polygon, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { useAuthStore } from '../store/authStore';
import { HomeCareLogo } from '../components/HomeCareLogo';
import { OrbitalRing, RadarPulse, ScalePressable, ShimmerSweep } from '../components/MotionPrimitives';

const USE_NATIVE = Platform.OS !== 'web';

const PILLARS = [
  { icon: 'shield-check', label: 'Trusted\nProfessionals' },
  { icon: 'lightning-bolt', label: 'Fast & Reliable\nService' },
  { icon: 'handshake', label: 'Transparent\nPricing' },
] as const;

export default function WelcomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 820;
  const { user, accessToken, hydrated } = useAuthStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: USE_NATIVE }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -8, duration: 2000, useNativeDriver: USE_NATIVE }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2000, useNativeDriver: USE_NATIVE }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [fadeAnim, floatAnim]);

  useEffect(() => {
    if (!hydrated) return;
    if (accessToken && user) {
      if (user.role === 'PROVIDER') {
        router.replace('/(provider)/dashboard');
      } else {
        router.replace('/(customer)/home');
      }
    }
  }, [hydrated, accessToken, user, router]);

  const illustration = (
    <Animated.View style={[styles.illustrationBox, { transform: [{ translateY: floatAnim }] }]}>
      <OrbitalRing size={isDesktop ? 260 : 210}>
        <View style={[styles.coreCircle, isDesktop && { width: 200, height: 200, borderRadius: 100 }]}>
          <Svg width={isDesktop ? 150 : 125} height={isDesktop ? 140 : 118} viewBox="0 0 180 170" fill="none">
            <Defs>
              <SvgGrad id="roofGrad" x1="20" y1="20" x2="160" y2="90" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#0B3558" />
                <Stop offset="1" stopColor="#0EA5A4" />
              </SvgGrad>
            </Defs>
            <Polygon points="90,18 22,74 158,74" fill="url(#roofGrad)" />
            <Rect x="38" y="74" width="104" height="72" rx="12" fill="#FFFFFF" stroke="#0B3558" strokeWidth="3" />
            <Rect x="76" y="102" width="28" height="44" rx="5" fill="#0EA5A4" />
            <Rect x="50" y="90" width="18" height="18" rx="4" fill="#E6F7F7" stroke="#0B3558" strokeWidth="1.5" />
            <Rect x="112" y="90" width="18" height="18" rx="4" fill="#E6F7F7" stroke="#0B3558" strokeWidth="1.5" />
            <Circle cx="145" cy="134" r="18" fill="#F59E0B" />
            <Path d="M137 134L143 140L154 128" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      </OrbitalRing>
    </Animated.View>
  );

  return (
    <LinearGradient colors={['#F4F8FB', '#FFFFFF', '#E0F2FE']} style={styles.gradient}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
            <Animated.View style={[styles.leftCol, isDesktop && { flex: 1 }, { opacity: fadeAnim }]}>
              <View style={styles.topHeader}>
                <HomeCareLogo size={40} darkText />
                <View style={styles.livePill}>
                  <RadarPulse color="#0EA5A4" size={7} />
                  <Text style={styles.liveText}>24/7 LIVE</Text>
                </View>
              </View>

              <Text style={[styles.headline, isDesktop && { fontSize: 42, lineHeight: 48 }]}>
                Your Trusted{'\n'}Home <Text style={styles.teal}>Service</Text> Partner
              </Text>
              <Text style={styles.subhead}>
                Book verified pros for Plumbing, Electrical, Carpentry, Cleaning, AC Services, Painting & more.
              </Text>

              {!isDesktop && illustration}

              <View style={styles.pillarsRow}>
                {PILLARS.map((p) => (
                  <View key={p.label} style={styles.pillarCard}>
                    <View style={styles.pillarIcon}>
                      <MaterialCommunityIcons name={p.icon as any} size={20} color="#0EA5A4" />
                    </View>
                    <Text style={styles.pillarLabel}>{p.label}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.actions}>
                <ScalePressable onPress={() => router.push('/(auth)/login')}>
                  <LinearGradient
                    colors={['#0B3558', '#0EA5A4']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.primaryBtn}
                  >
                    <ShimmerSweep />
                    <Text style={styles.primaryBtnText}>Get Started →</Text>
                  </LinearGradient>
                </ScalePressable>
                <TouchableOpacity style={styles.secondaryLink} onPress={() => router.push('/(auth)/register-provider')}>
                  <Text style={styles.secondaryText}>
                    Service Technician? <Text style={styles.secondaryBold}>Join Network</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>

            {isDesktop && <View style={styles.rightCol}>{illustration}</View>}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  shell: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  shellDesktop: { maxWidth: 1020, flexDirection: 'row', alignItems: 'center', gap: 40 },
  leftCol: { gap: 18 },
  rightCol: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E6F7F7',
    borderWidth: 1,
    borderColor: '#99E2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveText: { fontSize: 10, fontWeight: '800', color: '#0B3558', letterSpacing: 0.6 },
  headline: { fontSize: 32, fontWeight: '800', color: '#0B3558', lineHeight: 38, letterSpacing: -0.6 },
  teal: { color: '#0EA5A4' },
  subhead: { fontSize: 14, color: '#475569', lineHeight: 21 },
  illustrationBox: { alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  coreCircle: {
    width: 162,
    height: 162,
    borderRadius: 81,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0B3558',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  pillarsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pillarCard: { flex: 1, alignItems: 'center', gap: 6 },
  pillarIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#E6F7F7', alignItems: 'center', justifyContent: 'center' },
  pillarLabel: { fontSize: 11, fontWeight: '700', color: '#0B3558', textAlign: 'center', lineHeight: 14 },
  actions: { gap: 10, marginTop: 4 },
  primaryBtn: { paddingVertical: 17, borderRadius: 999, alignItems: 'center', overflow: 'hidden' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  secondaryLink: { alignItems: 'center', paddingVertical: 4 },
  secondaryText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  secondaryBold: { color: '#0B3558', fontWeight: '800' },
});
