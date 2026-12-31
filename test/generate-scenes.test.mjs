// 独自シーンの取り込み（docker/scripts/generate-scenes.mjs）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { makeProject, run } from './helpers.mjs';

const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const out = (root, ...p) => path.join(root, 'remotion/src/scenes', ...p);

test('大文字で始まる .tsx を登録し、作業フォルダ側が共有より優先される', async (t) => {
  const root = makeProject(t, {
    'scenes/.gitkeep': '',
    'scenes/Title.tsx': 'shared',
    'scenes/Shared.tsx': 'shared-only',
    'works/a/scenes/Title.tsx': 'local',
    'works/a/scenes/utils.ts': 'helper',
    'works/a/scenes/lib/Part.tsx': 'part',
  });
  const result = await run('generate-scenes.mjs', [root, 'works/a']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(out(root, 'Title.tsx')), 'local');
  assert.equal(read(out(root, 'lib/Part.tsx')), 'part');
  const index = read(out(root, 'index.ts'));
  assert.match(index, /from '\.\/Title'/);
  assert.match(index, /'Shared':/);
  assert.doesNotMatch(index, /utils|Part/);
});

test('前に取り込んだシーンは残さない', async (t) => {
  const root = makeProject(t, {
    'remotion/src/scenes/Old.tsx': 'old',
    'works/a/video.config.json': '{}',
  });
  const result = await run('generate-scenes.mjs', [root, 'works/a']);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!fs.existsSync(out(root, 'Old.tsx')));
  assert.match(read(out(root, 'index.ts')), /export const scenes/);
});
