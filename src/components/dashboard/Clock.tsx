import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { font } from '@/theme/tokens';

function format(now: Date) {
  return {
    time: now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
    date: now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }),
  };
}

/** Time and date. Re-renders once a minute, on the minute (no ticking loop). */
export function Clock({ size }: { size: number }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const wait = 60_000 - (Date.now() % 60_000) + 50;
    const t = setTimeout(() => setNow(new Date()), wait);
    return () => clearTimeout(t);
  }, [now]);
  const { time, date } = format(now);
  return (
    <View accessible accessibilityLabel={`${time}, ${date}`}>
      <Text style={[styles.time, { fontSize: size, lineHeight: Math.round(size * 1.1) }]}>
        {time}
      </Text>
      <Text style={[styles.date, { fontSize: Math.round(size * 0.28) }]}>{date}</Text>
    </View>
  );
}

const shadow = {
  textShadowColor: 'rgba(0,0,0,0.55)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 10,
} as const;

const styles = StyleSheet.create({
  time: { fontFamily: font.display, color: '#F4F1EC', letterSpacing: -1, ...shadow },
  date: { fontFamily: font.ui, color: 'rgba(244,241,236,0.85)', ...shadow },
});
