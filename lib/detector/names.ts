// Ultralytics는 ONNX 파일 끝의 메타데이터에 {0: 'drone'} 꼴로 이름을 적어 둔다.
// 여기서 읽으면 모델 파일만 바꿔도 이름이 따라온다.
export function readNames(file: Uint8Array): string[] {
  const tail = new TextDecoder().decode(file.subarray(Math.max(0, file.length - 200_000)));
  const names = tail.match(/names[^{]{1,12}\{(\s*0:[^}]*)\}/)?.[1];
  if (!names) return [];
  const list: string[] = [];
  for (const [, index, single, double] of names.matchAll(/(\d+):\s*(?:'([^']*)'|"([^"]*)")/g)) {
    list[Number(index)] = (single ?? double).toLowerCase();
  }
  return list;
}
