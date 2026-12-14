'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_MAIN = path.join(ANDROID_DIR, 'app', 'src', 'main');
const BUILD_DIR = path.join(ANDROID_DIR, 'build');
const DIST_DIR = path.join(ANDROID_DIR, 'dist');
const OUT_APK = path.join(DIST_DIR, 'LuckySlotApp-Android.apk');

function resolveAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : null,
    '/usr/local/lib/android/sdk'
  ].filter(Boolean);
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'platforms')) && fs.existsSync(path.join(dir, 'build-tools'))) {
      return dir;
    }
  }
  throw new Error('找不到 Android SDK，請確認已設定 ANDROID_HOME');
}

function pickHighestDir(parentDir, prefix) {
  const entries = fs.readdirSync(parentDir, { withFileTypes: true })
    .filter(e => e.isDirectory() && (!prefix || e.name.startsWith(prefix)))
    .map(e => e.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (entries.length === 0) {
    throw new Error('找不到可用的 SDK 子目錄: ' + parentDir);
  }
  return path.join(parentDir, entries[entries.length - 1]);
}

function runTool(cmd, args, cwd) {
  const isWin = process.platform === 'win32';
  const ext = path.extname(cmd).toLowerCase();
  if (isWin && (ext === '.bat' || ext === '.cmd')) {
    execFileSync('cmd.exe', ['/c', cmd, ...args], { cwd: cwd || ROOT, stdio: 'inherit' });
  } else {
    execFileSync(cmd, args, { cwd: cwd || ROOT, stdio: 'inherit' });
  }
}

function toolBin(dir, baseName) {
  const isWin = process.platform === 'win32';
  for (const suffix of isWin ? ['.exe', '.bat', '.cmd', ''] : ['']) {
    const p = path.join(dir, baseName + suffix);
    if (fs.existsSync(p)) return p;
  }
  throw new Error('找不到建置工具: ' + path.join(dir, baseName));
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function main() {
  const standaloneHtml = path.join(ROOT, 'index.html');
  if (!fs.existsSync(standaloneHtml)) {
    throw new Error('請先執行 npm run build 產出 index.html');
  }

  const sdkDir = resolveAndroidSdk();
  const platformDir = fs.existsSync(path.join(sdkDir, 'platforms', 'android-35'))
    ? path.join(sdkDir, 'platforms', 'android-35')
    : pickHighestDir(path.join(sdkDir, 'platforms'), 'android-');
  const buildToolsDir = fs.existsSync(path.join(sdkDir, 'build-tools', '35.0.0'))
    ? path.join(sdkDir, 'build-tools', '35.0.0')
    : pickHighestDir(path.join(sdkDir, 'build-tools'), '');

  const androidJar = path.join(platformDir, 'android.jar');
  const aapt2 = toolBin(buildToolsDir, 'aapt2');
  const d8 = toolBin(buildToolsDir, 'd8');
  const zipalign = toolBin(buildToolsDir, 'zipalign');
  const apksigner = toolBin(buildToolsDir, 'apksigner');

  // Clean build dir and stage assets + launcher icons
  fs.rmSync(BUILD_DIR, { recursive: true, force: true });
  ensureDir(BUILD_DIR);
  ensureDir(DIST_DIR);

  const assetsDir = path.join(APP_MAIN, 'assets');
  ensureDir(assetsDir);
  fs.copyFileSync(standaloneHtml, path.join(assetsDir, 'index.html'));

  const mipmapXxxhdpi = path.join(APP_MAIN, 'res', 'mipmap-xxxhdpi');
  const mipmapXxhdpi = path.join(APP_MAIN, 'res', 'mipmap-xxhdpi');
  ensureDir(mipmapXxxhdpi);
  ensureDir(mipmapXxhdpi);
  if (fs.existsSync(path.join(ROOT, 'icon-512.png'))) {
    fs.copyFileSync(path.join(ROOT, 'icon-512.png'), path.join(mipmapXxxhdpi, 'ic_launcher.png'));
  }
  if (fs.existsSync(path.join(ROOT, 'icon-192.png'))) {
    fs.copyFileSync(path.join(ROOT, 'icon-192.png'), path.join(mipmapXxhdpi, 'ic_launcher.png'));
  }

  const compiledResZip = 'build/res.zip';
  const genSrcDir = 'build/gen';
  const classesDir = 'build/classes';
  const dexDir = 'build/dex';
  ensureDir(path.join(ANDROID_DIR, genSrcDir));
  ensureDir(path.join(ANDROID_DIR, classesDir));
  ensureDir(path.join(ANDROID_DIR, dexDir));

  // 1. Compile Android resources with aapt2 (relative paths avoid Win32 non-ASCII path quirks)
  runTool(aapt2, ['compile', '--dir', 'app/src/main/res', '-o', compiledResZip], ANDROID_DIR);

  // 2. Link resources + assets into base unsigned APK
  const unalignedApk = 'build/app-unaligned.apk';
  runTool(aapt2, [
    'link',
    '-o', unalignedApk,
    '-I', androidJar,
    '--manifest', 'app/src/main/AndroidManifest.xml',
    '-A', 'app/src/main/assets',
    '--java', genSrcDir,
    '--auto-add-overlay',
    compiledResZip
  ], ANDROID_DIR);

  // 3. Compile Java sources (R.java + MainActivity.java) targeting Java 11 bytecode
  const rJava = 'build/gen/io/github/cs22study/luckyslot/R.java';
  const mainJava = 'app/src/main/java/io/github/cs22study/luckyslot/MainActivity.java';
  runTool('javac', [
    '--release', '11',
    '-encoding', 'UTF-8',
    '-classpath', androidJar,
    '-d', classesDir,
    rJava,
    mainJava
  ], ANDROID_DIR);

  // 4. Convert .class files to classes.dex using d8
  const classFiles = [];
  function collectClasses(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) collectClasses(full);
      else if (ent.name.endsWith('.class')) classFiles.push(path.relative(ANDROID_DIR, full));
    }
  }
  collectClasses(path.join(ANDROID_DIR, classesDir));
  runTool(d8, ['--min-api', '24', '--lib', androidJar, '--output', dexDir, ...classFiles], ANDROID_DIR);

  // 5. Add classes.dex into unaligned APK
  if (process.platform === 'win32') {
    runTool('jar', ['uf', unalignedApk, '-C', dexDir, 'classes.dex'], ANDROID_DIR);
  } else {
    runTool('zip', ['-j', unalignedApk, 'build/dex/classes.dex'], ANDROID_DIR);
  }

  // 6. Zipalign APK
  const alignedApk = 'build/app-aligned.apk';
  runTool(zipalign, ['-f', '-p', '4', unalignedApk, alignedApk], ANDROID_DIR);

  // 7. Sign APK using ephemeral or provided keystore (zero hardcoded secret in repo)
  const keystorePath = process.env.ANDROID_KEYSTORE_PATH || 'build/ephemeral-release.jks';
  const keystoreAbs = path.resolve(ANDROID_DIR, keystorePath);
  const keystorePass = process.env.ANDROID_KEYSTORE_PASS || crypto.randomBytes(16).toString('hex');
  const keyAlias = process.env.ANDROID_KEY_ALIAS || 'luckyslot';

  if (!fs.existsSync(keystoreAbs)) {
    runTool('keytool', [
      '-genkeypair',
      '-v',
      '-keystore', keystorePath,
      '-alias', keyAlias,
      '-keyalg', 'RSA',
      '-keysize', '2048',
      '-validity', '3650',
      '-storepass', keystorePass,
      '-keypass', keystorePass,
      '-dname', 'CN=LuckySlotApp, OU=Education, O=cs22study, L=Taipei, ST=TW, C=TW'
    ], ANDROID_DIR);
  }

  const outApkRel = 'dist/LuckySlotApp-Android.apk';
  runTool(apksigner, [
    'sign',
    '--v1-signing-enabled', 'true',
    '--v2-signing-enabled', 'true',
    '--v3-signing-enabled', 'true',
    '--ks', keystorePath,
    '--ks-key-alias', keyAlias,
    '--ks-pass', 'pass:' + keystorePass,
    '--key-pass', 'pass:' + keystorePass,
    '--out', outApkRel,
    alignedApk
  ], ANDROID_DIR);

  // 8. Verify APK signature cleanly
  runTool(apksigner, ['verify', '--verbose', outApkRel], ANDROID_DIR);

  const sizeKb = Math.round(fs.statSync(OUT_APK).size / 1024);
  console.log(`Built & verified Android APK: ${OUT_APK} (${sizeKb} KB)`);
}

if (require.main === module) {
  main();
}

module.exports = { main };
