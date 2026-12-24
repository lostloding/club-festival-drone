import { cpSync, mkdirSync } from 'node:fs';

const files = [
  'ort-wasm-simd-threaded.asyncify.mjs',
  'ort-wasm-simd-threaded.asyncify.wasm',
];

mkdirSync('public/ort', { recursive: true });
for (const name of files) cpSync(`node_modules/onnxruntime-web/dist/${name}`, `public/ort/${name}`);
