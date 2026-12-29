import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { framing } from '@/services/display/framing';
import { blurRadiusFor } from '@/services/display/style';
import { motion } from '@/theme/tokens';
import type { PhotoStyle } from '@/types/display';
import type { BackgroundImage, ImageTransform } from '@/types/image';

interface Props {
  image: BackgroundImage;
  frameW: number;
  frameH: number;
  photo: PhotoStyle;
  /** Live zoom/pan while the user is framing the photo; otherwise the saved one is used. */
  liveTransform?: SharedValue<ImageTransform>;
}

/**
 * The photo, framed. Zoom and pan are transforms (no layout pass), so
 * pinching in the editor runs on the UI thread.
 */
export function BackgroundLayer({ image, frameW, frameH, photo, liveTransform }: Props) {
  const own = useSharedValue<ImageTransform>(image.transform);
  useEffect(() => {
    own.set(image.transform);
  }, [image.transform, own]);
  const source = liveTransform ?? own;

  const fit = image.fit;
  const iw = image.width;
  const ih = image.height;
  const base = framing(iw, ih, frameW, frameH, fit, 1);

  const animated = useAnimatedStyle(() => {
    const t = source.get();
    const f = framing(iw, ih, frameW, frameH, fit, t.scale);
    return {
      transform: [{ translateX: t.tx * f.maxX }, { translateY: t.ty * f.maxY }, { scale: t.scale }],
    };
  });

  const blur = blurRadiusFor(photo.blur);

  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
      {fit === 'blurred' ? (
        <>
          <Image
            source={{ uri: image.blurUri }}
            recyclingKey={`${image.id}-bg`}
            contentFit="cover"
            blurRadius={16}
            style={StyleSheet.absoluteFill}
          />
          <View style={[StyleSheet.absoluteFill, styles.blurDim]} />
        </>
      ) : null}
      <Animated.View
        style={[
          styles.photo,
          { width: base.width, height: base.height, left: base.left, top: base.top },
          animated,
        ]}
      >
        <Image
          source={{ uri: image.fileUri }}
          placeholder={{ uri: image.blurUri }}
          recyclingKey={image.id}
          contentFit="fill"
          blurRadius={blur > 0 ? blur : undefined}
          transition={motion.imageCrossfadeMs}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      {photo.brightness < 1 ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: `rgba(0,0,0,${(1 - photo.brightness).toFixed(2)})` },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', backgroundColor: '#000' },
  photo: { position: 'absolute' },
  blurDim: { backgroundColor: 'rgba(0,0,0,0.28)' },
});
