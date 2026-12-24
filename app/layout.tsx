import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';

const title = '드론 착지 게임';
const description = '동아리 축제 드론 착지 게임. 줄을 서고, 차례가 되면 드론을 목표 지점에 착지시켜 점수를 얻어요.';

export const metadata: Metadata = {
  title: { default: title, template: `%s | ${title}` },
  description,
  appleWebApp: { capable: true, title: '드론 착지', statusBarStyle: 'black-translucent' },
  openGraph: { title, description, locale: 'ko_KR', type: 'website' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1b4fc4',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
