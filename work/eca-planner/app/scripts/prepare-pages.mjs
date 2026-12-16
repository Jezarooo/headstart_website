import { copyFile } from 'node:fs/promises';

const outputRoot = new URL('../dist/', import.meta.url);

await Promise.all(
  ['_headers', '_redirects'].map((fileName) =>
    copyFile(
      new URL(`eca-picker/${fileName}`, outputRoot),
      new URL(fileName, outputRoot),
    ),
  ),
);
