import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed; 1 disables the effect. */
  pressedScale?: number;
};

/**
 * Plain Pressable (owns layout, styling and touch handling) inside an
 * Animated.View that only applies the press-down scale on the UI thread.
 */
export function PressableScale({
  style,
  pressedScale = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const to = (v: number) => {
    if (reduceMotion) return;
    scale.set(withTiming(v, { duration: motion.pressMs, easing: easeOut }));
  };

  return (
    <Animated.View style={animated}>
      <Pressable
        {...rest}
        style={style}
        onPressIn={(e) => {
          to(pressedScale);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          to(1);
          onPressOut?.(e);
        }}
      />
    </Animated.View>
  );
}
