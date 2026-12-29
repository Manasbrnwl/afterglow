import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { color, space, type } from '@/theme/tokens';

interface Props {
  title: string;
  detail?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

/** The whole row toggles (a bigger target than the switch alone). */
export function SwitchRow({ title, detail, value, onChange }: Props) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      style={styles.row}
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={detail}
      accessibilityState={{ checked: value }}
    >
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: 'rgba(244,241,236,0.18)', true: color.action }}
          thumbColor={value ? color.text : '#CFCBC4'}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  text: { flex: 1, gap: 2 },
  title: { ...type.body, color: color.text },
  detail: { ...type.caption, color: color.textSecondary },
});
