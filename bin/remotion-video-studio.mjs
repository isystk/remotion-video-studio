#!/usr/bin/env node
// テンプレート一式を指定したフォルダへコピーする
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const USAGE = `使い方:
  remotion-video-studio init <フォルダ>   テンプレートを展開する（空か未作成のフォルダ）
  remotion-video-studio --version`;

const ENTRIES = [
  'CHANGELOG.md',
  'CLAUDE.md',
  'LICENSE',
  'Makefile',
  'README.md',
  'assets',
  'docker',
  'docs',
  'examples',
  'remotion',
  'scenes',
];

function fail(message) {
  console.error(message);
  process.exit(1);
}

function init(target) {
  const dest = path.resolve(target);
  // 利用者のファイルを上書きしないよう、中身があれば何もしない
  if (fs.existsSync(dest) && (!fs.statSync(dest).isDirectory() || fs.readdirSync(dest).length > 0)) {
    fail(`展開先が空ではありません: ${dest}`);
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of ENTRIES) {
    fs.cpSync(path.join(root, entry), path.join(dest, entry), { recursive: true });
  }
  // npm は公開物から .gitignore を除くため、雛形から作る
  for (const [name, to] of [
    ['root', '.gitignore'],
    ['remotion', 'remotion/.gitignore'],
  ]) {
    fs.copyFileSync(path.join(root, 'bin/gitignore', name), path.join(dest, to));
  }
  // npm はシンボリックリンクも公開物に含めない
  for (const name of ['AGENTS.md', 'GEMINI.md']) fs.symlinkSync('CLAUDE.md', path.join(dest, name));
  console.log(`展開しました: ${dest}\n次の手順: cd ${target} && make up`);
}

const [command, target, ...rest] = process.argv.slice(2);
if (command === '--version') console.log(version);
else if (command === '--help') console.log(USAGE);
else if (command === 'init' && target && rest.length === 0) init(target);
else fail(USAGE);
