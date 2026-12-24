import { useEffect, useState } from 'react';

// 화면이 준비되기 전에 양식을 보내면 브라우저가 적은 내용을 주소에 붙여 보낸다. 준비될 때까지 버튼을 막는 데 쓴다.
export function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}
