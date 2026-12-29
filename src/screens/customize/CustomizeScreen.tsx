import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { IconButton } from '@/components/common/IconButton';
import { PressableScale } from '@/components/common/PressableScale';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { TextButton } from '@/components/common/TextButton';
import { Segmented } from '@/components/controls/Segmented';
import { Slider } from '@/components/controls/Slider';
import { Swatches } from '@/components/controls/Swatches';
import { BackgroundLayer } from '@/components/dashboard/BackgroundLayer';
import { LyricsLayer } from '@/components/lyrics/LyricsLayer';
import { SAMPLE_SYNCED } from '@/constants/sampleLyrics';
import { clampTransform, framing, MAX_ZOOM } from '@/services/display/framing';
import { DEFAULT_LYRICS, LIMITS, SWATCHES } from '@/services/display/style';
import { selectActiveImage, useBackgroundStore } from '@/store/backgroundStore';
import { isActivePreset, useDisplayStore } from '@/store/displayStore';
import { color, font, radius, space, type } from '@/theme/tokens';
import type { LyricMode } from '@/types/display';
import type { ImageFit, ImageTransform } from '@/types/image';
import { fitFrame } from '@/utils/fitFrame';

type Tab = 'text' | 'layout' | 'photo' | 'presets';

/** One-tap angles for a phone standing sideways or upside down. */
const QUICK_ROTATIONS = [
  { value: 0, label: 'Level' },
  { value: 90, label: '90°' },
  { value: 180, label: '180°' },
  { value: -90, label: '−90°' },
] as const;

const pct = (v: number) => `${Math.round(v * 100)}%`;
const MODE_HELP: Record<LyricMode, string> = {
  synced:
    'A few lines at a time; the current line is larger and the rest glide up as the song plays.',
  highlighted:
    'A page of lines with the current one lit. The page turns when the song moves past it.',
  manual:
    'All the lyrics, scrolled by hand. It follows the song again a few seconds after you stop.',
};

