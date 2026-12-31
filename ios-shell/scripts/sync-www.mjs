// 把仓库根的栖前端同步进 ios-shell/www（构建时跑，www 不进仓库）
import { cpSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const shellDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(shellDir, '..');
const www = join(shellDir, 'www');

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });

// 必需：主页面 + 脉页（iframe 相对路径）+ World 场景图 + 图标/清单/开屏图
const files = ['index.html', 'pulse-sea.html', 'starlit-tree.html', 'world-villa.html', 'world-places.html', 'version.txt', 'manifest.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'splash.jpg', 'splash-hero.webp'];
let n = 0;
for (const f of files) {
  if (!existsSync(join(root, f))) { console.error('缺文件:', f); process.exit(1); }
  cpSync(join(root, f), join(www, f)); n++;
}
for (const f of readdirSync(root)) {
  if (/^wz-.*\.webp$/.test(f)) { cpSync(join(root, f), join(www, f)); n++; }
}
console.log(`www 同步完成：${n} 个文件`);
