import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, View, ViewStyle, StyleProp, useWindowDimensions } from 'react-native';

const USE_NATIVE = Platform.OS !== 'web';

export function ResponsiveContainer({
  children,
  maxWidth = 920,
  style,
}: {
  children: React.ReactNode;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth: isDesktop ? maxWidth : '100%',
          alignSelf: 'center',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ScalePressable({
  children,
  onPress,
  style,
  containerStyle,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const onIn = () => {
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: USE_NATIVE, speed: 40, bounciness: 6 }).start();
  };
  const onOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: USE_NATIVE, speed: 30, bounciness: 10 }).start();
  };

  return (
    <Pressable style={containerStyle} onPress={onPress} onPressIn={onIn} onPressOut={onOut}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function RadarPulse({ color = '#10B981', size = 12 }: { color?: string; size?: number }) {
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(ring, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [ring]);

  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0] });

  return (
    <View style={{ width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          transform: [{ scale: ringScale }],
          opacity: ringOpacity,
        }}
      />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  );
}

export function ScannerBeam({ height = 140, color = '#34D399' }: { height?: number; color?: string }) {
  const ty = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ty, { toValue: height, duration: 1900, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
        Animated.timing(ty, { toValue: 0, duration: 1900, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [ty, height]);

  return (
    <Animated.View
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        left: 16,
        right: 16,
        top: 12,
        height: 2,
        backgroundColor: color,
        opacity: 0.75,
        transform: [{ translateY: ty }],
      }}
    />
  );
}

export function OrbitalRing({ size = 210, children }: { size?: number; children: React.ReactNode }) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 9500,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: 'rgba(52, 211, 153, 0.35)',
          borderStyle: 'dashed',
          transform: [{ rotate }],
        }}
      />
      {children}
    </View>
  );
}

export function ShimmerSweep() {
  const tx = useRef(new Animated.Value(-160)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(tx, {
          toValue: 480,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.delay(1400),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [tx]);

  return (
    <Animated.View
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        top: -20,
        bottom: -20,
        width: 75,
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
        transform: [{ translateX: tx }, { rotate: '22deg' }],
      }}
    />
  );
}

export function FuturisticBackdrop() {
  const drift1 = useRef(new Animated.Value(0)).current;
  const drift2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const l1 = Animated.loop(
      Animated.sequence([
        Animated.timing(drift1, { toValue: 1, duration: 6000, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
        Animated.timing(drift1, { toValue: 0, duration: 6000, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
      ])
    );
    const l2 = Animated.loop(
      Animated.sequence([
        Animated.timing(drift2, { toValue: 1, duration: 7500, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
        Animated.timing(drift2, { toValue: 0, duration: 7500, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
      ])
    );
    l1.start();
    l2.start();
    return () => {
      l1.stop();
      l2.stop();
    };
  }, [drift1, drift2]);

  const tx1 = drift1.interpolate({ inputRange: [0, 1], outputRange: [-30, 35] });
  const ty1 = drift1.interpolate({ inputRange: [0, 1], outputRange: [-20, 30] });
  const tx2 = drift2.interpolate({ inputRange: [0, 1], outputRange: [30, -35] });
  const ty2 = drift2.interpolate({ inputRange: [0, 1], outputRange: [25, -25] });

  return (
    <View style={{ pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      <Animated.View
        style={{
          position: 'absolute',
          top: -60,
          right: -50,
          width: 240,
          height: 240,
          borderRadius: 120,
          backgroundColor: 'rgba(16, 185, 129, 0.12)',
          transform: [{ translateX: tx1 }, { translateY: ty1 }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          bottom: 40,
          left: -70,
          width: 260,
          height: 260,
          borderRadius: 130,
          backgroundColor: 'rgba(14, 165, 233, 0.10)',
          transform: [{ translateX: tx2 }, { translateY: ty2 }],
        }}
      />
    </View>
  );
}

export function FloatingWatermark({ children, spin = false }: { children: React.ReactNode; spin?: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      spin
        ? Animated.timing(anim, { toValue: 1, duration: 12000, easing: Easing.linear, useNativeDriver: USE_NATIVE })
        : Animated.sequence([
            Animated.timing(anim, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
            Animated.timing(anim, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE }),
          ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, spin]);

  const transform = spin
    ? [{ rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }]
    : [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] }) }];

  return (
    <Animated.View style={{ pointerEvents: 'none', position: 'absolute', right: -10, bottom: -10, opacity: 0.18, transform }}>
      {children}
    </Animated.View>
  );
}

export function SkeletonCard({ bg = '#1E293B' }: { bg?: string }) {
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 700, useNativeDriver: USE_NATIVE }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: USE_NATIVE }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View style={{ height: 92, borderRadius: 20, backgroundColor: bg, opacity, marginBottom: 12 }} />
  );
}
