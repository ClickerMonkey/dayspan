// No raw NUL bytes in anything we push or publish: tools and registries read such a file as binary
// (fnloom.com refused a package over one). Write the escape backslash-u0000 in source instead.
//
//   node scripts/check-nul.mjs             every tracked file
//   node scripts/check-nul.mjs --built     tracked files, and every built dist/ folder
//   node scripts/check-nul.mjs --pre-push  the files of the commits being pushed (.githooks/pre-push)
//   node scripts/check-nul.mjs --install   point git at .githooks (npm/pnpm "prepare")
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Formats that are binary by nature. Everything else must be free of NUL bytes. */
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|icns|bmp|tiff?|woff2?|ttf|otf|eot|pdf|zip|gz|tgz|br|7z|wasm|node|exe|dll|so|dylib|bin|dat|mp[34]|wav|ogg|webm|mov|m4a|sqlite|db|glb|gguf|onnx|jar|class|p12|pfx|der|keystore)$/i;
const git = (args, options) => execFileSync('git', args, { maxBuffer: 1 << 30, ...options });
const mode = process.argv[2];
const bad = new Set();

if (mode === '--install') {
  try {
    let current = '';
    try { current = git(['config', 'core.hooksPath'], { encoding: 'utf8' }).trim(); } catch {}
    if (!current) git(['config', 'core.hooksPath', '.githooks']);
  } catch {} // not a git checkout
  process.exit(0);
}

/** The text blobs of a commit's tree that hold a NUL. */
function checkCommit(commit) {
  const files = git(['ls-tree', '-r', '-z', '--full-tree', commit], { encoding: 'utf8' }).split('\0')
    .map((line) => /^\d+ blob (\w+)\t([\s\S]+)$/.exec(line))
    .filter((match) => match && !BINARY.test(match[2]));
  if (!files.length) return;
  const out = git(['cat-file', '--batch'], { input: files.map((match) => match[1]).join('\n') + '\n' });
  let at = 0;
  for (const [, , path] of files) {
    const header = out.indexOf(10, at);
    const size = Number(out.toString('latin1', at, header).split(' ')[2]);
    if (out.subarray(header + 1, header + 1 + size).includes(0)) bad.add(path);
    at = header + size + 2;
  }
}

const checkFile = (path) => {
  if (!BINARY.test(path) && existsSync(path) && statSync(path).isFile() && readFileSync(path).includes(0)) bad.add(path);
};

/** Every file under each dist/ folder, dependencies aside. */
function checkBuilt(dir, inside = false) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && !entry.name.startsWith('.')) checkBuilt(path, inside || entry.name === 'dist');
    } else if (inside) checkFile(path);
  }
}

if (mode === '--pre-push') {
  // stdin: <local ref> <local sha> <remote ref> <remote sha>; an all-zero local sha deletes a ref
  for (const line of readFileSync(0, 'utf8').split('\n')) {
    const sha = line.split(' ')[1];
    if (sha && !/^0+$/.test(sha)) checkCommit(sha);
  }
} else {
  git(['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean).forEach(checkFile);
  if (mode === '--built') {
    checkBuilt('.');
    process.argv.slice(3).forEach((dir) => existsSync(dir) && checkBuilt(dir, true)); // output kept elsewhere
  }
}

if (bad.size) {
  console.error(`Raw NUL bytes in ${bad.size} file(s); write the escape \\u0000 instead:\n  ${[...bad].join('\n  ')}`);
  process.exit(1);
}
