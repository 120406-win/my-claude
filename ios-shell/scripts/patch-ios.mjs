// cap add ios 之后跑：换星空小猫图标 + 补权限说明（相机/相册/麦克风，聊天发图与语音要用）
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const shellDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const appDir = join(shellDir, 'ios/App/App');

cpSync(join(shellDir, 'resources/icon.png'),
  join(appDir, 'Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'));

const plistPath = join(appDir, 'Info.plist');
let plist = readFileSync(plistPath, 'utf8');
const perms = {
  NSCameraUsageDescription: '拍照发给 Zephyr',
  NSPhotoLibraryUsageDescription: '选照片发给 Zephyr',
  NSMicrophoneUsageDescription: '语音输入和通话',
};
for (const [k, v] of Object.entries(perms)) {
  if (!plist.includes(`<key>${k}</key>`)) {
    plist = plist.replace(/<\/dict>\s*<\/plist>/, `\t<key>${k}</key>\n\t<string>${v}</string>\n</dict>\n</plist>`);
  }
}
writeFileSync(plistPath, plist);
console.log('图标与权限说明已写入');
