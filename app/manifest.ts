import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: '드론 착지 게임',
    short_name: '드론 착지',
    description: '줄을 서고, 차례가 되면 드론을 착지시켜 점수를 얻어요.',
    lang: 'ko',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#1f7fe0',
    theme_color: '#1f7fe0',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
