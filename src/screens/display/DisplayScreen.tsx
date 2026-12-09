import { Image } from 'expo-image';
import { useKeepAwake } from 'expo-keep-awake';
import { NavigationBar } from 'expo-navigation-bar';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { selectActiveImage, useBackgroundStore } from '@/store/backgroundStore';
import { color, font, motion, radius, space, type } from '@/theme/tokens';

/**
 * Phase 1 display: the chosen photo edge to edge, screen kept awake, system
 * bars hidden, controls revealed by a tap and hidden again after a pause.
 * Lyrics are layered on in Phase 2.
 */
export function DisplayScreen() {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const image = useBackgroundStore(selectActiveImage);
  const [controls, setControls] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleHide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setControls(false), motion.controlsAutoHideMs);
  }, []);

  useEffect(() => {
    scheduleHide();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [scheduleHide]);

  const toggle = () => {
    setControls((v) => {
      if (!v) scheduleHide();
      return !v;
    });
  };

  const fadeIn = reduceMotion ? undefined : FadeIn.duration(motion.controlsFadeMs);
  const fadeOut = reduceMotion
    ? undefined
    : FadeOut.duration(Math.round(motion.controlsFadeMs * 0.8));

  return (
    <Pressable
      style={styles.root}
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={controls ? 'Hide controls' : 'Show controls'}
    >
      {/* Android: keep the navigation bar hidden while this screen is mounted. */}
      <NavigationBar hidden />
      {image ? (
        <Image
          source={{ uri: image.fileUri }}
          placeholder={{ uri: image.blurUri }}
          recyclingKey={image.id}
          contentFit="cover"
          transition={motion.imageCrossfadeMs}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No photo selected.</Text>
        </View>
      )}

      {controls ? (
        <Animated.View
          entering={fadeIn}
          exiting={fadeOut}
          style={StyleSheet.absoluteFill}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.top,
              { paddingTop: insets.top + space.md, paddingLeft: insets.left + space.lg },
            ]}
            pointerEvents="box-none"
          >
            <PressableScale
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Close display"
              style={styles.pill}
            >
              <Text style={styles.pillText}>Done</Text>
            </PressableScale>
          </View>
          <View
            style={[styles.bottom, { paddingBottom: insets.bottom + space.xl }]}
            pointerEvents="none"
          >
            <Text style={styles.hint}>Tap anywhere to hide or show controls</Text>
          </View>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { ...type.body, color: color.textSecondary },
  top: { flexDirection: 'row' },
  pill: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: color.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontFamily: font.uiStrong, fontSize: 15, color: color.text },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  hint: {
    ...type.caption,
    color: color.text,
    backgroundColor: color.scrim,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
