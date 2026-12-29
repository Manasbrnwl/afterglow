import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/common/IconButton';
import { PressableScale } from '@/components/common/PressableScale';
import { Segmented } from '@/components/controls/Segmented';
import { SwitchRow } from '@/components/controls/SwitchRow';
import { AUTO_HIDE_OPTIONS } from '@/services/display/style';
import { useDisplayStore } from '@/store/displayStore';
import { color, radius, space, type } from '@/theme/tokens';

function LinkRow({
  title,
  detail,
  onPress,
}: {
  title: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      pressedScale={0.985}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={styles.link}
    >
      <View style={styles.flex}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={color.textSecondary} />
    </PressableScale>
  );
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const frame = useDisplayStore((s) => s.frame);
  const setFrame = useDisplayStore((s) => s.setFrame);
  const version = Constants.expoConfig?.version ?? '';

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm }]}>
      <View style={[styles.header, { paddingLeft: insets.left + space.sm }]}>
        <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} />
        <Text style={styles.title} accessibilityRole="header">
          Settings
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingLeft: insets.left + space.xl,
          paddingRight: insets.right + space.xl,
          paddingBottom: insets.bottom + space.xxl,
          gap: space.xxl,
        }}
      >
        <View style={styles.section}>
          <Text style={styles.label}>On the display</Text>
          <SwitchRow
            title="Clock and date"
            value={frame.clock}
            onChange={(clock) => setFrame({ clock })}
          />
          <SwitchRow
            title="Song title"
            detail="Show the song and artist even when the controls are hidden."
            value={frame.trackInfo}
            onChange={(trackInfo) => setFrame({ trackInfo })}
          />
          <SwitchRow
            title="Burn-in protection"
            detail="Moves the text a few pixels every few minutes so OLED screens don't keep a ghost image."
            value={frame.burnIn}
            onChange={(burnIn) => setFrame({ burnIn })}
          />
          <Segmented
            label="Hide controls after"
            value={frame.autoHideMs}
            onChange={(autoHideMs) => setFrame({ autoHideMs })}
            options={AUTO_HIDE_OPTIONS.map((ms) => ({ value: ms, label: `${ms / 1000} s` }))}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Look and sound</Text>
          <LinkRow
            title="Customize display"
            detail="Lyric style, layout, photo and presets"
            onPress={() => router.push('/customize')}
          />
          <LinkRow
            title="Music & lyrics"
            detail="Music source, songs and lyrics files"
            onPress={() => router.push('/music')}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>About</Text>
          <Text style={styles.detail}>
            AFTERGLOW {version}. Everything stays on this phone: your photos, songs, lyrics and
            settings. There is no account and nothing is uploaded. Lyrics come only from files you
            add.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.lg },
  title: { ...type.title, color: color.text },
  section: { gap: space.md },
  label: { ...type.caption, color: color.textSecondary },
  rowTitle: { ...type.body, color: color.text },
  detail: { ...type.caption, color: color.textSecondary },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.surface,
  },
});
