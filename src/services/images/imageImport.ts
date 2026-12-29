import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Dimensions, PixelRatio } from 'react-native';

import type { BackgroundImage } from '@/types/image';
import { newId } from '@/utils/id';

import { BLUR_LONG_SIDE, displayLongSide, fitLongSide, THUMB_LONG_SIDE } from './derivativeSizes';

export type ImportFailure = 'canceled' | 'unsupported' | 'storage' | 'failed';

export type ImportResult =
  { ok: true; image: BackgroundImage } | { ok: false; reason: ImportFailure; message: string };

const SUPPORTED = /^image\/(jpe?g|png|webp|heic|heif)$/i;

function imagesDir(): Directory {
  const dir = new Directory(Paths.document, 'images');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

async function renderTo(
  sourceUri: string,
  width: number,
  height: number,
  maxLong: number,
  dest: File,
  compress: number,
): Promise<{ width: number; height: number }> {
  const ctx = ImageManipulator.manipulate(sourceUri);
  const target = fitLongSide(width, height, maxLong);
  if (target) ctx.resize(target);
  const ref = await ctx.renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress });
  new File(saved.uri).moveSync(dest);
  return { width: saved.width, height: saved.height };
}

/**
 * Opens the system photo picker (Android Photo Picker / iOS PHPicker; no
 * library permission needed) and stores screen-sized copies in app storage,
 * so the background survives the original being deleted from the gallery.
 */
export async function pickAndImportImage(): Promise<ImportResult> {
  let result: ImagePicker.ImagePickerResult;
  try {
    result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      exif: false,
      // iOS: hand us a JPEG instead of HEIC where possible.
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
  } catch {
    return { ok: false, reason: 'failed', message: "The photo picker couldn't open." };
  }

  if (result.canceled) return { ok: false, reason: 'canceled', message: '' };
  const asset = result.assets[0];
  if (!asset) return { ok: false, reason: 'canceled', message: '' };

  if (asset.mimeType && !SUPPORTED.test(asset.mimeType)) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'That file type isn’t supported. Choose a JPG, PNG, WebP or HEIC photo.',
    };
  }

  const id = newId();
  const dir = imagesDir();
  const { width: sw, height: sh } = Dimensions.get('screen');
  const displayMax = displayLongSide(sw, sh, PixelRatio.get());

  try {
    const display = await renderTo(
      asset.uri,
      asset.width,
      asset.height,
      displayMax,
      new File(dir, `${id}.jpg`),
      0.9,
    );
    await renderTo(
      asset.uri,
      asset.width,
      asset.height,
      THUMB_LONG_SIDE,
      new File(dir, `${id}_thumb.jpg`),
      0.8,
    );
    await renderTo(
      asset.uri,
      asset.width,
      asset.height,
      BLUR_LONG_SIDE,
      new File(dir, `${id}_blur.jpg`),
      0.7,
    );

    const now = Date.now();
    return {
      ok: true,
      image: {
        id,
        originalName: asset.fileName ?? null,
        fileUri: new File(dir, `${id}.jpg`).uri,
        thumbUri: new File(dir, `${id}_thumb.jpg`).uri,
        blurUri: new File(dir, `${id}_blur.jpg`).uri,
        width: display.width,
        height: display.height,
        fit: 'cover',
        transform: { scale: 1, tx: 0, ty: 0 },
        lastUsedAt: now,
        createdAt: now,
      },
    };
  } catch (e) {
    deleteImageFiles(id);
    const lowSpace = Paths.availableDiskSpace < 20 * 1024 * 1024;
    return lowSpace
      ? { ok: false, reason: 'storage', message: 'Your phone is almost out of space.' }
      : { ok: false, reason: 'failed', message: `That photo couldn’t be prepared. ${String(e)}` };
  }
}

/** True when the stored display file is still on disk. */
export function imageFileExists(img: BackgroundImage): boolean {
  return new File(img.fileUri).exists;
}

/** Deletes a photo's stored copies (original names and any rotated versions). */
export function deleteImageFiles(id: string, uris: readonly string[] = []): void {
  const dir = imagesDir();
  const files = [`${id}.jpg`, `${id}_thumb.jpg`, `${id}_blur.jpg`].map((n) => new File(dir, n));
  for (const uri of uris) files.push(new File(uri));
  for (const f of files) {
    try {
      if (f.exists) f.delete();
    } catch {
      // Already gone; nothing to clean up.
    }
  }
}

async function rotateFile(
  uri: string,
  dest: File,
  compress: number,
): Promise<{ width: number; height: number }> {
  const ref = await ImageManipulator.manipulate(uri).rotate(90).renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress });
  new File(saved.uri).moveSync(dest);
  return { width: saved.width, height: saved.height };
}

/**
 * Rotates a photo's stored copies 90° clockwise. Needed for photos whose
 * gallery app keeps its rotation privately (e.g. a non-destructive edit),
 * which no other app can read. New file names avoid stale image caches.
 */
export async function rotateImageFiles(img: BackgroundImage): Promise<BackgroundImage> {
  const dir = imagesDir();
  const v = Date.now().toString(36);
  const display = new File(dir, `${img.id}_r${v}.jpg`);
  const thumb = new File(dir, `${img.id}_r${v}_thumb.jpg`);
  const blur = new File(dir, `${img.id}_r${v}_blur.jpg`);
  const size = await rotateFile(img.fileUri, display, 0.9);
  await rotateFile(img.thumbUri, thumb, 0.8);
  await rotateFile(img.blurUri, blur, 0.7);
  deleteImageFiles('', [img.fileUri, img.thumbUri, img.blurUri]);
  return {
    ...img,
    fileUri: display.uri,
    thumbUri: thumb.uri,
    blurUri: blur.uri,
    width: size.width,
    height: size.height,
    transform: { scale: 1, tx: 0, ty: 0 },
  };
}
