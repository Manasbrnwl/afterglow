import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/common/PrimaryButton';
import { TextButton } from '@/components/common/TextButton';
import { LyricDrift } from '@/components/lyrics/LyricDrift';
import { prefs } from '@/services/storage/prefs';
import { useBackgroundStore } from '@/store/backgroundStore';
import { color, font, space, type } from '@/theme/tokens';

const MARK = require('../../../assets/android-icon-foreground.png');

export function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const importing = useBackgroundStore((s) => s.importing);
  const importFromGallery = useBackgroundStore((s) => s.importFromGallery);
  const [error, setError] = useState<string | null>(null);

  const finish = () => {
    prefs.setOnboardingDone();
    router.replace('/home');
  };

  const choosePhoto = async () => {
    setError(null);
    const res = await importFromGallery();
    if (res.ok) finish();
    else if (res.reason !== 'canceled') setError(res.message);
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#2A1820', '#150F18', color.bg]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.content,
          landscape && styles.contentLandscape,
          {
            paddingTop: insets.top + space.xl,
            paddingBottom: insets.bottom + space.lg,
            paddingLeft: insets.left + space.xl,
            paddingRight: insets.right + space.xl,
          },
        ]}
      >
        <View style={[styles.hero, landscape && styles.half]}>
          <Image
            source={MARK}
            style={styles.mark}
            contentFit="contain"
            accessibilityIgnoresInvertColors
          />
          <View style={styles.drift}>
            <LyricDrift fontSize={21} align="center" />
          </View>
        </View>

        <View style={[styles.bottom, landscape && styles.half]}>
          <Text style={styles.headline} accessibilityRole="header">
            Turn your phone into your personal music frame.
          </Text>
          <Text style={styles.body}>
            Pick a photo you love. While your music plays, the words float over it, full screen.
          </Text>
          <Text style={styles.reassure}>Your photos stay on this phone. No account needed.</Text>

          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <PrimaryButton label="Choose a photo" onPress={choosePhoto} loading={importing} />
            <TextButton label="Not now" onPress={finish} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  content: { flex: 1, justifyContent: 'space-between' },
  contentLandscape: { flexDirection: 'row', alignItems: 'center', gap: space.xxl },
  half: { flex: 1 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  mark: { width: 220, height: 220, marginBottom: -space.xxl },
  drift: { alignSelf: 'stretch', paddingHorizontal: space.lg },
  bottom: { gap: space.md },
  headline: { ...type.display, color: color.text },
  body: { ...type.body, color: color.textSecondary },
  reassure: { fontFamily: font.ui, fontSize: 14, lineHeight: 20, color: color.textSecondary },
  error: { ...type.caption, color: color.danger },
  actions: { marginTop: space.md, gap: space.xs },
});
