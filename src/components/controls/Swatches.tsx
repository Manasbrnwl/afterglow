import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { color, space, type } from '@/theme/tokens';

interface Props {
  label: string;
  options: readonly { value: string; name: string }[];
  value: string;
  onChange: (v: string) => void;
}

export function Swatches({ label, options, value, onChange }: Props) {
  return (
    <View style={styles.root}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const on = o.value.toLowerCase() === value.toLowerCase();
          return (
            <PressableScale
              key={o.value}
              onPress={() => onChange(o.value)}
              pressedScale={0.92}
              hitSlop={4}
              accessibilityRole="radio"
              accessibilityLabel={o.name}
              accessibilityState={{ checked: on }}
              style={[styles.ring, on && styles.ringOn]}
            >
              <View style={[styles.dot, { backgroundColor: o.value }]} />
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.sm },
  label: { ...type.caption, color: color.textSecondary },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ring: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOn: { borderColor: color.action },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
});
