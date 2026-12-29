import {
  Fraunces_300Light,
  Fraunces_300Light_Italic,
  Fraunces_400Regular,
  Fraunces_400Regular_Italic,
  Fraunces_600SemiBold,
  Fraunces_600SemiBold_Italic,
} from '@expo-google-fonts/fraunces';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useBackgroundStore } from '@/store/backgroundStore';
import { useDisplayStore } from '@/store/displayStore';
import { useLibraryStore } from '@/store/libraryStore';
import { useLyricsStore } from '@/store/lyricsStore';
import { initPlayback, usePlaybackStore } from '@/store/playbackStore';
import { color } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_300Light,
    Fraunces_300Light_Italic,
    Fraunces_400Regular,
    Fraunces_400Regular_Italic,
    Fraunces_600SemiBold,
    Fraunces_600SemiBold_Italic,
    Manrope_500Medium,
    Manrope_700Bold,
  });
  const loaded = useBackgroundStore((s) => s.loaded);
  const load = useBackgroundStore((s) => s.load);

  useEffect(() => {
    load();
    useDisplayStore.getState().load();
    useLibraryStore.getState().load();
    useLyricsStore.getState().loadLibrary();
    initPlayback();
    // Lyrics follow whatever track is playing, from any source.
    return usePlaybackStore.subscribe((s, prev) => {
      if (s.current.snapshot.track?.id !== prev.current.snapshot.track?.id) {
        useLyricsStore.getState().syncTo(s.current.snapshot.track);
      }
    });
  }, [load]);

  const ready = (fontsLoaded || fontError !== null) && loaded;
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: color.bg },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="music" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="customize" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen
            name="display"
            options={{
              statusBarHidden: true,
              navigationBarHidden: true,
              autoHideHomeIndicator: true,
              contentStyle: { backgroundColor: '#000' },
            }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
