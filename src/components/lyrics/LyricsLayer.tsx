import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { placeBlock } from '@/services/display/placement';
import { baseLyricSize, LIMITS } from '@/services/display/style';
import { color } from '@/theme/tokens';
import type { LyricStyle } from '@/types/display';
import type { Lyrics } from '@/types/lyrics';

import { LyricsOverlay } from './LyricsOverlay';

interface Props {
  lyrics: Lyrics;
  index: number;
  style: LyricStyle;
  frameW: number;
  frameH: number;
  /** Editor: lets the user drag the block; reports the new position on release. */
  onMove?: (x: number, y: number) => void;
  /** Extra vertical offset in px (e.g. to clear the controls panel). */
  lift?: SharedValue<number>;
  /** Allow touches inside (manual scrolling). */
  interactive?: boolean;
  /** Space reserved at the top (e.g. clock), in px; the lyrics stay below it. */
  topInset?: number;
}

/**
 * Places the lyrics where the user put them. Position lives in shared values
 * and is applied as a transform, so dragging runs on the UI thread and never
 * jumps when the new position is saved.
 */
export function LyricsLayer({
  lyrics,
  index,
  style,
  frameW,
  frameH,
  onMove,
  lift,
  interactive,
  topInset = 0,
}: Props) {
  const pad = Math.round(Math.min(frameW, frameH) * 0.05);
  const blockW = Math.min(style.width * frameW, frameW - pad * 2);
  const fontSize = Math.round(baseLyricSize(frameW, frameH) * style.scale);
  const backdropPad = style.backdrop > 0 ? Math.round(fontSize * 0.7) : 0;

  const fx = useSharedValue(style.x);
  const fy = useSharedValue(style.y);
  const dragging = useSharedValue(false);
  /** Measured block height, so a tall block never rises past the top edge. */
  const blockH = useSharedValue(0);
  useEffect(() => {
    fx.set(style.x);
    fy.set(style.y);
  }, [style.x, style.y, fx, fy]);

  const zero = useSharedValue(0);
  const liftValue = lift ?? zero;

  const rotation = style.rotation;
  const positioned = useAnimatedStyle(() => {
    const { translateX, translateY, scale } = placeBlock(
      fx.get(),
      fy.get(),
      blockW,
      blockH.get(),
      rotation,
      frameW,
      frameH,
      pad,
      topInset,
    );
    return {
      transform: [
        { translateX },
        { translateY: translateY + liftValue.get() },
        { rotate: `${rotation}deg` },
        { scale },
      ],
      borderColor: dragging.get()
        ? color.action
        : onMove
          ? 'rgba(255,255,255,0.35)'
          : 'transparent',
    };
  });

  const pan = Gesture.Pan()
    .enabled(!!onMove)
    .onBegin(() => {
      dragging.set(true);
    })
    .onChange((e) => {
      fx.set(Math.min(LIMITS.x[1], Math.max(LIMITS.x[0], fx.get() + e.changeX / frameW)));
      fy.set(Math.min(LIMITS.y[1], Math.max(LIMITS.y[0], fy.get() + e.changeY / frameH)));
    })
    .onFinalize(() => {
      dragging.set(false);
      if (onMove) scheduleOnRN(onMove, fx.get(), fy.get());
    });

  const block = (
    <Animated.View
      pointerEvents={onMove || interactive ? 'auto' : 'none'}
      onLayout={(e) => blockH.set(e.nativeEvent.layout.height)}
      accessibilityHint={onMove ? 'Drag to move the lyrics' : undefined}
      style={[
        styles.block,
        {
          width: blockW,
          padding: backdropPad,
          borderRadius: backdropPad > 0 ? Math.round(fontSize * 0.6) : 10,
          backgroundColor:
            style.backdrop > 0 ? `rgba(8,7,12,${style.backdrop.toFixed(2)})` : 'transparent',
          borderWidth: onMove ? 1 : 0,
          borderStyle: 'dashed',
        },
        positioned,
      ]}
    >
      <LyricsOverlay
        lyrics={lyrics}
        index={index}
        style={style}
        fontSize={fontSize}
        maxHeight={frameH * 0.5}
      />
    </Animated.View>
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {onMove ? <GestureDetector gesture={pan}>{block}</GestureDetector> : block}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { position: 'absolute', left: 0, bottom: 0 },
});
