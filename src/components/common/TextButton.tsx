import { StyleSheet, Text } from 'react-native';

import { color, touchTarget, type } from '@/theme/tokens';

import { PressableScale } from './PressableScale';

interface Props {
  label: string;
  onPress: () => void;
}

/** Quiet secondary action; still a full-size touch target. */
export function TextButton({ label, onPress }: Props) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={styles.button}
    >
      <Text style={styles.label}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  label: { ...type.label, color: color.textSecondary },
});
