#!/usr/bin/env node
// video.config.json の誤りと素材の置き忘れを、描画の前にまとめて表示する
// 使い方: node validate-config.mjs <プロジェクトのルート> <作業フォルダ>
import fs from 'node:fs';
import path from 'node:path';
import { readConfig, sceneNames } from './lib.mjs';

const [root, work] = process.argv.slice(2);
const workDir = path.resolve(root, work);
const configFile = path.join(workDir, 'video.config.json');
const config = readConfig(configFile);
const errors = [];
const warnings = [];

const KEYS = [
  'id', 'fps', 'width', 'height', 'durationSec', 'bgm', 'layers', 'audioTracks',
  'subtitles', 'endcard', 'logoMini', 'persistentDisclaimer', 'narration',
];
for (const key of Object.keys(config)) {
  if (!KEYS.includes(key)) warnings.push(`知らない項目です（書き間違いではありませんか）: ${key}`);
}

const positive = (v) => typeof v === 'number' && v > 0;
if (!/^[a-zA-Z0-9\u4E00-\u9FFF-]+$/.test(config.id ?? '')) {
  errors.push(`id は英数字・漢字・ハイフンだけで指定してください（_ や空白は使えません）: ${config.id}`);
}
for (const key of ['fps', 'durationSec']) {
  if (!positive(config[key])) errors.push(`${key} は 0 より大きい数値で指定してください`);
}
for (const key of ['width', 'height']) {
  // H.264 は奇数の解像度を書き出せない
  if (!positive(config[key]) || config[key] % 2 !== 0) errors.push(`${key} は偶数の数値で指定してください: ${config[key]}`);
}

// current/<種類>/<ファイル名> は、copy-assets が取り込む前の場所を確かめる
const SOURCES = {
  audio: path.join(workDir, 'audio'),
  assets: path.join(workDir, 'assets'),
  bgm: path.join(root, 'assets/bgm'),
  clips: path.join(root, 'assets/clips'),
  images: path.join(root, 'assets/images'),
};

function checkPath(value, where) {
  if (typeof value !== 'string' || !value) return errors.push(`${where} がありません`);
  let file = path.join(root, 'remotion/public', value);
  if (value.startsWith('current/')) {
    const [, kind, name, ...rest] = value.split('/');
    if (!Object.hasOwn(SOURCES, kind) || !name || rest.length > 0) {
      return errors.push(`${where} は current/{${Object.keys(SOURCES).join('|')}}/ファイル名 で指定してください: ${value}`);
    }
    file = path.join(SOURCES[kind], name);
  }
  if (!fs.existsSync(file)) errors.push(`${where} の素材がありません: ${value}（${path.relative(root, file)}）`);
}

function list(value, where) {
  if (value === undefined) return [];
  if (Array.isArray(value)) return value.map((v, i) => [v ?? {}, `${where}[${i}]`]);
  errors.push(`${where} は配列で指定してください`);
  return [];
}

function checkRange(item, where) {
  const { startSec, endSec } = item;
  if (!(typeof startSec === 'number' && startSec >= 0 && typeof endSec === 'number' && endSec > startSec)) {
    errors.push(`${where} は 0 <= startSec < endSec で指定してください`);
  } else if (endSec > config.durationSec) {
    warnings.push(`${where}.endSec が durationSec を超えています`);
  }
}

const scenes = [...sceneNames(path.join(root, 'scenes')), ...sceneNames(path.join(workDir, 'scenes'))];
for (const [layer, where] of list(config.layers, 'layers')) {
  checkRange(layer, where);
  if (layer.type === 'video' || layer.type === 'image') checkPath(layer.path, `${where}.path`);
  else if (layer.type === 'scene') {
    if (!scenes.includes(layer.name)) {
      errors.push(`${where} の独自シーンがありません: ${layer.name}（scenes/ か ${path.relative(root, workDir)}/scenes/ に ${layer.name}.tsx を置いてください）`);
    }
  } else errors.push(`${where}.type は video / image / scene のいずれかです: ${layer.type}`);
}

for (const [track, where] of list(config.audioTracks, 'audioTracks')) {
  if (!(typeof track.startSec === 'number' && track.startSec >= 0)) errors.push(`${where}.startSec は 0 以上の数値で指定してください`);
  checkPath(track.path, `${where}.path`);
}

for (const [subtitle, where] of list(config.subtitles, 'subtitles')) {
  checkRange(subtitle, where);
  if (typeof subtitle.text !== 'string') errors.push(`${where}.text がありません`);
}

if (config.bgm) checkPath(config.bgm.path, 'bgm.path');

if (config.endcard) {
  const { startSec, logoPath } = config.endcard;
  if (!(typeof startSec === 'number' && startSec >= 0 && startSec < config.durationSec)) {
    errors.push('endcard.startSec は 0 以上で、durationSec より小さくしてください');
  }
  if (logoPath) checkPath(logoPath, 'endcard.logoPath');
}

if (config.logoMini) {
  const ranges = list(config.logoMini.ranges, 'logoMini.ranges');
  for (const [range, where] of ranges) checkRange(range, where);
  if (ranges.length > 0) checkPath(config.logoMini.path, 'logoMini.path');
}

for (const w of warnings) console.error(`警告: ${w}`);
if (errors.length > 0) {
  console.error(`${configFile} に問題があります:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
