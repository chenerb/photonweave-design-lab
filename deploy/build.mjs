import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { bundle } from './bundle.mjs';
const sha = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const key = readFileSync('deploy/release-key.sha256','utf8').trim();
if (!/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid release key fingerprint');
mkdirSync('dist/server',{recursive:true});
const worker = readFileSync('deploy/worker.mjs','utf8');
writeFileSync('dist/server/index.js', 'const bootstrap = '+bundle(sha)+';\nconst bootstrapSha = '+JSON.stringify(sha)+';\nconst keyHash = '+JSON.stringify(key)+';\n'+worker);
