export type CameraProblem = {
  title: string;
  steps: string[];
};

export type ProblemCode = 'denied' | 'system' | 'embedded' | 'missing' | 'busy' | 'disconnected' | 'insecure' | 'unknown';

export const problems: Record<ProblemCode, CameraProblem> = {
  denied: {
    title: '카메라 사용이 막혀 있어요',
    steps: [
      '주소창 왼쪽의 설정 아이콘을 누르세요.',
      '카메라를 "허용"으로 바꾸세요.',
      '이 화면을 새로고침한 뒤 "카메라 켜기"를 다시 누르세요.',
    ],
  },
  system: {
    title: '노트북 설정에서 카메라가 꺼져 있어요',
    steps: [
      'Windows 설정에서 "개인 정보 및 보안 > 카메라"를 여세요.',
      '"카메라 액세스"와 "데스크톱 앱이 카메라에 액세스하도록 허용"을 켜세요.',
      '브라우저를 완전히 닫았다가 다시 열고 "카메라 켜기"를 누르세요.',
    ],
  },
  embedded: {
    title: '이 미리보기 안에서는 카메라를 켤 수 없어요',
    steps: ['미리보기를 새 창으로 여세요.', '새 창에서 관리자 화면의 "카메라 인식"으로 들어가 "카메라 켜기"를 누르세요.'],
  },
  missing: {
    title: '카메라를 찾지 못했어요',
    steps: [
      '노트북에 카메라 덮개나 카메라 끄기 키가 있으면 켜져 있는지 확인하세요.',
      'USB 카메라는 뽑았다가 다른 구멍에 다시 꽂으세요.',
      '"카메라 켜기"를 다시 누르세요.',
    ],
  },
  busy: {
    title: '다른 앱이 카메라를 쓰고 있어요',
    steps: [
      '줌, 디스코드, 카메라 앱, OBS처럼 카메라를 쓰는 프로그램을 닫으세요.',
      '카메라를 켜 둔 다른 브라우저 탭도 닫으세요.',
      '"카메라 켜기"를 다시 누르세요. 그래도 안 되면 노트북을 다시 시작하세요.',
    ],
  },
  disconnected: {
    title: '카메라 연결이 끊겼어요',
    steps: ['USB 카메라라면 선이 빠지지 않았는지 확인하세요.', '"카메라 켜기"를 다시 누르세요.'],
  },
  insecure: {
    title: '이 주소에서는 카메라를 쓸 수 없어요',
    steps: ['주소가 https:// 로 시작하는지 확인하세요.', '최신 크롬이나 엣지로 여세요.'],
  },
  unknown: {
    title: '카메라를 켜지 못했어요',
    steps: ['이 화면을 새로고침하고 "카메라 켜기"를 다시 누르세요.', '계속 안 되면 노트북을 다시 시작하세요.'],
  },
};

export function toProblem(error: unknown): ProblemCode {
  const { name, message } = error instanceof DOMException ? error : { name: '', message: '' };
  switch (name) {
    case 'NotAllowedError':
      if (/system/i.test(message)) return 'system';
      return isBlockedByFrame() ? 'embedded' : 'denied';
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing';
    case 'NotReadableError':
    case 'AbortError':
      return 'busy';
    default:
      return 'unknown';
  }
}

function isBlockedByFrame() {
  if (window.self === window.top) return false;
  const policy = (document as Document & { featurePolicy?: { allowsFeature(name: string): boolean } }).featurePolicy;
  return policy ? !policy.allowsFeature('camera') : true;
}