export function CustomizeScreen() {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const landscape = winW > winH;

  const style = useDisplayStore((s) => s.style);
  const presets = useDisplayStore((s) => s.presets);
  const setLyrics = useDisplayStore((s) => s.setLyrics);
  const setPhoto = useDisplayStore((s) => s.setPhoto);
  const applyPreset = useDisplayStore((s) => s.applyPreset);
  const savePreset = useDisplayStore((s) => s.savePreset);
  const deletePreset = useDisplayStore((s) => s.deletePreset);

  const image = useBackgroundStore(selectActiveImage);
  const setFraming = useBackgroundStore((s) => s.setFraming);
  const importFromGallery = useBackgroundStore((s) => s.importFromGallery);
  const rotatePhoto = useBackgroundStore((s) => s.rotate);
  const rotating = useBackgroundStore((s) => s.rotating);
  const [photoNote, setPhotoNote] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>('text');
  const [presetName, setPresetName] = useState('');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onBox = useCallback((e: LayoutChangeEvent) => {
    setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  }, []);
  const frame = fitFrame(box, winW / winH);
  const l = style.lyrics;

  // Photo framing: pinch to zoom, drag to pan, saved on release.
  const live = useSharedValue<ImageTransform>(image?.transform ?? { scale: 1, tx: 0, ty: 0 });
  const startT = useSharedValue<ImageTransform>({ scale: 1, tx: 0, ty: 0 });
  useEffect(() => {
    if (image) live.set(image.transform);
  }, [image, live]);

  const commitFraming = useCallback(
    (t: ImageTransform) => {
      if (image) setFraming(image.id, image.fit, t);
    },
    [image, setFraming],
  );

  const iw = image?.width ?? 1;
  const ih = image?.height ?? 1;
  const fit: ImageFit = image?.fit ?? 'cover';
  const fw = frame.width;
  const fh = frame.height;

  const framingOn = tab === 'photo' && !!image;
  const pinch = Gesture.Pinch()
    .enabled(framingOn)
    .onBegin(() => startT.set(live.get()))
    .onUpdate((e) => {
      const s = startT.get();
      live.set(clampTransform({ ...live.get(), scale: s.scale * e.scale }));
    })
    .onFinalize(() => scheduleOnRN(commitFraming, live.get()));
  const pan = Gesture.Pan()
    .enabled(framingOn)
    .onBegin(() => startT.set(live.get()))
    .onChange((e) => {
      const cur = live.get();
      const f = framing(iw, ih, fw, fh, fit, cur.scale);
      live.set(
        clampTransform({
          ...cur,
          tx: f.maxX > 0 ? cur.tx + e.changeX / f.maxX : 0,
          ty: f.maxY > 0 ? cur.ty + e.changeY / f.maxY : 0,
        }),
      );
    })
    .onFinalize(() => scheduleOnRN(commitFraming, live.get()));
  const photoGesture = Gesture.Simultaneous(pinch, pan);

  const preview =
    frame.width > 0 ? (
      <GestureDetector gesture={photoGesture}>
        <View
          style={[styles.frame, { width: frame.width, height: frame.height }]}
          accessibilityLabel={
            tab === 'photo'
              ? 'Preview. Pinch and drag to frame the photo.'
              : 'Preview. Drag the lyrics to move them.'
          }
        >
          {image ? (
            <BackgroundLayer
              image={image}
              frameW={fw}
              frameH={fh}
              photo={style.photo}
              liveTransform={live}
            />
          ) : (
            <LinearGradient
              colors={['#3A2230', '#1A1220', color.bg]}
              style={StyleSheet.absoluteFill}
            />
          )}
          <LyricsLayer
            lyrics={SAMPLE_SYNCED}
            index={1}
            style={l}
            frameW={fw}
            frameH={fh}
            onMove={tab === 'photo' ? undefined : (x, y) => setLyrics({ x, y })}
          />
        </View>
      </GestureDetector>
    ) : null;

  const savePresetNow = () => {
    const p = savePreset(presetName);
    if (p) setPresetName('');
  };

  const controls = (
    <View style={styles.controls}>
      {tab === 'text' ? (
        <>
          <Segmented
            label="Font"
            value={l.font}
            onChange={(font) => setLyrics({ font })}
            options={[
              { value: 'serif', label: 'Serif' },
              { value: 'serifItalic', label: 'Italic' },
              { value: 'sans', label: 'Sans' },
            ]}
          />
          <Segmented
            label="Weight"
            value={l.weight}
            onChange={(weight) => setLyrics({ weight })}
            options={[
              { value: 'regular', label: 'Regular' },
              { value: 'bold', label: 'Bold' },
            ]}
          />
          <Slider
            label="Size"
            value={l.scale}
            min={LIMITS.scale[0]}
            max={LIMITS.scale[1]}
            step={0.05}
            format={pct}
            onChange={(scale) => setLyrics({ scale })}
          />
          <Swatches
            label="Colour"
            options={SWATCHES}
            value={l.color}
            onChange={(c) => setLyrics({ color: c })}
          />
          <Slider
            label="Opacity"
            value={l.opacity}
            min={LIMITS.opacity[0]}
            max={1}
            step={0.05}
            format={pct}
            onChange={(opacity) => setLyrics({ opacity })}
          />
          <Slider
            label="Shadow"
            value={l.shadow}
            min={0}
            max={1}
            step={0.05}
            format={(v) => (v === 0 ? 'Off' : pct(v))}
            onChange={(shadow) => setLyrics({ shadow })}
          />
          <Slider
            label="Background behind lyrics"
            value={l.backdrop}
            min={0}
            max={LIMITS.backdrop[1]}
            step={0.05}
            format={(v) => (v === 0 ? 'Off' : pct(v))}
            onChange={(backdrop) => setLyrics({ backdrop })}
          />
        </>
      ) : null}

      {tab === 'layout' ? (
        <>
          <Segmented
            label="Display mode"
            value={l.mode}
            onChange={(mode) => setLyrics({ mode })}
            options={[
              { value: 'synced', label: 'Synced' },
              { value: 'highlighted', label: 'Highlighted' },
              { value: 'manual', label: 'Manual' },
            ]}
          />
          <Text style={styles.help}>{MODE_HELP[l.mode]}</Text>
          <Segmented
            label="Alignment"
            value={l.align}
            onChange={(align) => setLyrics({ align })}
            options={[
              { value: 'left', label: 'Left' },
              { value: 'center', label: 'Centre' },
              { value: 'right', label: 'Right' },
            ]}
          />
          <Slider
            label="Line spacing"
            value={l.lineSpacing}
            min={LIMITS.lineSpacing[0]}
            max={LIMITS.lineSpacing[1]}
            step={0.05}
            format={(v) => `${v.toFixed(2)}×`}
            onChange={(lineSpacing) => setLyrics({ lineSpacing })}
          />
          {l.mode !== 'manual' ? (
            <Slider
              label={l.mode === 'synced' ? 'Lines after the current one' : 'Lines per page'}
              value={l.upcoming}
              min={0}
              max={LIMITS.upcoming[1]}
              step={1}
              format={(v) => String(l.mode === 'synced' ? v : Math.max(3, v + 2))}
              onChange={(upcoming) => setLyrics({ upcoming })}
            />
          ) : null}
          <Slider
            label="Width"
            value={l.width}
            min={LIMITS.width[0]}
            max={1}
            step={0.02}
            format={pct}
            onChange={(width) => setLyrics({ width })}
          />
          <Slider
            label="Rotation"
            value={l.rotation}
            min={LIMITS.rotation[0]}
            max={LIMITS.rotation[1]}
            step={5}
            format={(v) => (v === 0 ? 'Level' : `${v > 0 ? '+' : ''}${v}°`)}
            onChange={(rotation) => setLyrics({ rotation })}
          />
          <Segmented
            value={l.rotation}
            onChange={(rotation) => setLyrics({ rotation })}
            options={QUICK_ROTATIONS}
          />
          <View style={styles.inline}>
            <Text style={[styles.help, styles.flex]}>
              Drag the lyrics in the preview to place them anywhere.
            </Text>
            <TextButton
              label="Reset"
              onPress={() =>
                setLyrics({
                  x: DEFAULT_LYRICS.x,
                  y: DEFAULT_LYRICS.y,
                  width: DEFAULT_LYRICS.width,
                  rotation: 0,
                })
              }
            />
          </View>
        </>
      ) : null}

      {tab === 'photo' ? (
        image ? (
          <>
            <Segmented
              label="Fit"
              value={image.fit}
              onChange={(f) => setFraming(image.id, f, { scale: 1, tx: 0, ty: 0 })}
              options={[
                { value: 'cover', label: 'Fill' },
                { value: 'contain', label: 'Whole photo' },
                { value: 'blurred', label: 'Blurred edges' },
              ]}
            />
            <View style={styles.inline}>
              <Text style={[styles.help, styles.flex]}>
                Sideways? Some gallery apps rotate photos in a way other apps can’t see.
              </Text>
              <PressableScale
                onPress={async () => {
                  setPhotoNote(null);
                  const ok = await rotatePhoto(image.id);
                  if (!ok) setPhotoNote('That photo couldn’t be rotated. Try again.');
                }}
                disabled={rotating}
                accessibilityRole="button"
                accessibilityLabel="Rotate photo 90 degrees clockwise"
                accessibilityState={{ busy: rotating }}
                style={styles.rotate}
              >
                {rotating ? (
                  <ActivityIndicator color={color.text} />
                ) : (
                  <>
                    <Ionicons name="refresh" size={18} color={color.text} />
                    <Text style={styles.rotateText}>Rotate</Text>
                  </>
                )}
              </PressableScale>
            </View>
            {photoNote ? <Text style={styles.help}>{photoNote}</Text> : null}
            <Slider
              label="Brightness"
              value={style.photo.brightness}
              min={LIMITS.brightness[0]}
              max={1}
              step={0.05}
              format={pct}
              onChange={(brightness) => setPhoto({ brightness })}
            />
            <Slider
              label="Blur"
              value={style.photo.blur}
              min={0}
              max={1}
              step={0.05}
              format={(v) => (v === 0 ? 'Off' : pct(v))}
              onChange={(blur) => setPhoto({ blur })}
            />
            <View style={styles.inline}>
              <Text style={[styles.help, styles.flex]}>
                Pinch the preview to zoom (up to {MAX_ZOOM}×) and drag to choose what shows.
              </Text>
              <TextButton
                label="Reset"
                onPress={() => setFraming(image.id, image.fit, { scale: 1, tx: 0, ty: 0 })}
              />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.help}>
              Choose a photo first; its fit, framing, brightness and blur are set here.
            </Text>
            <PrimaryButton label="Choose a photo" onPress={() => void importFromGallery()} />
          </>
        )
      ) : null}

      {tab === 'presets' ? (
        <>
          <Text style={styles.help}>
            A preset saves the lyric style, layout and photo look. Long-press one of yours to delete
            it.
          </Text>
          <View style={styles.presetList}>
            {presets.map((p) => {
              const on = isActivePreset(style, p);
              return (
                <PressableScale
                  key={p.id}
                  onPress={() => applyPreset(p)}
                  onLongPress={
                    p.builtIn
                      ? undefined
                      : () =>
                          Alert.alert(`Delete “${p.name}”?`, undefined, [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: () => deletePreset(p.id),
                            },
                          ])
                  }
                  pressedScale={0.985}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${p.name} preset${on ? ', in use' : ''}`}
                  style={[styles.preset, on && styles.presetOn]}
                >
                  <Text style={styles.presetName}>{p.name}</Text>
                  <Text style={styles.presetKind}>{p.builtIn ? 'Built in' : 'Yours'}</Text>
                  {on ? <Ionicons name="checkmark" size={18} color={color.action} /> : null}
                </PressableScale>
              );
            })}
          </View>
          <View style={styles.saveRow}>
            <TextInput
              value={presetName}
              onChangeText={setPresetName}
              placeholder="Name this look"
              placeholderTextColor={color.textFaint}
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={savePresetNow}
              style={styles.input}
              accessibilityLabel="Preset name"
            />
            <TextButton label="Save" onPress={savePresetNow} />
          </View>
        </>
      ) : null}
    </View>
  );

  const tabs = (
    <Segmented
      value={tab}
      onChange={setTab}
      options={[
        { value: 'text', label: 'Text' },
        { value: 'layout', label: 'Layout' },
        { value: 'photo', label: 'Photo' },
        { value: 'presets', label: 'Presets' },
      ]}
    />
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + space.sm,
            paddingLeft: insets.left + space.sm,
            paddingRight: insets.right + space.xl,
          },
        ]}
      >
        <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} />
        <Text style={styles.title} accessibilityRole="header">
          Customize
        </Text>
        <View style={styles.flex} />
        <TextButton label="Preview" onPress={() => router.push('/display')} />
      </View>

      <View
        style={[
          styles.body,
          landscape && styles.bodyLandscape,
          { paddingLeft: insets.left + space.xl, paddingRight: insets.right + space.xl },
        ]}
      >
        <View
          style={[styles.previewBox, landscape ? styles.previewLandscape : styles.previewPortrait]}
          onLayout={onBox}
        >
          {preview}
        </View>
        <View style={styles.flex}>
          {tabs}
          <ScrollView
            style={styles.flex}
            contentContainerStyle={{
              paddingTop: space.lg,
              paddingBottom: insets.bottom + space.xxl,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {controls}
          </ScrollView>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingBottom: space.sm },
  title: { ...type.title, color: color.text },
  body: { flex: 1, gap: space.lg },
  bodyLandscape: { flexDirection: 'row' },
  previewBox: { alignItems: 'center', justifyContent: 'center' },
  previewPortrait: { height: '42%' },
  previewLandscape: { flex: 1 },
  frame: {
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.borderSubtle,
  },
  controls: { gap: space.xl },
  help: { ...type.caption, color: color.textSecondary },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  presetList: { gap: space.sm },
  preset: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  presetOn: { borderColor: color.action },
  presetName: { ...type.label, color: color.text, flex: 1 },
  presetKind: { ...type.caption, color: color.textSecondary },
  rotate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    minHeight: 44,
    minWidth: 112,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceRaised,
  },
  rotateText: { fontFamily: font.uiStrong, fontSize: 15, color: color.text },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    color: color.text,
    fontFamily: font.ui,
    fontSize: 16,
  },
});
