// init コマンドのテスト。実際に npm pack した公開物を展開して確かめる。
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
// 公開用に足したファイル。展開先には含めない
const PACKAGING = /^(package\.json|bin\/|test\/)/;

let tmp;
let pkg;

const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const listFiles = (dir) =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() || e.isSymbolicLink())
    .map((e) => path.relative(dir, path.join(e.parentPath, e.name)))
    .sort();
const cli = (...args) =>
  spawnSync(process.execPath, [path.join(pkg, 'bin/remotion-video-studio.mjs'), ...args], {
    cwd: tmp,
    encoding: 'utf8',
  });

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rvs-'));
  execFileSync('npm', ['pack', '--pack-destination', tmp], { cwd: root, stdio: 'ignore' });
  const tgz = fs.readdirSync(tmp).find((f) => f.endsWith('.tgz'));
  execFileSync('tar', ['-xzf', path.join(tmp, tgz), '-C', tmp]);
  pkg = path.join(tmp, 'package');
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('展開先は Git 管理のテンプレートと同じ内容になる', () => {
  const result = cli('init', 'studio');
  assert.equal(result.status, 0, result.stderr);
  const expected = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\n')
    .filter((f) => f && !PACKAGING.test(f))
    .sort();
  const dest = path.join(tmp, 'studio');
  assert.deepEqual(listFiles(dest), expected);
  for (const file of expected) assert.equal(read(dest, file), read(root, file), file);
  for (const link of ['AGENTS.md', 'GEMINI.md']) assert.equal(fs.readlinkSync(path.join(dest, link)), 'CLAUDE.md');
});

test('空でないフォルダには展開せず、中身を変えない', () => {
  const dest = path.join(tmp, 'used');
  fs.mkdirSync(dest);
  fs.writeFileSync(path.join(dest, 'Makefile'), 'mine');
  const result = cli('init', 'used');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /空ではありません/);
  assert.deepEqual(listFiles(dest), ['Makefile']);
  assert.equal(read(dest, 'Makefile'), 'mine');
});

test('空のフォルダには展開できる', () => {
  fs.mkdirSync(path.join(tmp, 'empty'));
  assert.equal(cli('init', 'empty').status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'empty', 'Makefile')));
});

test('引数が足りないときと不明なコマンドは失敗する', () => {
  assert.equal(cli('init').status, 1);
  assert.equal(cli('unknown').status, 1);
});

test('--version は package.json の版を表示する', () => {
  assert.equal(cli('--version').stdout.trim(), JSON.parse(read(root, 'package.json')).version);
});
