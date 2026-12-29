import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * AFTERGLOW app config (Continuous Native Generation).
 * `android/` and `ios/` are generated from this file by `expo prebuild` and are
 * git-ignored: never edit them by hand.
 *
 * Bundle IDs are placeholders: choose the final reverse-DNS IDs before the
 * first store upload, because they cannot be changed afterwards.
 */
const BUNDLE_ID = 'com.afterglow.app';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'AFTERGLOW',
  slug: 'afterglow',
  scheme: 'afterglow',
  version: '0.1.0',
  // Dashboard must rotate freely; individual config screens may lock later.
  orientation: 'default',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0B0A0F',
  icon: './assets/icon.png',

  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: true,
    // Allow iPad Split View / Stage Manager; layouts key off window size.
    requireFullScreen: false,
    infoPlist: {
      // Local-file playback keeps running when the screen locks (Phase 4).
      UIBackgroundModes: ['audio'],
      ITSAppUsesNonExemptEncryption: false,
    },
  },

  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: '#0B0A0F',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // The Photo Picker needs no storage permission; keep the manifest minimal.
    blockedPermissions: [
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      // Only Expo's developer overlay uses it; the debug manifest re-adds it.
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },

  plugins: [
    'expo-router',
    ['expo-status-bar', { style: 'light' }],
    'expo-image',
    'expo-sqlite',
    'expo-font',
    [
      'expo-splash-screen',
      { backgroundColor: '#0B0A0F', image: './assets/splash-icon.png', imageWidth: 220 },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'AFTERGLOW uses the photo you choose as the background of your music display.',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    [
      'expo-audio',
      {
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundPlayback: true,
      },
    ],
    'expo-screen-orientation',
    [
      'expo-build-properties',
      {
        android: { minSdkVersion: 26 },
        ios: { deploymentTarget: '16.4' },
      },
    ],
    './plugins/withWindowsLongPathCMake',
  ],

  experiments: {
    typedRoutes: true,
  },
});
