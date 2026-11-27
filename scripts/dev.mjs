import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const children = [];

function start(command, args) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: 'inherit',
  });
  children.push(child);
  child.on('exit', (code) => {
    if (code && code !== 0) {
      children.forEach((other) => other.kill());
      process.exit(code);
    }
  });
  return child;
}

start(process.execPath, ['server/index.mjs']);
start(process.execPath, [viteBin]);

const stop = () => {
  children.forEach((child) => child.kill());
  process.exit(0);
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
