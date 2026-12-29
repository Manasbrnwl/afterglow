import { useEffect, useRef } from 'react';
import { ScrollView, Text, View, type ScrollViewInstance, type TextStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';

import { lyricWindow } from '@/services/lyrics/lyricWindow';
import { lyricFontFamily } from '@/theme/tokens';
import type { LyricStyle } from '@/types/display';
import type { Lyrics } from '@/types/lyrics';

const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Lines move every few seconds on an ambient display: unhurried but < 0.5 s. */
const MOVE_MS = 450;
/** Manual mode: how long after the user scrolls before following the song again. */
const MANUAL_HOLD_MS = 5000;

interface Props {
  lyrics: Lyrics;
  /** Current synced line; -1 before the first line. Ignored for plain lyrics. */
  index: number;
  style: LyricStyle;
  fontSize: number;
  /** Max height for scrollable lyrics (manual mode, plain lyrics). */
  maxHeight: number;
}

function textStyle(s: LyricStyle, size: number): TextStyle {
  const shadow = s.shadow > 0;
  return {
    color: s.color,
    fontFamily: lyricFontFamily(s.font, s.weight),
    fontSize: size,
    lineHeight: Math.round(size * s.lineSpacing),
    textAlign: s.align,
    textShadowColor: shadow ? `rgba(0,0,0,${(0.35 + 0.45 * s.shadow).toFixed(2)})` : 'transparent',
    textShadowOffset: { width: 0, height: shadow ? 1 : 0 },
    textShadowRadius: shadow ? Math.round(4 + 12 * s.shadow) : 0,
  };
}

/**
 * Lyrics in the user's style. Synced: the line before, the current line
 * (larger, fully opaque) and the next few, gliding up. Highlighted: a page of
 * lines with the current one lit. Manual and plain lyrics: a scrollable column.
 */
export function LyricsOverlay({ lyrics, index, style, fontSize, maxHeight }: Props) {
  const reduceMotion = useReducedMotion();
  const gap = Math.round(fontSize * 0.3);

  if (lyrics.kind === 'plain' || style.mode === 'manual') {
    const lines = lyrics.kind === 'plain' ? lyrics.lines : lyrics.lines.map((l) => l.text);
    return (
      <ManualLyrics
        lines={lines}
        current={lyrics.kind === 'plain' ? -1 : index}
        style={style}
        fontSize={fontSize}
        gap={gap}
        maxHeight={maxHeight}
      />
    );
  }

  const { lines } = lyrics;
  const { start, end } = lyricWindow(style.mode, lines.length, index, style.upcoming);
  const synced = style.mode === 'synced';
  const layout = reduceMotion ? undefined : LinearTransition.duration(MOVE_MS).easing(EASE_IN_OUT);
  const entering = FadeIn.duration(MOVE_MS).easing(EASE_OUT);
  const exiting = FadeOut.duration(Math.round(MOVE_MS * 0.6));
  const items = [];
  for (let i = start; i <= end; i++) {
    const line = lines[i];
    if (!line) continue;
    const current = i === index;
    const dim = synced ? (i === index + 1 ? 0.55 : 0.32) : 0.42;
    const size = synced && !current ? Math.round(fontSize * 0.82) : fontSize;
    items.push(
      <Animated.View key={i} layout={layout} entering={entering} exiting={exiting}>
        <Text style={[textStyle(style, size), { opacity: style.opacity * (current ? 1 : dim) }]}>
          {line.text === '' ? '• • •' : line.text}
        </Text>
      </Animated.View>,
    );
  }

  return (
    <View
      style={{ gap }}
      accessibilityLiveRegion="polite"
      accessibilityLabel={lines[index]?.text ?? ''}
    >
      {items}
    </View>
  );
}

function ManualLyrics({
  lines,
  current,
  style,
  fontSize,
  gap,
  maxHeight,
}: {
  lines: readonly string[];
  current: number;
  style: LyricStyle;
  fontSize: number;
  gap: number;
  maxHeight: number;
}) {
  const scroll = useRef<ScrollViewInstance>(null);
  const offsets = useRef<number[]>([]);
  const heldUntil = useRef(0);

  // Follow the song unless the user scrolled recently.
  useEffect(() => {
    if (current < 0 || Date.now() < heldUntil.current) return;
    const y = offsets.current[current];
    if (y !== undefined)
      scroll.current?.scrollTo({ y: Math.max(0, y - fontSize * 1.5), animated: true });
  }, [current, fontSize]);

  return (
    <ScrollView
      ref={scroll}
      style={{ maxHeight }}
      contentContainerStyle={{ gap, paddingVertical: gap }}
      showsVerticalScrollIndicator={false}
      onScrollBeginDrag={() => {
        heldUntil.current = Date.now() + MANUAL_HOLD_MS;
      }}
      onMomentumScrollEnd={() => {
        heldUntil.current = Date.now() + MANUAL_HOLD_MS;
      }}
      accessibilityLabel="Lyrics"
    >
      {lines.map((line, i) => (
        <Text
          key={i}
          onLayout={(e) => {
            offsets.current[i] = e.nativeEvent.layout.y;
          }}
          style={[
            textStyle(style, fontSize),
            { opacity: style.opacity * (current < 0 || i === current ? 1 : 0.45) },
          ]}
        >
          {line}
        </Text>
      ))}
    </ScrollView>
  );
}
