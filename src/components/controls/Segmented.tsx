import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { color, font, radius, space, type } from '@/theme/tokens';

interface Props<T extends string | number> {
  label?: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

/** One-of-n picker. No animation between options: it is switched often. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <View style={styles.root}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <PressableScale
              key={String(o.value)}
              onPress={() => onChange(o.value)}
              pressedScale={0.96}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={o.label}
              style={[styles.option, on && styles.optionOn]}
            >
              <Text style={[styles.text, on && styles.textOn]} numberOfLines={1}>
                {o.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.xs },
  label: { ...type.caption, color: color.textSecondary },
  row: {
    flexDirection: 'row',
    backgroundColor: color.surface,
    borderRadius: radius.pill,
    padding: 3,
    gap: 3,
  },
  option: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  optionOn: { backgroundColor: color.surfaceRaised, borderWidth: 1, borderColor: color.action },
  text: { fontFamily: font.ui, fontSize: 14, color: color.textSecondary },
  textOn: { fontFamily: font.uiStrong, color: color.text },
});
