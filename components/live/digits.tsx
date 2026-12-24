// 제목 글꼴은 숫자마다 너비가 달라서, 시간이 줄 때 글자가 흔들리지 않게 한 칸씩 잡아 준다.
export function Digits({ children }: { children: string }) {
  return [...children].map((letter, index) => (
    <span key={index} className={/\d/.test(letter) ? 'inline-block w-[0.66em] text-center' : undefined}>{letter}</span>
  ));
}
