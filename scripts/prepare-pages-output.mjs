import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('.open-next');
const assetsRoot = resolve('.open-next/assets');

const copyTargets = [
  ['worker.js', '_worker.js'],
  ['cloudflare', 'cloudflare'],
  ['middleware', 'middleware'],
  ['server-functions', 'server-functions'],
  ['.build', '.build'],
];

for (const [sourceRelative, destinationRelative] of copyTargets) {
  const sourcePath = resolve(root, sourceRelative);

  if (!existsSync(sourcePath)) {
    continue;
  }

  const destinationPath = resolve(assetsRoot, destinationRelative);
  cpSync(sourcePath, destinationPath, { recursive: true, force: true });
}
