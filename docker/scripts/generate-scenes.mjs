#!/usr/bin/env node
// 共有の scenes/ と作業フォルダの scenes/ を remotion/src/scenes/ に取り込み、一覧を作る
// 使い方: node generate-scenes.mjs <プロジェクトのルート> [作業フォルダ]
import fs from 'node:fs';
import path from 'node:path';
import { sceneNames } from './lib.mjs';

const [root, work] = process.argv.slice(2);
const out = path.join(root, 'remotion/src/scenes');
const sources = [path.join(root, 'scenes'), work && path.resolve(root, work, 'scenes')].filter(
  (d) => d && fs.existsSync(d),
);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
// 後からコピーする作業フォルダ側が、同じ名前の共有シーンを上書きする
for (const dir of sources) {
  fs.cpSync(dir, out, { recursive: true, filter: (f) => path.basename(f) !== '.gitkeep' });
}

const names = sceneNames(out).sort();
const duplicated = names.find((n, i) => names[i - 1] === n);
if (duplicated) {
  console.error(`同じ名前のシーンが .tsx と .jsx の両方にあります: ${duplicated}`);
  process.exit(1);
}

fs.writeFileSync(
  path.join(out, 'index.ts'),
  [
    '// 自動生成（make copy-assets）。手で編集しないでください',
    "import type React from 'react';",
    ...names.map((n, i) => `import Scene${i} from './${n}';`),
    '',
    'export const scenes: Record<string, React.ComponentType<any>> = {',
    ...names.map((n, i) => `  '${n}': Scene${i},`),
    '};',
    '',
  ].join('\n'),
);
console.log(`独自シーンを取り込みました（${names.length} 件）`);
