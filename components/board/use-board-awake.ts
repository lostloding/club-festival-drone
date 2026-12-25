import { useEffect, useState } from 'react';
import { useAwake } from '@/components/player/use-attention';

// 부스에 띄워 둔 큰 화면만 켜 둔다. 폰으로 잠깐 보는 사람의 배터리는 쓰지 않는다.
export function useBoardAwake() {
  const [big, setBig] = useState(false);
  useEffect(() => setBig(matchMedia('(min-width: 64rem)').matches), []);
  useAwake(big);
}
