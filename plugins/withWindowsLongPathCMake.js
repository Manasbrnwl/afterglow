/**
 * Windows-only build fix.
 *
 * React Native's generated C++ (codegen for gesture-handler, worklets, ...)
 * produces object-file paths longer than 260 characters. The ninja bundled
 * with the Android SDK's default CMake 3.22.1 can't handle that, even with
 * Windows long paths enabled. ninja >= 1.12 (bundled with SDK CMake >= 3.31)
 * can. This plugin writes `cmake.dir` into android/local.properties so every
 * module builds with the newest suitable CMake installed in the SDK.
 *
 * Install one with: sdkmanager "cmake;3.31.6"
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MIN = [3, 31, 0];

function parse(v) {
  return v.split('.').map((n) => parseInt(n, 10) || 0);
}

function gte(a, b) {
  for (let i = 0; i < 3; i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return true;
}

function findCMake() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdk) return null;
  const root = path.join(sdk, 'cmake');
  if (!fs.existsSync(root)) return null;
  const versions = fs
    .readdirSync(root)
    .filter((v) => /^\d+\.\d+\.\d+$/.test(v) && v.startsWith('3.') && gte(parse(v), MIN))
    .sort((a, b) => (gte(parse(a), parse(b)) ? -1 : 1));
  return versions[0] ? path.join(root, versions[0]) : null;
}

module.exports = function withWindowsLongPathCMake(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      if (process.platform !== 'win32') return cfg;
      const cmakeDir = findCMake();
      if (!cmakeDir) {
        console.warn(
          '[withWindowsLongPathCMake] No SDK CMake >= 3.31 found. Native builds may fail on ' +
            'long paths. Install one: sdkmanager "cmake;3.31.6"',
        );
        return cfg;
      }
      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      const lines = existing.split(/\r?\n/).filter((l) => l && !l.startsWith('cmake.dir='));
      // Forward slashes avoid Java-properties backslash escaping.
      lines.push(`cmake.dir=${cmakeDir.split(path.sep).join('/')}`);
      fs.writeFileSync(file, lines.join('\n') + '\n');
      return cfg;
    },
  ]);
};
