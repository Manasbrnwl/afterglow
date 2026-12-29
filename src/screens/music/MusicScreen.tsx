import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/common/IconButton';
import { PressableScale } from '@/components/common/PressableScale';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { TextButton } from '@/components/common/TextButton';
import { TransportControls } from '@/components/music/TransportControls';
import {
  isSystemMediaSupported,
  systemMediaAccess,
} from '@/services/music/providers/systemProvider';
import type { SourceId } from '@/services/music/types';
import { useLibraryStore } from '@/store/libraryStore';
import { useLyricsStore } from '@/store/lyricsStore';
import { refreshSystemSource, usePlaybackStore } from '@/store/playbackStore';
import { color, font, radius, space, type } from '@/theme/tokens';

function SourceOption({
  selected,
  title,
  detail,
  onPress,
}: {
  selected: boolean;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      pressedScale={0.985}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${detail}`}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <View style={[styles.radio, selected && styles.radioOn]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionDetail}>{detail}</Text>
      </View>
    </PressableScale>
  );
}

export function MusicScreen() {
  const insets = useSafeAreaInsets();
  const sourceId = usePlaybackStore((s) => s.sourceId);
  const setSource = usePlaybackStore((s) => s.setSource);
  const playLocal = usePlaybackStore((s) => s.playLocal);
  const track = usePlaybackStore((s) => s.current.snapshot.track);
  const sourceLabel = usePlaybackStore((s) => s.current.sourceLabel);

  const tracks = useLibraryStore((s) => s.tracks);
  const importing = useLibraryStore((s) => s.importing);
  const importAudio = useLibraryStore((s) => s.importAudio);
  const removeTrack = useLibraryStore((s) => s.remove);

  const library = useLyricsStore((s) => s.library);
  const removeLyrics = useLyricsStore((s) => s.removeFromLibrary);
  const lyricsForCurrent = useLyricsStore((s) => s.entry);
  const importLyrics = useLyricsStore((s) => s.importForCurrent);

  const [access, setAccess] = useState(systemMediaAccess.granted());
  const [message, setMessage] = useState<string | null>(null);

  // Coming back from system settings: re-check access and re-attach.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      const granted = systemMediaAccess.granted();
      setAccess(granted);
      if (granted) refreshSystemSource();
    });
    return () => sub.remove();
  }, []);

  const choose = (id: SourceId) => {
    setMessage(null);
    setSource(id);
  };

  const addFiles = async () => {
    setMessage(null);
    const res = await importAudio();
    if (!res.ok && res.reason !== 'canceled') setMessage(res.message);
  };

  const addLyrics = async () => {
    setMessage(null);
    const res = await importLyrics();
    if (res.ok)
      setMessage(
        res.synced
          ? 'Synced lyrics added.'
          : 'Lyrics added (no timestamps, so they scroll by hand).',
      );
    else if (res.reason !== 'canceled') setMessage(res.message);
  };

  const confirmRemoveTrack = (id: string, title: string) =>
    Alert.alert(
      `Remove “${title}”?`,
      'The copy inside AFTERGLOW is deleted. The original file isn’t touched.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeTrack(id) },
      ],
    );

  const confirmRemoveLyrics = (id: string, title: string) =>
    Alert.alert(`Remove lyrics for “${title}”?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeLyrics(id) },
    ]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm }]}>
      <View
        style={[
          styles.header,
          { paddingLeft: insets.left + space.sm, paddingRight: insets.right + space.xl },
        ]}
      >
        <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} />
        <Text style={styles.title} accessibilityRole="header">
          Music & lyrics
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
          <Text style={styles.sectionLabel}>Play from</Text>
          <SourceOption
            selected={sourceId === 'local'}
            title="Music files on this phone"
            detail="Add songs to AFTERGLOW and play them here, with lock-screen controls."
            onPress={() => choose('local')}
          />
          {isSystemMediaSupported() ? (
            <SourceOption
              selected={sourceId === 'system'}
              title="Another music app"
              detail="Follow what Spotify, YouTube Music or another player is playing."
              onPress={() => choose('system')}
            />
          ) : (
            <View style={styles.note}>
              <Text style={styles.noteText}>
                {Platform.OS === 'ios'
                  ? 'iPhone doesn’t let apps see what other music apps are playing. Apple Music support is planned.'
                  : 'Following other music apps isn’t available in this build.'}
              </Text>
            </View>
          )}
        </View>

        {sourceId === 'system' && !access ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>One permission needed</Text>
            <Text style={styles.cardText}>
              Android only shares what another app is playing with apps you’ve given Notification
              Access. AFTERGLOW uses it to read the song title, artist and position, and to send
              play, pause and skip. It doesn’t read or store your notifications.
            </Text>
            <PrimaryButton label="Open settings" onPress={systemMediaAccess.openSettings} />
          </View>
        ) : null}

        {sourceId === 'system' && access ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{track ? track.title : 'Nothing playing'}</Text>
            <Text style={styles.cardText}>
              {track
                ? [track.artist, sourceLabel].filter(Boolean).join(' · ')
                : 'Start a song in Spotify, YouTube Music or another player. It shows up here.'}
            </Text>
            {track ? <TransportControls /> : null}
          </View>
        ) : null}

        {sourceId === 'local' ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Your songs</Text>
            {tracks.length === 0 ? (
              <Text style={styles.cardText}>
                No songs yet. Add MP3, M4A, FLAC or other audio files from this phone.
              </Text>
            ) : (
              tracks.map((t, i) => {
                const active = track?.id === t.id;
                return (
                  <PressableScale
                    key={t.id}
                    pressedScale={0.985}
                    onPress={() => void playLocal(tracks, i)}
                    onLongPress={() => confirmRemoveTrack(t.id, t.title)}
                    accessibilityRole="button"
                    accessibilityLabel={`Play ${t.title}${t.artist ? ` by ${t.artist}` : ''}`}
                    accessibilityHint="Long-press to remove"
                    style={styles.row}
                  >
                    <Ionicons
                      name={active ? 'volume-high' : 'musical-note'}
                      size={20}
                      color={active ? color.action : color.textSecondary}
                    />
                    <View style={styles.rowText}>
                      <Text
                        style={[styles.rowTitle, active && { color: color.action }]}
                        numberOfLines={1}
                      >
                        {t.title}
                      </Text>
                      {t.artist ? (
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {t.artist}
                        </Text>
                      ) : null}
                    </View>
                  </PressableScale>
                );
              })
            )}
            <PrimaryButton label="Add music files" onPress={addFiles} loading={importing} />
            {track && sourceId === 'local' ? <TransportControls /> : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Lyrics</Text>
          <Text style={styles.cardText}>
            Lyrics come from .lrc files you add (timed lyrics) or plain .txt files. AFTERGLOW
            matches them to songs by title and artist.
          </Text>
          {track ? (
            <View style={styles.inline}>
              <Text style={styles.rowSub} numberOfLines={2}>
                {lyricsForCurrent
                  ? `Lyrics saved for “${track.title}”.`
                  : `No lyrics yet for “${track.title}”.`}
              </Text>
              <TextButton label={lyricsForCurrent ? 'Replace' : 'Add lyrics'} onPress={addLyrics} />
            </View>
          ) : null}
          {library.map((l) => (
            <PressableScale
              key={l.id}
              pressedScale={0.985}
              onLongPress={() => confirmRemoveLyrics(l.id, l.title)}
              accessibilityLabel={`Lyrics for ${l.title}`}
              accessibilityHint="Long-press to remove"
              style={styles.row}
            >
              <Ionicons name="document-text-outline" size={20} color={color.textSecondary} />
              <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {l.title}
                </Text>
                {l.artist ? (
                  <Text style={styles.rowSub} numberOfLines={1}>
                    {l.artist}
                  </Text>
                ) : null}
              </View>
            </PressableScale>
          ))}
        </View>

        {message ? (
          <Text style={styles.message} accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.lg },
  title: { ...type.title, color: color.text },
  section: { gap: space.md },
  sectionLabel: { ...type.caption, color: color.textSecondary },
  option: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: color.surface,
  },
  optionSelected: { borderColor: color.action },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: color.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioOn: { borderColor: color.action },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.action },
  optionText: { flex: 1, gap: 3 },
  optionTitle: { ...type.label, color: color.text },
  optionDetail: { ...type.caption, color: color.textSecondary },
  note: { padding: space.lg, borderRadius: radius.md, backgroundColor: color.surface },
  noteText: { ...type.caption, color: color.textSecondary },
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.surface,
  },
  cardTitle: { ...type.label, color: color.text },
  cardText: { fontFamily: font.ui, fontSize: 14, lineHeight: 20, color: color.textSecondary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingVertical: space.xs,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { ...type.body, color: color.text },
  rowSub: { ...type.caption, color: color.textSecondary, flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  message: { ...type.caption, color: color.text },
});
