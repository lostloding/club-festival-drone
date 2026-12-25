export type Device = {
  ios: boolean;
  // 홈 화면에 추가한 아이콘으로 열었는지
  standalone: boolean;
  // 카카오톡이나 인스타그램 안에서 열린 화면. 이런 곳은 알림을 받을 수 없다.
  inApp: boolean;
  // 바깥 브라우저로 바로 여는 주소. 없으면 메뉴에서 직접 열어야 한다.
  outside: string | null;
  canPush: boolean;
  // 홈 화면에 추가해도 알림을 받을 수 없는 옛 아이폰
  tooOld: boolean;
};

export function readDevice(): Device {
  const { userAgent, maxTouchPoints } = navigator;
  // 아이패드는 자기를 맥이라고 말한다.
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  // 웹 알림은 iOS 16.4부터 된다. 버전을 알 수 없으면 되는 것으로 본다.
  const [, major, minor] = userAgent.match(/(?:iPhone )?OS (\d+)_(\d+)/)?.map(Number) ?? [];
  const tooOld = /iPhone|iPad|iPod/.test(userAgent) && major !== undefined && (major < 16 || (major === 16 && minor! < 4));
  const kakao = /KAKAOTALK/i.test(userAgent);
  const inApp = kakao || /Instagram|FBAN|FBAV|NAVER\(inapp|DaumApps|Line\/|everytime|; wv\)/i.test(userAgent);
  const here = location.origin + '/';
  return {
    ios,
    standalone: matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
    inApp,
    outside:
      !inApp ? null
      : kakao ? `kakaotalk://web/openExternal?url=${encodeURIComponent(here)}`
      : ios ? null
      : `intent://${location.host}/#Intent;scheme=https;package=com.android.chrome;end`,
    canPush: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    tooOld,
  };
}
