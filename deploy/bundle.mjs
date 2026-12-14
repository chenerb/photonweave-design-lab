// Limit the release to the tracked static site, including binary downloads.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export function bundle(sha) {
  const list = execFileSync('git', ['ls-tree', '-rz', sha, 'dist']).toString().split('\0').filter(Boolean);
  const files = Object.create(null);
  for (const entry of list) {
    const [meta, path] = entry.split('\t');
    const [mode, type, oid] = meta.split(' ');
    if (type !== 'blob' || !['100644','100755'].includes(mode)) throw Error('Unsupported asset: '+path);
    const key = path.slice(5);
    if (key.startsWith('server/') || key.split('/').some(v=>v.startsWith('.'))) continue;
    files[key] = execFileSync('git',['cat-file','blob',oid],{maxBuffer:20*1024*1024}).toString('base64');
  }
  if (!files['index.html']) throw Error('Missing dist/index.html');
  return JSON.stringify(files);
}
export const digest = data => createHash('sha256').update(data).digest('hex');
