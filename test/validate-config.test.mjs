// video.config.json の検査（docker/scripts/validate-config.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseConfig, makeProject, run } from './helpers.mjs';

const validate = (t, config, files = {}) => {
  const root = makeProject(t, { 'works/a/video.config.json': config, ...files });
  return run('validate-config.mjs', [root, 'works/a']);
};

test('必須の 5 項目だけの設定は通る', async (t) => {
  const result = await validate(t, baseConfig);
  assert.equal(result.status, 0, result.stderr);
});

test('素材がそろっていれば通る', async (t) => {
  const result = await validate(
    t,
    {
      ...baseConfig,
      bgm: { path: 'current/bgm/a.mp3' },
      layers: [{ type: 'video', path: 'current/clips/c.mp4', startSec: 0, endSec: 8 }],
      audioTracks: [{ path: 'current/audio/n.wav', startSec: 0 }],
      logoMini: { path: 'current/images/l.png', ranges: [{ startSec: 0, endSec: 1 }] },
      endcard: { startSec: 6, logoPath: 'current/assets/e.png' },
    },
    {
      'assets/bgm/a.mp3': '',
      'assets/clips/c.mp4': '',
      'assets/images/l.png': '',
      'works/a/audio/n.wav': '',
      'works/a/assets/e.png': '',
    },
  );
  assert.equal(result.status, 0, result.stderr);
});

test('問題はまとめて表示して失敗する', async (t) => {
  const result = await validate(t, {
    ...baseConfig,
    id: 'bad_id',
    width: 1081,
    layers: [
      { type: 'image', path: 'current/assets/none.png', startSec: 0, endSec: 2 },
      { type: 'video', path: 'current/clips/none.mp4', startSec: 3, endSec: 3 },
      { type: 'movie', startSec: 0, endSec: 1 },
    ],
    audioTracks: [{ path: 'current/audio/sub/n.wav', startSec: 0 }],
    subtitles: [{ startSec: 0, endSec: 1 }],
    endcard: { startSec: 8 },
  });
  assert.equal(result.status, 1);
  for (const pattern of [
    /id/,
    /width/,
    /current\/assets\/none\.png/,
    /layers\[1\].*endSec/,
    /layers\[2\].*type/,
    /current\/audio\/sub\/n\.wav/,
    /subtitles\[0\].*text/,
    /endcard\.startSec/,
  ]) {
    assert.match(result.stderr, pattern);
  }
});

test('JSON の書き間違いは、ファイル名を示して失敗する', async (t) => {
  const result = await validate(t, '{ "id": ');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /video\.config\.json/);
});

test('項目名の書き間違いは警告して通す', async (t) => {
  const result = await validate(t, { ...baseConfig, subtitle: [] });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /subtitle/);
});

test('独自シーンは作業フォルダと共有の scenes/ から探し、無ければ失敗する', async (t) => {
  const layer = (name) => ({ type: 'scene', name, startSec: 0, endSec: 1 });
  const ok = await validate(
    t,
    { ...baseConfig, layers: [layer('Local'), layer('Shared')] },
    { 'works/a/scenes/Local.tsx': '', 'scenes/Shared.tsx': '' },
  );
  assert.equal(ok.status, 0, ok.stderr);
  const ng = await validate(t, { ...baseConfig, layers: [layer('Missing')] });
  assert.equal(ng.status, 1);
  assert.match(ng.stderr, /Missing/);
});

const live2dFiles = {
  'assets/live2d/live2dcubismcore.min.js': '',
  'assets/live2d/sample/sample.model3.json': '{}',
  'assets/live2d/sample/smile.exp3.json': '{}',
  'assets/live2d/sample/surprised.exp3.json': '{}',
  'works/a/audio/n.wav': '',
};

test('live2d レイヤーはモデル・表情・音声がそろっていれば通る', async (t) => {
  const result = await validate(
    t,
    {
      ...baseConfig,
      layers: [
        {
          type: 'live2d',
          model: 'sample',
          startSec: 0,
          endSec: 8,
          expr: 'smile',
          exprs: [{ startSec: 2, name: 'surprised' }, { startSec: 4, name: '' }],
          height: 900,
          align: 'right',
          offsetX: -100,
          offsetY: -40,
          moves: [{ startSec: 0, offsetX: -100, offsetY: -40, height: 800 }, { startSec: 2, offsetY: 0 }],
          flip: true,
          sway: true,
          params: { ParamAngleX: 15, ParamAngleY: -5 },
          audio: 'current/audio/n.wav',
          audioStartSec: 0,
        },
        {
          type: 'live2d',
          model: 'sample',
          startSec: 0,
          endSec: 8,
          expr: 'smile',
          audio: [{ path: 'current/audio/n.wav', startSec: 0 }, { path: 'current/audio/n.wav', startSec: 2 }],
        },
      ],
    },
    live2dFiles,
  );
  assert.equal(result.status, 0, result.stderr);
});

test('live2d のモデル・実行ファイル・表情・音声が欠けていれば失敗する', async (t) => {
  const result = await validate(
    t,
    {
      ...baseConfig,
      layers: [
        { type: 'live2d', model: 'missing', startSec: 0, endSec: 1 },
        { type: 'live2d', model: 'sample', startSec: 0, endSec: 1, expr: 'none', exprs: [{ startSec: 0, name: 'alsoNone' }], audio: 'current/audio/none.wav' },
        { type: 'live2d', model: 'sample', startSec: 0, endSec: 1, align: 'top' },
        { type: 'live2d', model: 'sample', startSec: 0, endSec: 1, audio: [{ path: 'current/audio/missing.wav', startSec: -1 }] },
        { type: 'live2d', model: 'sample', startSec: 0, endSec: 1, sway: 'yes', offsetX: 'x', offsetY: 'y' },
        { type: 'live2d', model: 'sample', startSec: 0, endSec: 1, params: { ParamAngleX: 'x' }, moves: 'x' },
        { type: 'live2d', model: 'sample', startSec: 0, endSec: 1, params: [], moves: [{ startSec: -1, height: 0, offsetY: 'y' }] },
      ],
    },
    {
      'assets/live2d/sample/sample.model3.json': '{}',
      'assets/live2d/sample/smile.exp3.json': '{}',
    },
  );
  assert.equal(result.status, 1);
  for (const pattern of [/live2dcubismcore\.min\.js/, /layers\[0\]\.model.*missing/, /layers\[1\]\.expr.*none/, /layers\[1\]\.exprs\[0\]\.name.*alsoNone/, /current\/audio\/none\.wav/, /layers\[2\]\.align/, /layers\[3\]\.audio\[0\]\.path.*missing\.wav/, /layers\[3\]\.audio\[0\]\.startSec/, /layers\[4\]\.offsetX/, /layers\[4\]\.offsetY/, /layers\[4\]\.sway/, /layers\[5\]\.params\.ParamAngleX/, /layers\[5\]\.moves は配列/, /layers\[6\]\.params は/, /layers\[6\]\.moves\[0\]\.startSec/, /layers\[6\]\.moves\[0\]\.offsetY/, /layers\[6\]\.moves\[0\]\.height/]) {
    assert.match(result.stderr, pattern);
  }
});
