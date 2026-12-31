// コンテナ内のスクリプトで共有する処理
import fs from 'node:fs';
import path from 'node:path';

// 独自シーンは、大文字で始まる .tsx / .jsx。それ以外は補助ファイルとして扱う
const SCENE_FILE = /^([A-Z][A-Za-z0-9]*)\.(tsx|jsx)$/;

export const sceneNames = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .map((f) => f.match(SCENE_FILE)?.[1])
        .filter(Boolean)
    : [];

export function readConfig(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.error(`読み込めません: ${file}\n  ${e.message}`);
    process.exit(1);
  }
}
