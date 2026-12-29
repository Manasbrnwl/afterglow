import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';

import { color, font } from '@/theme/tokens';
import type { Lyrics } from '@/types/lyrics';

const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Lines move every few seconds on an ambient display: unhurried but < 0.5 s. */
const MOVE_MS = 450;

interface Props {
  lyrics: Lyrics;
  /** Current synced line; -1 before the first line. Ignored for plain lyrics. */
  index: number;
  fontSize: number;
  /** Lines shown after the current one. */
  upcoming?: number;
}

const OPACITY = { previous: 0.32, current: 1, next: 0.55, later: 0.32 } as const;

/**
 * Lyrics floating over the photo. Synced: previous line, current line
 * (highlighted) and the next few, gliding up as the song advances.
 * Plain (unsynced): a manually scrollable column.
 */
export function LyricsOverlay({ lyrics, index, fontSize, upcoming = 2 }: Props) {
  const reduceMotion = useReducedMotion();
  const lineHeight = Math.round(fontSize * 1.35);

  if (lyrics.kind === 'plain') {
    return (
      <ScrollView
        style={styles.plain}
        contentContainerStyle={{ gap: lineHeight * 0.35, paddingVertical: lineHeight }}
        showsVerticalScrollIndicator={false}
        accessibilityLabel="Lyrics"
      >
        {lyrics.lines.map((line, i) => (
          <Text key={i} style={[styles.line, { fontSize, lineHeight, opacity: 0.92 }]}>
            {line}
          </Text>
        ))}
      </ScrollView>
    );
  }

  const { lines } = lyrics;
  const start = Math.max(0, index - 1);
  const end = Math.min(lines.length - 1, Math.max(index, 0) + upcoming);
  const windowed = [];
  for (let i = start; i <= end; i++) {
    const line = lines[i];
    if (line) windowed.push({ i, line });
  }

  const layout = reduceMotion ? undefined : LinearTransition.duration(MOVE_MS).easing(EASE_IN_OUT);
  const entering = FadeIn.duration(MOVE_MS).easing(EASE_OUT);
  const exiting = FadeOut.duration(Math.round(MOVE_MS * 0.6));

  return (
    <View
      style={styles.synced}
      accessibilityLiveRegion="polite"
      accessibilityLabel={lines[index]?.text ?? ''}
    >
      {windowed.map(({ i, line }) => {
        const role =
          i < index ? 'previous' : i === index ? 'current' : i === index + 1 ? 'next' : 'later';
        const isGap = line.text === '';
        return (
          <Animated.View key={i} layout={layout} entering={entering} exiting={exiting}>
            <Text
              style={[
                styles.line,
                {
                  fontSize: role === 'current' ? fontSize : Math.round(fontSize * 0.82),
                  lineHeight: role === 'current' ? lineHeight : Math.round(lineHeight * 0.82),
                  opacity: OPACITY[role],
                  fontFamily: role === 'current' ? font.lyricStrong : font.lyric,
                },
              ]}
            >
              {isGap ? '• • •' : line.text}
            </Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  synced: { gap: 10 },
  plain: { maxHeight: '62%' },
  line: {
    color: color.text,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },
});
