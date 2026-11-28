import React, { useEffect, useRef } from 'react';
import { Animated, Image, ImageBackground, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const LOCAL_HERO = require('../../assets/homecare-hero.jpg');
const USE_NATIVE = Platform.OS !== 'web';

export const CATEGORY_BACKGROUNDS: Record<string, string> = {
  plumbing: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=1200&q=80',
  electrical: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1200&q=80',
  carpentry: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=80',
  cleaning: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80',
  'ac-services': 'https://images.unsplash.com/photo-1631545806609-65a52333e79b?auto=format&fit=crop&w=1200&q=80',
  painting: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=1200&q=80',
  'appliance-repair': 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80',
  'pest-control': 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
};

export function DynamicHeroBackground({
  activeSlug,
  intensity = 'hero',
  children,
}: {
  activeSlug?: string | null;
  intensity?: 'hero' | 'soft';
  children: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fade.setValue(0.6);
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: USE_NATIVE }).start();
  }, [activeSlug, fade]);

  const remoteUri = activeSlug ? CATEGORY_BACKGROUNDS[activeSlug] : null;
  const source = remoteUri ? { uri: remoteUri } : LOCAL_HERO;

  if (intensity === 'hero') {
    if (isDesktop) {
      // Desktop: full-vivid image on the right, clean white/sky fade only on the left text zone
      return (
        <View style={styles.root}>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
            <ImageBackground source={source} style={StyleSheet.absoluteFill} resizeMode="cover" />
          </Animated.View>
          <LinearGradient
            colors={['#FFFFFF', 'rgba(255,255,255,0.92)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0)']}
            locations={[0, 0.36, 0.62, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          {children}
        </View>
      );
    }

    // Mobile: vivid full-color hero banner at top, crisp bright canvas below
    return (
      <View style={styles.root}>
        <Animated.View style={[styles.mobileTopHero, { opacity: fade }]}>
          <Image source={source} style={styles.mobileHeroImg} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(244,248,251,0.65)', '#F4F8FB']}
            locations={[0.45, 0.82, 1]}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {children}
      </View>
    );
  }

  // Soft mode for inner screens: clean bright canvas with vivid top header strip
  return (
    <View style={styles.root}>
      <Animated.View style={[styles.softTopStrip, { opacity: fade }]}>
        <Image source={source} style={styles.mobileHeroImg} resizeMode="cover" />
        <LinearGradient
          colors={['rgba(244,248,251,0.35)', 'rgba(244,248,251,0.88)', '#F4F8FB']}
          locations={[0, 0.68, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F8FB' },
  mobileTopHero: { position: 'absolute', top: 0, left: 0, right: 0, height: 270 },
  softTopStrip: { position: 'absolute', top: 0, left: 0, right: 0, height: 190 },
  mobileHeroImg: { width: '100%', height: '100%' },
});
