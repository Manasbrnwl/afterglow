import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Ionicons from '@expo/vector-icons/Ionicons';

import { PressableScale } from '@/components/common/PressableScale';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { FramePreview } from '@/components/dashboard/FramePreview';
import { RecentStrip } from '@/components/dashboard/RecentStrip';
import { selectActiveImage, useBackgroundStore } from '@/store/backgroundStore';
import { usePlaybackStore } from '@/store/playbackStore';
import { color, font, space, type } from '@/theme/tokens';

/** Fit a frame with the screen's own aspect ratio into the available box. */
function fitFrame(box: { w: number; h: number }, aspect: number) {
  if (box.w <= 0 || box.h <= 0) return { width: 0, height: 0 };
  let height = box.h;
  let width = height * aspect;
  if (width > box.w) {
    width = box.w;
    height = width / aspect;
  }
  return { width: Math.floor(width), height: Math.floor(height) };
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const landscape = winW > winH;
  const aspect = winW / winH;

  const images = useBackgroundStore((s) => s.images);
  const activeId = useBackgroundStore((s) => s.activeId);
  const active = useBackgroundStore(selectActiveImage);
  const importing = useBackgroundStore((s) => s.importing);
  const importFromGallery = useBackgroundStore((s) => s.importFromGallery);
  const setActive = useBackgroundStore((s) => s.setActive);
  const remove = useBackgroundStore((s) => s.remove);

  const sourceId = usePlaybackStore((s) => s.sourceId);
  const track = usePlaybackStore((s) => s.current.snapshot.track);
  const playing = usePlaybackStore((s) => s.current.snapshot.state === 'playing');
  const sourceLabel = usePlaybackStore((s) => s.current.sourceLabel);
  const musicStatus = track
    ? [track.title, track.artist, sourceLabel].filter(Boolean).join(' · ')
    : sourceId === 'none'
      ? 'Choose where your music comes from'
      : sourceId === 'system'
        ? 'Following your music app. Nothing playing yet.'
        : 'Your songs on this phone. Nothing playing yet.';

  const [box, setBox] = useState({ w: 0, h: 0 });
  const [error, setError] = useState<string | null>(null);
  const onPreviewLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
  }, []);
  const frame = fitFrame(box, aspect);

  const addPhoto = async () => {
    setError(null);
    const res = await importFromGallery();
    if (!res.ok && res.reason !== 'canceled') setError(res.message);
  };

  const panel = (
    <View style={styles.panel}>
      {images.length > 0 ? (
        <RecentStrip
          images={images}
          activeId={activeId}
          onSelect={setActive}
          onRemove={remove}
          onAdd={addPhoto}
        />
      ) : null}

      <PressableScale
        onPress={() => router.push('/music')}
        pressedScale={0.985}
        style={styles.sourceRow}
        accessibilityRole="button"
        accessibilityLabel={`Music and lyrics. ${musicStatus}`}
      >
        <View style={[styles.sourceDot, playing && styles.sourceDotOn]} />
        <View style={styles.sourceText}>
          <Text style={styles.sourceTitle}>Music & lyrics</Text>
          <Text style={styles.sourceSub} numberOfLines={1}>
            {musicStatus}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={color.textSecondary} />
      </PressableScale>

      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      {active ? (
        <PrimaryButton label="Start display" onPress={() => router.push('/display')} />
      ) : (
        <PrimaryButton label="Choose a photo" onPress={addPhoto} loading={importing} />
      )}
    </View>
  );

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top + space.md,
          paddingBottom: insets.bottom + space.lg,
          paddingLeft: insets.left + space.xl,
          paddingRight: insets.right + space.xl,
        },
      ]}
    >
      <View style={[styles.body, landscape && styles.bodyLandscape]}>
        <View style={styles.previewCol}>
          {!landscape ? <Text style={styles.wordmark}>AFTERGLOW</Text> : null}
          <View style={styles.previewBox} onLayout={onPreviewLayout}>
            {frame.width > 0 ? (
              <FramePreview
                image={active}
                width={frame.width}
                height={frame.height}
                onChoosePhoto={addPhoto}
              />
            ) : null}
          </View>
        </View>

        {landscape ? (
          <ScrollView style={styles.sideCol} contentContainerStyle={styles.sideContent}>
            <Text style={styles.wordmark}>AFTERGLOW</Text>
            {panel}
          </ScrollView>
        ) : (
          panel
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  body: { flex: 1, gap: space.xl },
  bodyLandscape: { flexDirection: 'row' },
  previewCol: { flex: 1, gap: space.lg },
  previewBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sideCol: { width: 340, flexGrow: 0 },
  sideContent: { gap: space.xl, flexGrow: 1, justifyContent: 'center' },
  wordmark: { fontFamily: font.display, fontSize: 17, letterSpacing: 5, color: color.text },
  panel: { gap: space.xl },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.borderSubtle,
  },
  sourceDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: color.borderControl,
  },
  sourceDotOn: { backgroundColor: color.action, borderColor: color.action },
  sourceText: { flex: 1, gap: 2 },
  sourceTitle: { ...type.label, color: color.text },
  sourceSub: { ...type.caption, color: color.textSecondary },
  error: { ...type.caption, color: color.danger },
});
