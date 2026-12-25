import { renderSVG } from 'uqr';
import { siteUrl } from '@/lib/site';

export function JoinCode({ className }: { className: string }) {
  const image = `data:image/svg+xml,${encodeURIComponent(renderSVG(siteUrl, { border: 2 }))}`;
  return <img src={image} alt={`줄서기 화면을 여는 QR 코드, ${siteUrl}`} className={`bg-white ${className}`} />;
}

export function JoinQr() {
  return (
    <section aria-labelledby="qr" className="flex flex-wrap items-center gap-6 rounded-xl bg-white p-5">
      <JoinCode className="-ml-1 size-40" />
      <div>
        <h2 id="qr" className="font-display text-3xl">참가용 QR 코드</h2>
        <p className="mt-1 max-w-xs">폰 카메라로 찍으면 줄서기 화면이 열려요.</p>
        <p className="mt-1 text-sm text-muted">{siteUrl.replace('https://', '')}</p>
      </div>
    </section>
  );
}
