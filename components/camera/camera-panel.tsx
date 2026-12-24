'use client';

import { panel } from '@/components/ui';
import { useCamera } from './camera-provider';
import { CameraControls } from './camera-controls';
import { CameraStage } from './camera-stage';

const backendName = { webgpu: '그래픽 가속(WebGPU)', wasm: '일반 방식(WASM)' };

function BoardNotice() {
  const { board, modelStatus } = useCamera();
  if (board || modelStatus !== 'ready') return null;
  return (
    <p role="status" className="rounded-3xl bg-mark px-5 py-3">
      <strong>착지판을 찾고 있어요.</strong> 테이프 네 줄이 화면에 다 들어오게 맞추고, 판 위의 드론은 잠깐 치워 주세요.
    </p>
  );
}

function ModelNotice() {
  const { modelStatus, model } = useCamera();
  if (modelStatus === 'loading') return <p role="status">인식 모델을 준비하고 있어요. 처음에는 조금 걸려요.</p>;
  if (modelStatus === 'missing') {
    return <p>인식 모델 파일이 없어서 카메라 영상만 보여요. 학습한 모델을 넣으면 드론 박스가 나타나요.</p>;
  }
  if (modelStatus === 'failed') {
    return <p role="alert">인식 모델을 실행하지 못했어요. 카메라를 껐다가 다시 켜 보세요. 모델을 새로 바꾼 직후라면 설명서대로 다시 변환해 주세요.</p>;
  }
  if (model?.kind === 'starter') {
    return (
      <p>
        <strong>실제 드론 사진 몇 장으로 배운 첫 모델이에요.</strong> 축제 장소에서 먼저 시험해 보고, 드론을 자주 놓치면 그곳에서 찍은 사진으로 더 학습해 주세요.
      </p>
    );
  }
  return null;
}

export function CameraPanel() {
  const { status, modelStatus, model, stats, board, here, wakeLock, pausedSeconds, dismissPaused } = useCamera();
  const live = status === 'live';
  const detecting = live && modelStatus === 'ready';
  const rows = [
    ['인식 속도', detecting ? `${stats.fps.toFixed(1)} FPS` : '-'],
    ['찾은 드론', detecting ? `${stats.drones}대` : '-'],
    ['흰색 덮개', detecting && stats.drones ? `${stats.tops}개 보임` : '-'],
    ['착지판', detecting ? (board ? '찾음' : '찾는 중') : '-'],
    ['드론 자리', detecting && here !== null ? (here ? `${here}점` : '판 밖') : '-'],
    ['한 장 처리', detecting ? `${Math.round(stats.inferMs)}ms` : '-'],
    ['처리 방식', detecting && model ? backendName[model.backend] : '-'],
    ['화면 꺼짐 방지', !live ? '-' : { on: '켜짐', off: '꺼짐', unsupported: '지원 안 함' }[wakeLock]],
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        {pausedSeconds > 0 && live && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-mark px-5 py-3">
            <p>이 탭이 가려져 있던 {pausedSeconds}초 동안 인식이 느려지거나 멈췄어요.</p>
            <button onClick={dismissPaused} className="rounded-full bg-ink px-4 py-1.5 font-semibold text-white">닫기</button>
          </div>
        )}
        <CameraStage />
        {live && <BoardNotice />}
        <dl className={`grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 ${panel}`}>
          {rows.map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm text-muted">{name}</dt>
              <dd className="text-lg leading-snug font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {live && <ModelNotice />}
        {live && wakeLock !== 'on' && (
          <p>노트북 화면이 저절로 꺼질 수 있어요. 충전기를 꽂고 Windows 전원 설정에서 화면 끄기를 "안 함"으로 바꿔 주세요.</p>
        )}
        <p className="text-muted">
          게임 중에는 이 창을 계속 띄워 두세요. 다른 창이나 탭에 가려지면 브라우저가 인식을 늦추거나 멈춰요. 관리자 화면 안에서 메뉴를 옮기는 것은 괜찮아요.
        </p>
      </div>
      <CameraControls />
    </div>
  );
}
