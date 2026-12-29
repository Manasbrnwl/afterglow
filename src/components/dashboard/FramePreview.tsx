import { Image } from 'expo-image';

import { BackgroundLayer } from '@/components/dashboard/BackgroundLayer';
import { LyricsLayer } from '@/components/lyrics/LyricsLayer';
import { SAMPLE_SYNCED } from '@/constants/sampleLyrics';
import { useDisplayStore } from '@/store/displayStore';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { color, font, radius, space, type } from '@/theme/tokens';
import type { BackgroundImage } from '@/types/image';

const MARK = require('../../../assets/android-icon-foreground.png');

interface Props {
  image: BackgroundImage | null;
  width: number;
  height: number;
  onChoosePhoto: () => void;
}

/**
 * True-aspect miniature of the full-screen display. With a photo it shows
 * exactly what the frame will look like; without one it is the invitation
 * to pick one.
 */
export function FramePreview({ image, width, height, onChoosePhoto }: Props) {
  if (!image) {
    return (
      <PressableScale
        onPress={onChoosePhoto}
        pressedScale={0.985}
        accessibilityRole="button"
        accessibilityLabel="Choose a photo for your frame"
        style={[styles.frame, { width, height }]}
      >
        <LinearGradient
          colors={['#2A1820', '#140F18', color.bg]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.emptyBody}>
          <Image source={MARK} style={styles.mark} contentFit="contain" />
          <Text style={styles.emptyTitle}>Your photo goes here</Text>
          <Text style={styles.emptyText}>
            It fills the whole screen, with the lyrics floating over it.
          </Text>
        </View>
      </PressableScale>
    );
  }

  return <FilledPreview image={image} width={width} height={height} />;
}

/** Shows the photo and lyrics exactly as the display will, in miniature. */
function FilledPreview({
  image,
  width,
  height,
}: {
  image: BackgroundImage;
  width: number;
  height: number;
}) {
  const style = useDisplayStore((s) => s.style);
  return (
    <View
      style={[styles.frame, { width, height }]}
      accessible
      accessibilityLabel="Preview of your music frame"
    >
      <BackgroundLayer image={image} frameW={width} frameH={height} photo={style.photo} />
      <LinearGradient
        colors={['transparent', 'rgba(5,4,8,0.5)']}
        locations={[0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <LyricsLayer
        lyrics={SAMPLE_SYNCED}
        index={1}
        style={style.lyrics}
        frameW={width}
        frameH={height}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.borderSubtle,
  },
  emptyBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.sm,
  },
  mark: { width: 150, height: 150, marginBottom: -space.lg },
  emptyTitle: { ...type.title, color: color.text, textAlign: 'center' },
  emptyText: {
    fontFamily: font.ui,
    fontSize: 14,
    lineHeight: 20,
    color: color.textSecondary,
    textAlign: 'center',
    maxWidth: 240,
  },
});
