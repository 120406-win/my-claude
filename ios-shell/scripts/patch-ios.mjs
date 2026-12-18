// cap add ios 之后跑：换星空小猫图标 + 补权限说明 + HealthKit entitlements
// （CI 现场 cap add 生成工程，本脚本必须可复现：只改生成文件、不依赖本机状态）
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
  NSLocationWhenInUseUsageDescription: '让夏辞知道你大概在哪座城市',
  NSHealthShareUsageDescription: '让夏辞知道你今天走了多少步、睡得好不好',
  NSCalendarsUsageDescription: '让夏辞看你接下来的安排，也能帮你记日程',
  NSCalendarsFullAccessUsageDescription: '让夏辞看你接下来的安排，也能帮你记日程',
  NSCalendarsWriteOnlyAccessUsageDescription: '让夏辞帮你把事情记进日历',
  NSRemindersUsageDescription: '让夏辞帮你记提醒事项',
  NSRemindersFullAccessUsageDescription: '让夏辞帮你记提醒事项',
  NSContactsUsageDescription: '让夏辞帮你找联系人',
};
for (const [k, v] of Object.entries(perms)) {
  if (!plist.includes(`<key>${k}</key>`)) {
    plist = plist.replace(/<\/dict>\s*<\/plist>/, `\t<key>${k}</key>\n\t<string>${v}</string>\n</dict>\n</plist>`);
  }
}
writeFileSync(plistPath, plist);

// HealthKit：entitlements 文件 + 工程引用（Debug/Release 两处 INFOPLIST_FILE 后各加一行）
writeFileSync(join(appDir, 'App.entitlements'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>com.apple.developer.healthkit</key>
\t<true/>
\t<key>com.apple.developer.healthkit.background-delivery</key>
\t<true/>
</dict>
</plist>
`);
const pbxPath = join(shellDir, 'ios/App/App.xcodeproj/project.pbxproj');
let pbx = readFileSync(pbxPath, 'utf8');
if (!pbx.includes('CODE_SIGN_ENTITLEMENTS')) {
  pbx = pbx.replaceAll('INFOPLIST_FILE = App/Info.plist;',
    'CODE_SIGN_ENTITLEMENTS = App/App.entitlements;\n\t\t\t\tINFOPLIST_FILE = App/Info.plist;');
  writeFileSync(pbxPath, pbx);
}
console.log('图标、权限说明与 HealthKit entitlements 已写入');
