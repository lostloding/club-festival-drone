import type { NextConfig } from 'next';

const previewHosts = [
  '*.e2b.app',
  '*.preview.baze.cloud',
  '*.preview-dev.baze.cloud',
  '*.preview-staging.baze.cloud',
  '*.preview-ncp.baze.cloud',
];

// 이 두 헤더가 있어야 WebGPU가 없는 노트북에서 WASM이 여러 코어를 쓸 수 있다.
const isolation = [
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
];

const config: NextConfig = {
  allowedDevOrigins: previewHosts,
  devIndicators: false,
  async headers() {
    return [
      { source: '/admin/:path*', headers: isolation },
      { source: '/_next/static/:path*', headers: isolation },
      { source: '/ort/:path*', headers: isolation },
    ];
  },
};

export default config;
