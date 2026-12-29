import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { color, font, space, type } from '@/theme/tokens';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}

const THUMB = 26;

function snap(v: number, min: number, max: number, step: number): number {
  'worklet';
  const s = Math.round((v - min) / step) * step + min;
  return Math.min(max, Math.max(min, Number(s.toFixed(4))));
}

/**
 * Slider driven on the UI thread: the thumb tracks the finger 1:1 and the
 * value reaches React only when it crosses a step.
 */
export function Slider({ label, value, min, max, step, onChange, format }: Props) {
  const [width, setWidth] = useState(0);
  const track = useSharedValue(0);
  const frac = useSharedValue((value - min) / (max - min));
  const active = useSharedValue(false);

  useEffect(() => {
    if (!active.get()) frac.set((value - min) / (max - min));
  }, [value, min, max, frac, active]);

  useAnimatedReaction(
    () => snap(min + frac.get() * (max - min), min, max, step),
    (v, prev) => {
      if (active.get() && prev !== null && v !== prev) scheduleOnRN(onChange, v);
    },
  );

  const setFromX = (x: number) => {
    'worklet';
    const w = track.get();
    if (w <= 0) return;
    frac.set(Math.min(1, Math.max(0, (x - THUMB / 2) / (w - THUMB))));
  };

  const commit = () => {
    'worklet';
    const v = snap(min + frac.get() * (max - min), min, max, step);
    frac.set(withTiming((v - min) / (max - min), { duration: 120 }));
    scheduleOnRN(onChange, v);
  };

  // Change only on a deliberate sideways drag or a tap: a finger that lands
  // on the slider while scrolling the page must not move it.
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-10, 10])
    .onStart((e) => {
      active.set(true);
      setFromX(e.x);
    })
    .onChange((e) => setFromX(e.x))
    .onFinalize(() => {
      if (!active.get()) return;
      active.set(false);
      commit();
    });
  const tap = Gesture.Tap()
    .maxDistance(8)
    .onEnd((e, success) => {
      if (!success) return;
      setFromX(e.x);
      commit();
    });
  const gesture = Gesture.Race(pan, tap);

  const thumb = useAnimatedStyle(() => ({
    transform: [
      { translateX: frac.get() * Math.max(0, track.get() - THUMB) },
      { scale: active.get() ? 1.12 : 1 },
    ],
  }));
  const fill = useAnimatedStyle(() => ({
    width: THUMB / 2 + frac.get() * Math.max(0, track.get() - THUMB),
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    track.set(e.nativeEvent.layout.width);
    setWidth(e.nativeEvent.layout.width);
  };

  const shown = format ? format(value) : String(value);
  const nudge = (dir: 1 | -1) => onChange(snap(value + dir * step, min, max, step));

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{shown}</Text>
      </View>
      <GestureDetector gesture={gesture}>
        <View
          onLayout={onLayout}
          style={styles.hit}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ text: shown }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        >
          <View style={styles.track} />
          {width > 0 ? <Animated.View style={[styles.fill, fill]} /> : null}
          {width > 0 ? <Animated.View style={[styles.thumb, thumb]} /> : null}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.xs },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { ...type.caption, color: color.textSecondary },
  value: {
    fontFamily: font.uiStrong,
    fontSize: 13,
    color: color.text,
    fontVariant: ['tabular-nums'],
  },
  hit: { height: 44, justifyContent: 'center' },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(244,241,236,0.16)',
    marginHorizontal: THUMB / 2,
  },
  fill: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: color.action,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: color.text,
    borderWidth: 3,
    borderColor: color.action,
  },
});
