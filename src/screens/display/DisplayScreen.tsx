import { Image } from 'expo-image';
import { useKeepAwake } from 'expo-keep-awake';
import { LinearGradient } from 'expo-linear-gradient';
import { NavigationBar } from 'expo-navigation-bar';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { LyricsOverlay } from '@/components/lyrics/LyricsOverlay';
import { TransportControls } from '@/components/music/TransportControls';
import { useLyricIndex } from '@/hooks/useLyricIndex';
import { selectActiveImage, useBackgroundStore } from '@/store/backgroundStore';
import { useLyricsStore } from '@/store/lyricsStore';
import { usePlaybackStore } from '@/store/playbackStore';
import { color, font, motion, radius, space, type } from '@/theme/tokens';

function Pill({ label, onPress, hint }: { label: string; onPress: () => void; hint?: string }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={styles.pill}
    >
      <Text style={styles.pillText}>{label}</Text>
    </PressableScale>
  );
}

/**
 * The frame: the chosen photo edge to edge with lyrics floating over it.
 * Screen kept awake, system bars hidden. A tap reveals now-playing info,
 * transport controls and lyric timing; they hide again after a pause.
 */
export function DisplayScreen() {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const reduceMotion = useReducedMotion();
  const image = useBackgroundStore(selectActiveImage);

  const sourceId = usePlaybackStore((s) => s.sourceId);
  const snapshot = usePlaybackStore((s) => s.current.snapshot);
  const sourceLabel = usePlaybackStore((s) => s.current.sourceLabel);
  const lyrics = useLyricsStore((s) => s.lyrics);
  const entry = useLyricsStore((s) => s.entry);
  const nudgeOffset = useLyricsStore((s) => s.nudgeOffset);
  const resetOffset = useLyricsStore((s) => s.resetOffset);
  const importLyrics = useLyricsStore((s) => s.importForCurrent);
  const userOffsetMs = entry?.userOffsetMs ?? 0;
  const index = useLyricIndex(lyrics, snapshot, userOffsetMs);

  const [controls, setControls] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [panelHeight, setPanelHeight] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // While controls are open, lift the lyrics clear of the panel; settle back
  // when they hide. Transform only (no layout pass), 220 ms ease-out.
  const lyricsBottom = insets.bottom + (landscape ? 72 : 168);
  const lift = useSharedValue(0);
  const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.get() }] }));
  useEffect(() => {
    const target = controls ? -Math.max(0, panelHeight + space.md - lyricsBottom) : 0;
    lift.set(
      reduceMotion
        ? target
        : withTiming(target, {
            duration: motion.controlsFadeMs,
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          }),
    );
  }, [controls, panelHeight, lyricsBottom, reduceMotion, lift]);

  /**
   * Hide controls after a pause. Once the user touches the panel (e.g. nudging
   * lyric timing, then watching a line or two), give them longer before it
   * goes, so the next tap adjusts instead of just re-revealing the controls.
   */
  const scheduleHide = useCallback((afterInteraction = false) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        setControls(false);
        setNotice(null);
      },
      afterInteraction ? motion.controlsLingerMs : motion.controlsAutoHideMs,
    );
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

  const addLyrics = async () => {
    const res = await importLyrics();
    if (!res.ok && res.reason !== 'canceled') setNotice(res.message);
    scheduleHide();
  };

  const track = snapshot.track;
  const fontSize = Math.round(Math.min(width, height) / (landscape ? 15 : 13.5));
  const fadeIn = reduceMotion ? undefined : FadeIn.duration(motion.controlsFadeMs);
  const fadeOut = reduceMotion
    ? undefined
    : FadeOut.duration(Math.round(motion.controlsFadeMs * 0.8));
  const offsetLabel = `${userOffsetMs > 0 ? '+' : ''}${(userOffsetMs / 1000).toFixed(1)} s`;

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

      {lyrics ? (
        <>
          {/* Readability scrim behind the lyrics, whatever the photo. */}
          <LinearGradient
            colors={['transparent', 'rgba(5,4,8,0.55)']}
            locations={[0.35, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <Animated.View
            pointerEvents={lyrics.kind === 'plain' ? 'auto' : 'none'}
            style={[
              styles.lyrics,
              {
                left: insets.left + space.xl,
                right: insets.right + space.xl,
                bottom: lyricsBottom,
              },
              liftStyle,
            ]}
          >
            <LyricsOverlay lyrics={lyrics} index={index} fontSize={fontSize} />
          </Animated.View>
        </>
      ) : null}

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
              {
                paddingTop: insets.top + space.md,
                paddingLeft: insets.left + space.lg,
                paddingRight: insets.right + space.lg,
              },
            ]}
            pointerEvents="box-none"
          >
            <Pill label="Done" hint="Closes the display" onPress={() => router.back()} />
            <Pill
              label="Music"
              hint="Choose music and manage lyrics"
              onPress={() => router.push('/music')}
            />
          </View>

          <View
            onTouchStart={() => scheduleHide(true)}
            onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}
            style={[
              styles.panel,
              {
                paddingBottom: insets.bottom + space.lg,
                paddingLeft: insets.left + space.xl,
                paddingRight: insets.right + space.xl,
              },
            ]}
          >
            <LinearGradient
              colors={['transparent', 'rgba(5,4,8,0.78)']}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            {track ? (
              <View
                style={styles.nowPlaying}
                accessible
                accessibilityLabel={`Now playing ${track.title}`}
              >
                <Text style={styles.trackTitle} numberOfLines={1}>
                  {track.title}
                </Text>
                <Text style={styles.trackSub} numberOfLines={1}>
                  {[track.artist, sourceLabel].filter(Boolean).join(' · ')}
                </Text>
              </View>
            ) : (
              <Text style={styles.trackSub}>
                {sourceId === 'none' ? 'No music source chosen yet.' : 'Nothing playing right now.'}
              </Text>
            )}

            <TransportControls />

            <View style={styles.lyricRow}>
              {track && lyrics?.kind === 'synced' ? (
                <View style={styles.offset} accessibilityLabel={`Lyrics timing ${offsetLabel}`}>
                  <Pill label="−0.5 s" hint="Show lyrics later" onPress={() => nudgeOffset(-500)} />
                  <PressableScale
                    onPress={resetOffset}
                    accessibilityRole="button"
                    accessibilityLabel="Reset lyrics timing"
                    style={styles.offsetValue}
                  >
                    <Text style={styles.offsetText}>{offsetLabel}</Text>
                  </PressableScale>
                  <Pill
                    label="+0.5 s"
                    hint="Show lyrics earlier"
                    onPress={() => nudgeOffset(500)}
                  />
                </View>
              ) : null}
              {track && !lyrics ? (
                <Pill label="Add lyrics" hint="Choose an .lrc or .txt file" onPress={addLyrics} />
              ) : null}
              {!track && sourceId === 'none' ? (
                <Pill label="Choose music" onPress={() => router.push('/music')} />
              ) : null}
            </View>
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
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
  lyrics: { position: 'absolute' },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  pill: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: color.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontFamily: font.uiStrong, fontSize: 15, color: color.text },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: space.xxxl,
    gap: space.lg,
  },
  nowPlaying: { gap: 2 },
  trackTitle: { ...type.label, color: color.text },
  trackSub: { ...type.caption, color: color.textSecondary },
  lyricRow: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
  offset: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  offsetValue: { minWidth: 72, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  offsetText: {
    fontFamily: font.uiStrong,
    fontSize: 15,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
  notice: { ...type.caption, color: color.text, textAlign: 'center' },
});
