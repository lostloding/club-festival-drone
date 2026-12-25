import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/site';
import '@fontsource/yeon-sung/index.css';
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
  themeColor: '#1f7fe0',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter id="crayon" x="-4%" y="-8%" width="108%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="wobble" />
            <feDisplacementMap in="SourceGraphic" in2="wobble" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="shape" />
            <feTurbulence type="fractalNoise" baseFrequency="0.32 0.5" numOctaves="2" seed="9" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.6" result="grain" />
            <feComposite in="shape" in2="grain" operator="in" />
          </filter>
          <filter id="rough" x="-4%" y="-12%" width="108%" height="124%">
            <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed="2" result="wobble" />
            <feDisplacementMap in="SourceGraphic" in2="wobble" scale="6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      </body>
    </html>
  );
}
