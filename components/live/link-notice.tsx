import type { Link } from './use-live';

const box = 'rounded-2xl bg-stop px-4 py-3 font-semibold text-white';

export function LinkNotice({ link, message, off }: { link: Link; message: string; off: string }) {
  return (
    <>
      {link === 'off' && <p role="alert" className={box}>{off} 다시 연결하고 있어요.</p>}
      {link === 'loggedOut' && (
        <p role="alert" className={box}>
          로그인이 끝났어요. <a href="/admin/login" className="font-bold underline">다시 로그인하기</a>
        </p>
      )}
      {message && <p role="alert" className={box}>{message}</p>}
    </>
  );
}
