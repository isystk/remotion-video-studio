// 台本から音声と表示秒数を作る（docker/scripts/narrate.mjs）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { test } from 'node:test';
import { baseConfig, makeProject, run } from './helpers.mjs';

// 16bit モノラル 1000Hz の無音。seconds 秒分
function wav(seconds) {
  const data = Math.round(seconds * 2000);
  const b = Buffer.alloc(44 + data);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + data, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(1000, 24);
  b.writeUInt32LE(2000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(data, 40);
  return b;
}

// 台詞の文字数 × 0.5 秒の音声を返す
async function fakeVoicevox(t) {
  const requests = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', () => {
      if (url.pathname === '/audio_query') {
        const text = url.searchParams.get('text');
        requests.push({ text, speaker: url.searchParams.get('speaker') });
        res.end(JSON.stringify({ text }));
      } else {
        res.end(wav(JSON.parse(body).text.length * 0.5));
      }
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return { url: `http://127.0.0.1:${server.address().port}`, requests };
}

const narrate = async (t, config, files = {}) => {
  const vv = await fakeVoicevox(t);
  const root = makeProject(t, { 'works/a/video.config.json': config, ...files });
  const work = path.join(root, 'works/a');
  const result = await run('narrate.mjs', [work], { VOICEVOX_URL: vv.url });
  const saved = JSON.parse(fs.readFileSync(path.join(work, 'video.config.json'), 'utf8'));
  return { result, saved, work, requests: vv.requests };
};

test('音声を作り、音声・字幕・エンドカード・全体の秒数を書き込む', async (t) => {
  const { result, saved, work, requests } = await narrate(t, {
    ...baseConfig,
    durationSec: 10,
    endcard: { startSec: 8, mainText: '終' },
    narration: {
      speaker: 3,
      gapSec: 0.5,
      lines: [{ text: 'ああ', subtitle: '字幕\n一' }, { text: 'いいいい', speaker: 8 }, { text: 'う', subtitle: '' }],
    },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(requests.map((r) => r.speaker), ['3', '8', '3']);
  assert.ok(fs.existsSync(path.join(work, 'audio/narration_03.wav')));
  assert.deepEqual(saved.audioTracks, [
    { path: 'current/audio/narration_01.wav', startSec: 0 },
    { path: 'current/audio/narration_02.wav', startSec: 1.5 },
    { path: 'current/audio/narration_03.wav', startSec: 4 },
  ]);
  assert.deepEqual(saved.subtitles, [
    { startSec: 0, endSec: 1, text: '字幕\n一', auto: true },
    { startSec: 1.5, endSec: 3.5, text: 'いいいい', auto: true },
  ]);
  assert.equal(saved.endcard.startSec, 5);
  assert.equal(saved.durationSec, 7); // エンドカードの長さ 2 秒は変えない
});

test('手で書いた音声と字幕は残し、作り直しで古い分は置き換える', async (t) => {
  const manualTrack = { path: 'current/audio/se.wav', startSec: 1 };
  const manualSub = { startSec: 1, endSec: 2, text: '手書き' };
  const { result, saved, work } = await narrate(
    t,
    {
      ...baseConfig,
      audioTracks: [manualTrack, { path: 'current/audio/narration_09.wav', startSec: 0 }],
      subtitles: [manualSub, { startSec: 0, endSec: 1, text: '古い', auto: true }],
      narration: { lines: [{ text: 'ああ' }] },
    },
    { 'works/a/audio/narration_09.wav': 'old', 'works/a/audio/se.wav': 'se' },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(saved.audioTracks, [manualTrack, { path: 'current/audio/narration_01.wav', startSec: 0 }]);
  assert.deepEqual(saved.subtitles.map((s) => s.text), ['手書き', 'ああ']);
  assert.ok(!fs.existsSync(path.join(work, 'audio/narration_09.wav')));
  assert.equal(saved.durationSec, 1.5); // エンドカードが無ければ、最後の音声の 0.5 秒後で終わる
});

test('narration が無ければ、何も変えずに失敗する', async (t) => {
  const { result, saved } = await narrate(t, baseConfig);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /narration/);
  assert.deepEqual(saved, baseConfig);
});
