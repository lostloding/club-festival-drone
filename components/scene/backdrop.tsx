// 같은 학교의 축제 하루. 기다릴 때는 낮, 내 차례는 노을, 게임 중은 밤, 결과는 불꽃놀이.
export const scenes = {
  day: { phone: '/art/day.webp', wide: '/art/day-wide.webp', sky: '#1f7fe0', ground: '#e3b271', shade: 'from-[#0b4fae]/75', dark: true },
  sunset: { phone: '/art/sunset.webp', wide: '/art/sunset-wide.webp', sky: '#bd9fe0', ground: '#c98f5c', shade: 'from-white/45', dark: false },
  night: { phone: '/art/night.webp', wide: '/art/night-wide.webp', sky: '#14226e', ground: '#8a6a5c', shade: 'from-[#0a1450]/70', dark: true },
  fire: { phone: '/art/fire.webp', wide: '/art/night-wide.webp', sky: '#141f66', ground: '#8f6a55', shade: 'from-[#0a1450]/80', dark: true },
} as const;

// 넓은 화면과 옆으로 눕힌 폰은 가로 그림을 쓴다.
export const wideMedia = '(min-width: 64rem), (orientation: landscape)';

export type SceneName = keyof typeof scenes;

export function Backdrop({ scene }: { scene: SceneName }) {
  const { phone, wide, shade } = scenes[scene];
  return (
    <picture className="fixed inset-x-0 top-0 -z-10 h-lvh" aria-hidden="true">
      <source media={wideMedia} srcSet={wide} />
      <img src={phone} alt="" fetchPriority="high" className="size-full object-cover object-bottom" />
      <span className={`absolute inset-x-0 top-0 h-2/5 bg-linear-to-b to-transparent ${shade}`} />
    </picture>
  );
}
