import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/common/IconButton';
import { usePlaybackStore } from '@/store/playbackStore';
import { space } from '@/theme/tokens';

/** Only renders the controls the active source really supports. */
export function TransportControls() {
  const caps = usePlaybackStore((s) => s.current.capabilities);
  const playing = usePlaybackStore((s) => s.current.snapshot.state === 'playing');
  const togglePlay = usePlaybackStore((s) => s.togglePlay);
  const next = usePlaybackStore((s) => s.next);
  const previous = usePlaybackStore((s) => s.previous);

  if (caps.length === 0) return null;
  return (
    <View style={styles.row}>
      {caps.includes('previous') ? (
        <IconButton icon="play-skip-back" label="Previous" onPress={() => void previous()} />
      ) : null}
      {caps.includes('playPause') ? (
        <IconButton
          primary
          icon={playing ? 'pause' : 'play'}
          label={playing ? 'Pause' : 'Play'}
          onPress={() => void togglePlay()}
        />
      ) : null}
      {caps.includes('next') ? (
        <IconButton icon="play-skip-forward" label="Next" onPress={() => void next()} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xl },
});
