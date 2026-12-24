import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/site';
import '@fontsource/bagel-fat-one/index.css';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';

const title = '드론 착지 게임';
const description = '동아리 축제 드론 착지 게임. 줄을 서고, 차례가 되면 드론을 목표 지점에 착지시켜 점수를 얻어요.';

export const metadata: Metadata = {
  title: { default: title, template: `%s | ${title}` },
  metadataBase: new URL(siteUrl),
  description,
  appleWebApp: { capable: true, title: '드론 착지', statusBarStyle: 'black-translucent' },
  openGraph: { title, description, locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#2b3fe0',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
