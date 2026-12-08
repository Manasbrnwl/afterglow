import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDb } from '@/services/storage/db';
import { kv } from '@/services/storage/mmkv';
import { color, space, type } from '@/theme/tokens';

/**
 * TEMPORARY setup-check screen: proves the native build, router, MMKV and
 * SQLite all work on device. Replaced by onboarding/home in Phase 1 step 5.
 */
function runStorageCheck(): { mmkv: boolean; sqlite: boolean } {
  let mmkv = false;
  let sqlite = false;
  try {
    kv.set('setup.check', 'ok');
    mmkv = kv.getString('setup.check') === 'ok';
  } catch {
    mmkv = false;
  }
  try {
    const row = getDb().getFirstSync<{ user_version: number }>('PRAGMA user_version');
    sqlite = (row?.user_version ?? 0) >= 1;
  } catch {
    sqlite = false;
  }
  return { mmkv, sqlite };
}

export default function SetupCheck() {
  const insets = useSafeAreaInsets();
  const { mmkv, sqlite } = runStorageCheck();

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.xxxl }]}>
      <Text style={styles.brand}>AFTERGLOW</Text>
      <Text style={styles.line}>Project setup check</Text>
      <Text style={styles.line}>MMKV: {mmkv ? 'ok' : 'FAILED'}</Text>
      <Text style={styles.line}>SQLite: {sqlite ? 'ok' : 'FAILED'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg, paddingHorizontal: space.xl, gap: space.sm },
  brand: { ...type.display, color: color.text, fontWeight: '300', letterSpacing: 6 },
  line: { ...type.body, color: color.textMuted },
});
