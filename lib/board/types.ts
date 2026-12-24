// 영상 크기에 대한 비율(0~1)
export type Point = { x: number; y: number };

// 테이프 네 줄의 바깥 테두리. 가장 안쪽 줄부터 순서대로 들어 있다.
export type Board = Point[][];

// 안쪽 구역부터의 점수. 테이프 위는 안쪽 구역으로 친다.
export const zonePoints = [10, 8, 6, 4] as const;
export type LandingPoints = (typeof zonePoints)[number] | 0;
