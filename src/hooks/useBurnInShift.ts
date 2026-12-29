import { useEffect } from 'react';
import {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/** How far (dp) and how often the overlay drifts to spare OLED pixels. */
const RANGE = 6;
const EVERY_MS = 3 * 60_000;
const DRIFT_MS = 2000;

/**
 * OLED burn-in protection: every few minutes, ease the text overlay a few
 * pixels to a new random spot. Off-screen it does nothing between moves.
 */
export function useBurnInShift(enabled: boolean) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const move = (tx: number, ty: number) => {
      const cfg = {
        duration: reduceMotion ? 0 : DRIFT_MS,
        easing: Easing.bezier(0.77, 0, 0.175, 1),
      };
      x.set(withTiming(tx, cfg));
      y.set(withTiming(ty, cfg));
    };
    if (!enabled) {
      move(0, 0);
      return;
    }
    const id = setInterval(() => {
      move(
        Math.round((Math.random() * 2 - 1) * RANGE),
        Math.round((Math.random() * 2 - 1) * RANGE),
      );
    }, EVERY_MS);
    return () => clearInterval(id);
  }, [enabled, reduceMotion, x, y]);

  return useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));
}
