import { renderSVG } from 'uqr';
import { siteUrl } from '@/lib/site';

export function JoinQr() {
  const image = `data:image/svg+xml,${encodeURIComponent(renderSVG(siteUrl, { border: 2 }))}`;
  return (
    <section aria-labelledby="qr" className="flex flex-wrap items-center gap-6 rounded-[2rem] bg-pad p-5 text-white">
      <img src={image} alt={`참가 화면을 여는 QR 코드, ${siteUrl}`} className="size-44 rounded-2xl" />
      <div>
        <h2 id="qr" className="text-2xl font-extrabold">참가용 QR 코드</h2>
        <p className="mt-1 max-w-xs">폰 카메라로 찍으면 줄서기 화면이 열려요.</p>
        <p className="mt-1 text-sm">{siteUrl.replace('https://', '')}</p>
      </div>
    </section>
  );
}
