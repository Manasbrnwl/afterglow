import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { color, radius, type } from '@/theme/tokens';

import { PressableScale } from './PressableScale';

interface Props {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  accessibilityHint,
}: Props) {
  const inactive = disabled || loading;
  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={[styles.button, inactive && !loading && styles.disabled]}
    >
      {loading ? (
        <ActivityIndicator color={color.onAction} />
      ) : (
        <Text style={styles.label}>{label}</Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: color.action,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  disabled: { opacity: 0.45 },
  label: { ...type.label, color: color.onAction },
});
