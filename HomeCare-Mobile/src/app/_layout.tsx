import React, { useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PaperProvider, MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../store/authStore';
import { lightPalette, darkPalette } from '../theme/colors';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#F4F8FB' }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0B3558', marginBottom: 8 }}>HomeCare</Text>
          <Text style={{ fontSize: 13, color: '#DC2626', textAlign: 'center' }}>{this.state.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isDarkMode = useAuthStore((s) => s.isDarkMode);

  useEffect(() => {
    hydrate();
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const styleId = 'hc-no-focus-ring';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = 'input, textarea, select { outline: none !important; box-shadow: none !important; } input:focus, textarea:focus, select:focus { outline: none !important; box-shadow: none !important; }';
        document.head.appendChild(style);
      }
    }
  }, [hydrate]);

  const theme = isDarkMode
    ? { ...MD3DarkTheme, colors: { ...MD3DarkTheme.colors, primary: darkPalette.orange, background: darkPalette.background } }
    : { ...MD3LightTheme, colors: { ...MD3LightTheme.colors, primary: lightPalette.navy, secondary: lightPalette.teal, background: lightPalette.background } };

  return (
    <RootErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <PaperProvider theme={theme}>
            <StatusBar style={isDarkMode ? 'light' : 'dark'} />
            <Stack screenOptions={{ headerShown: false }} />
          </PaperProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </RootErrorBoundary>
  );
}
