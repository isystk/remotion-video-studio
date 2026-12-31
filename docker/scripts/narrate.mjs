#!/usr/bin/env node
// video.config.json の narration から音声を作り、表示秒数を書き込む
// 使い方: node narrate.mjs <作業フォルダ>
import fs from 'node:fs';
import path from 'node:path';
import { readConfig } from './lib.mjs';

const BASE = process.env.VOICEVOX_URL ?? 'http://voicevox:50021';
const WAIT_SEC = Number(process.env.VOICEVOX_WAIT_SEC ?? 60);
const TRACK = /^narration_\d+\.wav$/;

const workDir = path.resolve(process.argv[2]);
const configFile = path.join(workDir, 'video.config.json');
const config = readConfig(configFile);
const narration = config.narration;

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!narration?.lines?.length || narration.lines.some((l) => !l.text)) {
  fail(`narration.lines に、text を持つ台詞を 1 件以上書いてください: ${configFile}`);
}

async function post(url, init) {
  // VOICEVOX は起動直後に接続できないので、少し待つ
  const deadline = Date.now() + WAIT_SEC * 1000;
  for (;;) {
    try {
      const res = await fetch(url, { method: 'POST', ...init });
      if (!res.ok) fail(`VOICEVOX がエラーを返しました（${res.status}）: ${await res.text()}`);
      return res;
    } catch (e) {
      if (Date.now() > deadline) fail(`VOICEVOX に接続できません: ${BASE}（${e.cause?.message ?? e.message}）`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function synthesize(text, speaker) {
  const query = await post(`${BASE}/audio_query?${new URLSearchParams({ speaker, text })}`);
  const res = await post(`${BASE}/synthesis?${new URLSearchParams({ speaker })}`, {
    headers: { 'Content-Type': 'application/json' },
    body: await query.text(),
  });
  return Buffer.from(await res.arrayBuffer());
}

function wavSeconds(wav) {
  let byteRate = 0;
  for (let i = 12; i + 8 <= wav.length; ) {
    const id = wav.toString('latin1', i, i + 4);
    const size = wav.readUInt32LE(i + 4);
    if (id === 'fmt ') byteRate = wav.readUInt32LE(i + 16);
    if (id === 'data' && byteRate) return size / byteRate;
    i += 8 + size + (size % 2);
  }
  fail('VOICEVOX の応答が WAV ではありません');
}

// 途中で失敗しても前の音声が残るように、すべて作ってから書き込む
const lines = [];
for (const line of narration.lines) {
  const speaker = line.speaker ?? narration.speaker ?? process.env.SPEAKER ?? 1;
  lines.push({ ...line, wav: await synthesize(line.text, speaker) });
}

const audioDir = path.join(workDir, 'audio');
fs.mkdirSync(audioDir, { recursive: true });
for (const f of fs.readdirSync(audioDir)) if (TRACK.test(f)) fs.rmSync(path.join(audioDir, f));

const round = (s) => Math.round(s * 1000) / 1000;
const gap = narration.gapSec ?? 0.3;
const tracks = [];
const subtitles = [];
let next = narration.startSec ?? 0;
let end = next;
lines.forEach(({ text, subtitle = text, wav }, i) => {
  const name = `narration_${String(i + 1).padStart(2, '0')}.wav`;
  fs.writeFileSync(path.join(audioDir, name), wav);
  const startSec = round(next);
  end = round(next + wavSeconds(wav));
  tracks.push({ path: `current/audio/${name}`, startSec });
  if (subtitle) subtitles.push({ startSec, endSec: end, text: subtitle, auto: true });
  next = end + gap;
});

// 手で書いた音声と字幕は残し、前回作った分だけを置き換える
const isGenerated = (t) => TRACK.test(path.basename(t.path ?? ''));
config.audioTracks = [...(config.audioTracks ?? []).filter((t) => !isGenerated(t)), ...tracks];
config.subtitles = [...(config.subtitles ?? []).filter((s) => !s.auto), ...subtitles];

if (config.endcard) {
  const length = config.durationSec - config.endcard.startSec;
  config.endcard.startSec = round(next);
  config.durationSec = round(next + (length > 0 ? length : 3));
} else {
  config.durationSec = round(end + 0.5);
}

fs.writeFileSync(configFile, `${JSON.stringify(config, null, 2)}\n`);
console.log(`音声 ${tracks.length} 件を作りました。動画の長さは ${config.durationSec} 秒です`);
for (const [i, layer] of (config.layers ?? []).entries()) {
  if (layer.endSec > config.durationSec) console.log(`確認: layers[${i}].endSec が動画の長さを超えています`);
}
