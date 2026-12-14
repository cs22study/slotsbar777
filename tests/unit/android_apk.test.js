'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');

test('Android WebView project files exist and signed APK is built and non-empty', () => {
  const manifestPath = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  const activityPath = path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'io', 'github', 'cs22study', 'luckyslot', 'MainActivity.java');
  const apkPath = path.join(ROOT, 'android', 'dist', 'LuckySlotApp-Android.apk');

  assert.equal(fs.existsSync(manifestPath), true, 'AndroidManifest.xml should exist');
  assert.equal(fs.existsSync(activityPath), true, 'MainActivity.java should exist');
  assert.equal(fs.existsSync(apkPath), true, 'Built APK should exist at android/dist/LuckySlotApp-Android.apk');

  const apkBuf = fs.readFileSync(apkPath);
  assert.ok(apkBuf.length > 500 * 1024, 'APK should bundle full index.html (>500KB), got ' + apkBuf.length);
  // Standard ZIP/APK magic header PK\x03\x04
  assert.equal(apkBuf[0], 0x50);
  assert.equal(apkBuf[1], 0x4b);
  assert.equal(apkBuf[2], 0x03);
  assert.equal(apkBuf[3], 0x04);

  const manifest = fs.readFileSync(manifestPath, 'utf8');
  assert.ok(manifest.includes('io.github.cs22study.luckyslot'));
  assert.ok(manifest.includes('android:minSdkVersion="24"'));
});
