import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';

import { color, touchTarget } from '@/theme/tokens';

import { PressableScale } from './PressableScale';

interface Props {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  size?: number;
  /** Filled accent circle for the primary transport control. */
  primary?: boolean;
}

export function IconButton({ icon, label, onPress, size = 26, primary = false }: Props) {
  const box = primary ? 64 : touchTarget;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={[
        styles.base,
        { width: box, height: box, borderRadius: box / 2 },
        primary && styles.primary,
      ]}
    >
      <Ionicons
        name={icon}
        size={primary ? 30 : size}
        color={primary ? color.onAction : color.text}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: color.action },
});
