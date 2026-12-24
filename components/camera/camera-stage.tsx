'use client';

import { Camera, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { problems } from '@/lib/camera/errors';
import { bounds } from '@/lib/board/landing';
import { zonePoints } from '@/lib/board/types';
import type { Box } from '@/lib/detector/types';
import { useCamera, type Scene } from './camera-provider';

const startButton = 'inline-flex items-center gap-2 rounded-lg bg-mark px-6 py-3 text-lg font-bold text-ink hover:bg-white';

function draw(canvas: HTMLCanvasElement, { detections, board, here }: Scene, mirror: boolean) {
  const ratio = window.devicePixelRatio || 1;
  const { clientWidth, clientHeight } = canvas;
  canvas.width = clientWidth * ratio;
  canvas.height = clientHeight * ratio;
  const context = canvas.getContext('2d')!;
  context.scale(ratio, ratio);
  context.font = '700 15px "Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif';
  context.textBaseline = 'middle';

  const place = (box: Box) => ({
    x: (mirror ? 1 - box.x - box.width : box.x) * clientWidth,
    y: box.y * clientHeight,
    width: box.width * clientWidth,
    height: box.height * clientHeight,
  });
  // 밝은 바닥에서도 어두운 바닥에서도 보이게 어두운 선 위에 밝은 선을 겹친다.
  const outline = (path: Path2D, color: string) => {
    context.strokeStyle = '#13233d';
    context.lineWidth = 6;
    context.stroke(path);
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.stroke(path);
  };

  if (board) {
    const rings = board.map((ring) => {
      const path = new Path2D();
      ring.forEach(({ x, y }) => path.lineTo((mirror ? 1 - x : x) * clientWidth, y * clientHeight));
      path.closePath();
      return path;
    });
    const zone = zonePoints.findIndex((points) => points === here);
    if (zone >= 0) {
      const area = new Path2D(rings[zone]);
      if (zone > 0) area.addPath(rings[zone - 1]);
      context.fillStyle = 'rgb(255 201 49 / 0.45)';
      context.fill(area, 'evenodd');
    }
    rings.forEach((ring) => {
      context.strokeStyle = '#4be3a4';
      context.lineWidth = 2;
      context.stroke(ring);
    });

    context.textAlign = 'center';
    board.forEach((ring, index) => {
      const { left, right, top, bottom } = bounds(ring);
      const next = index ? bounds(board[index - 1]).top : bottom;
      const x = ((mirror ? 1 - (left + right) / 2 : (left + right) / 2)) * clientWidth;
      const y = ((top + next) / 2) * clientHeight;
      context.strokeStyle = '#13233d';
      context.lineWidth = 5;
      context.lineJoin = 'round';
      context.strokeText(String(zonePoints[index]), x, y);
      context.fillStyle = '#fff';
      context.fillText(String(zonePoints[index]), x, y);
    });
    context.textAlign = 'left';
  }

  for (const detection of detections) {
    const { x, y, width, height } = place(detection);
    const frame = new Path2D();
    frame.rect(x, y, width, height);
    outline(frame, '#ffc931');

    if (detection.top) {
      const top = place(detection.top);
      const cx = top.x + top.width / 2;
      const cy = top.y + top.height / 2;
      const arm = Math.max(10, Math.min(top.width, top.height) * 0.4);
      const cross = new Path2D(`M${cx - arm} ${cy}H${cx + arm}M${cx} ${cy - arm}V${cy + arm}`);
      const ring = new Path2D();
      ring.ellipse(cx, cy, top.width / 2, top.height / 2, 0, 0, Math.PI * 2);
      outline(ring, '#35e0ff');
      outline(cross, '#35e0ff');
    }

    const text = `드론 ${Math.round(detection.score * 100)}%`;
    const labelWidth = context.measureText(text).width + 14;
    const labelX = Math.min(Math.max(0, x - 1.5), clientWidth - labelWidth);
    const labelY = y >= 26 ? y - 26 : y;
    context.fillStyle = '#ffc931';
    context.fillRect(labelX, labelY, labelWidth, 26);
    context.fillStyle = '#13233d';
    context.fillText(text, labelX + 7, labelY + 13.5);
  }
}

export function CameraStage() {
  const { status, problem, stream, muted, settings, start, onScene } = useCamera();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [aspect, setAspect] = useState(16 / 9);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  useEffect(
    () => onScene((scene) => canvas.current && draw(canvas.current, scene, settings.mirror)),
    [onScene, settings.mirror],
  );

  return (
    <div className="relative overflow-hidden rounded-2xl bg-ink text-white" style={stream ? { aspectRatio: aspect } : undefined}>
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        aria-label="카메라 실시간 영상"
        hidden={!stream}
        onResize={({ currentTarget: { videoWidth, videoHeight } }) => videoHeight && setAspect(videoWidth / videoHeight)}
        className={`absolute inset-0 size-full ${settings.mirror ? '-scale-x-100' : ''}`}
      />
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />

      {stream && muted && (
        <p role="alert" className="absolute inset-x-4 bottom-4 rounded-lg bg-stop px-4 py-3 font-semibold">
          카메라에서 영상이 오지 않아요. 카메라 덮개나 카메라 끄기 키를 확인해 주세요.
        </p>
      )}

      {!stream && (
        <div className="flex min-h-80 flex-col items-center justify-center px-6 py-12 sm:aspect-video">
          {status === 'starting' && (
            <p role="status" className="flex items-center gap-3 text-lg">
              <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              카메라를 켜는 중이에요. 권한을 물으면 "허용"을 눌러 주세요.
            </p>
          )}
          {status === 'idle' && (
            <>
              <p className="mb-6 max-w-md text-center text-lg">
                테이프 네 줄이 화면에 다 들어오게 카메라를 놓고 켜세요. 영상은 이 노트북 밖으로 나가지 않아요.
              </p>
              <button onClick={start} className={startButton}>
                <Camera aria-hidden="true" /> 카메라 켜기
              </button>
            </>
          )}
          {status === 'problem' && problem && (
            <div role="alert" className="max-w-lg">
              <h2 className="text-2xl font-bold">{problems[problem].title}</h2>
              <ol className="mt-4 mb-6 list-decimal space-y-2 pl-6">
                {problems[problem].steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <button onClick={start} className={startButton}>
                <Camera aria-hidden="true" /> 카메라 켜기
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
