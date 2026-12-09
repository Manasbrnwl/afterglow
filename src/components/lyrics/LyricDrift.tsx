import { useEffect, useState } from 'react';
import { StyleSheet, View, type TextStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';

import { SAMPLE_LYRICS } from '@/constants/sampleLyrics';
import { color, motion, type } from '@/theme/tokens';

interface Props {
  fontSize?: number;
  align?: TextStyle['textAlign'];
}

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Signature element: original sample lines crossfading slowly, previewing how
 * lyrics will float over a photo. Static under reduced motion.
 */
export function LyricDrift({ fontSize = type.lyric.fontSize, align = 'left' }: Props) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % SAMPLE_LYRICS.length),
      motion.lyricCycleMs,
    );
    return () => clearInterval(id);
  }, [reduceMotion]);

  const lineHeight = Math.round(fontSize * 1.4);
  const textStyle: TextStyle = { ...styles.text, fontSize, lineHeight, textAlign: align };

  return (
    <View
      style={{ minHeight: lineHeight * 2 }}
      accessible
      accessibilityLabel="Sample lyrics preview"
    >
      <Animated.Text
        key={index}
        entering={reduceMotion ? undefined : FadeIn.duration(motion.lyricFadeMs).easing(easeOut)}
        exiting={reduceMotion ? undefined : FadeOut.duration(motion.lyricFadeMs * 0.7)}
        style={[textStyle, StyleSheet.absoluteFill]}
        numberOfLines={2}
      >
        {SAMPLE_LYRICS[index]}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: type.lyric.fontFamily,
    color: color.text,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});
