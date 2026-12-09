import { Image } from 'expo-image';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { color, font, radius, space, type } from '@/theme/tokens';
import type { BackgroundImage } from '@/types/image';

interface Props {
  images: BackgroundImage[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}

const SIZE = 60;

export function RecentStrip({ images, activeId, onSelect, onRemove, onAdd }: Props) {
  const confirmRemove = (id: string) =>
    Alert.alert(
      'Remove this photo?',
      'It’s removed from AFTERGLOW only. Your gallery isn’t touched.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => onRemove(id) },
      ],
    );

  return (
    <View style={styles.root}>
      <Text style={styles.heading}>Recent photos</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {images.map((img, i) => {
          const active = img.id === activeId;
          return (
            <PressableScale
              key={img.id}
              onPress={() => onSelect(img.id)}
              onLongPress={() => confirmRemove(img.id)}
              accessibilityRole="button"
              accessibilityLabel={`Photo ${i + 1}${active ? ', in use' : ''}`}
              accessibilityHint="Uses this photo. Long-press to remove it."
              accessibilityState={{ selected: active }}
              style={[styles.thumbWrap, active && styles.thumbActive]}
            >
              <Image
                source={{ uri: img.thumbUri }}
                recyclingKey={img.id}
                style={styles.thumb}
                contentFit="cover"
              />
            </PressableScale>
          );
        })}
        <PressableScale
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Add a photo"
          style={styles.add}
        >
          <Text style={styles.addGlyph}>+</Text>
        </PressableScale>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.sm },
  heading: { ...type.caption, color: color.textSecondary },
  row: { gap: space.sm, paddingVertical: 3, paddingRight: space.lg },
  thumbWrap: {
    width: SIZE + 6,
    height: SIZE + 6,
    borderRadius: radius.sm + 3,
    padding: 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  thumbActive: { borderColor: color.action },
  thumb: { flex: 1, borderRadius: radius.sm },
  add: {
    width: SIZE + 6,
    height: SIZE + 6,
    borderRadius: radius.sm + 3,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addGlyph: { fontFamily: font.ui, fontSize: 26, lineHeight: 30, color: color.text },
});
