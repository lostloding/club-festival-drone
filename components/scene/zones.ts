import type { LandingPoints } from '@/lib/board/types';

// 점수마다 정한 색. 심판 화면, 카메라 화면, 결과, 순위표가 모두 같은 색을 쓴다. 위에 얹는 글자는 ink.
export const zoneColors: Record<LandingPoints, string> = { 10: '#ffd257', 8: '#ff9473', 6: '#74d1a4', 4: '#86c1f4', 0: '#d5dcea' };
