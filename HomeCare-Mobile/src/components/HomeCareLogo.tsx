import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

export function HomeCareLogo({ size = 44, showText = true, darkText = true }: { size?: number; showText?: boolean; darkText?: boolean }) {
  return (
    <View style={styles.row}>
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Defs>
          <LinearGradient id="hcGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#0B3558" />
            <Stop offset="1" stopColor="#0EA5A4" />
          </LinearGradient>
        </Defs>
        <Rect width="48" height="48" rx="14" fill="url(#hcGrad)" />
        <Path d="M24 11L10 22.5H14V36H21V27.5H27V36H34V22.5H38L24 11Z" fill="#FFFFFF" />
        <Circle cx="35" cy="13" r="5.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
      </Svg>
      {showText && (
        <View style={styles.textWrap}>
          <Text style={[styles.brand, { color: darkText ? '#0B3558' : '#F8FAFC' }]}>
            Home<Text style={styles.accent}>Care</Text>
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  textWrap: { flexDirection: 'row', alignItems: 'center' },
  brand: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  accent: { color: '#0EA5A4' },
});
