// テストで使う一時プロジェクトの作成と、スクリプトの実行
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = fileURLToPath(new URL('../docker/scripts/', import.meta.url));

export const baseConfig = {
  id: 'Sample',
  fps: 30,
  width: 1080,
  height: 1920,
  durationSec: 8,
};

/** files は { 相対パス: 文字列 | オブジェクト(JSON) } */
export function makeProject(t, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rvs-project-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const isText = typeof content === 'string' || Buffer.isBuffer(content);
    fs.writeFileSync(file, isText ? content : JSON.stringify(content));
  }
  return root;
}

// narrate のテストは同じプロセスで偽の VOICEVOX を動かすため、非同期で実行する
export function run(script, args = [], env = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(scripts, script), ...args], {
      env: { ...process.env, ...env },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}
