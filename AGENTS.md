<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 이 앱

동아리 축제 드론 착지 게임 사이트. 사용자가 준 전체 명세를 6단계로 나눠 만들고, 단계마다 멈춰 확인을 받는다.

- 단계: 1 관리자 로그인·카메라·인식 / 2 참가자 등록·대기열·노쇼·폰 기억 / 3 게임 진행·점수 입력·결과·알림 / 4 설정·참가자·순위 탭, /ranking, /call / 5 디자인·Vercel 배포·실제 폰 시험 / 6 자동 점수(방식 확정 후).
- 처음 받은 명세 원문은 docs/명세.md. 다음 단계를 시작할 때 먼저 읽는다. 아래 결정이 명세보다 우선한다.
- 5단계의 디자인, 배포, 폰 화면 점검까지 끝내고 GitHub와 공개 주소에 올렸다(2026-12-25). 실제 폰과 드론 시험은 사용자가 바빠서 나중에 한다(순서는 README의 5단계 시험). 결과를 받기 전에는 폰 알림과 드론 인식이 된다고 말하지 않는다. 6단계는 3단계에서 이미 자동 착지 점수로 들어갔고, 축제 장소 사진 재학습과 정확도 확인이 남았다.
- 공개본에 이미 있던 등록 1명과 기록 1건은 참가자 기록(live/people)이 생기기 전 것이라 새 순위표에 나오지 않는다. 공개 주소의 접수는 열려 있다.
- 결정: Next.js + Firebase(로그인은 Auth, 저장은 Firestore) + Vercel. 사용자는 Firebase 계정이 있다. 무료 요금제로 만든다. 창이 닫혀도 도는 노쇼 처리는 외부 타이머 없이, 호출한 요청의 서버가 제한 시간까지 기다렸다 처리하고 다음 사람은 새 요청에 넘긴다(lib/live/alarm.ts). 끊겨도 다음 접속 때 빠진 만큼 똑같이 따라잡는다.
- 결정(2026-12-24 바뀜): GitHub 저장소 lostloding/club-festival-drone은 공개, 라이선스 AGPL-3.0(2026-12-24에 만들고 올림). 사용자가 링크를 원해 Vercel 공개를 5단계보다 앞당긴다.
- 결정: 관리자는 공용 계정 하나, 이메일 없이 이름과 비밀번호로 로그인. 이름을 내부용 주소로 바꿔 Firebase 로그인에 쓴다. 관리자 여부는 계정의 role = admin 표시로 정하고 scripts/create-admin.mjs만 붙인다.
- Firebase 연결 전에는 개발 중에만 로그인 없이 관리자 화면이 열린다. 배포본에서는 절대 열리지 않아야 한다.
- 카메라와 인식은 관리자 화면 전체에서 유지되어 탭을 옮겨도 계속된다. 영상은 서버로 보내지 않는다.
- 카메라 조절값은 그 노트북에만 저장한다.
- 디자인(2026-12-24 다시 정함): 사용자가 3D 그림을 싫어해 뺐다. 오일파스텔로 그린 학교 축제 배경(기다림 낮, 내 차례 노을, 게임 중 밤, 결과와 순위표 불꽃놀이) 위에 실제 드론과 착지판 사진을 오려 붙인 모양, 검은 테이프를 붙인 흰 종이. 배경은 AI 그림이라 그 사실을 화면에 적어 둔다(지우지 않는다). 점수 색은 components/scene/zones.ts 한 곳(10 노랑, 8 주황, 6 민트, 4 하늘). 손글씨 제목 글꼴(Yeon Sung)은 정해진 문구와 숫자에만 쓰고 사람 이름에는 쓰지 않는다. 버튼 모양은 components/ui.ts.
- 결정: 드론은 ALUX BRC-105. 점수는 윗면 가운데 흰색 타원 덮개의 위치로 정한다. 모델은 drone(전체)과 drone_top(덮개)을 찾고, 드론 상자 안의 덮개만 인정한다.
- 모델: public/models/drone.onnx(축제 장소 사진으로 학습할 것)가 있으면 사용, 없으면 drone-starter.onnx(제품 사진 합성 + 사용자가 준 실제 사진 4장으로 만든 첫 모델). 실제 사진 재학습은 docs의 설명서와 Colab 노트로 하고 ml/brc105-starter.pt에서 이어서 배운다.
- WebGPU를 먼저 쓰되 느리면 WASM과 속도를 비교해 빠른 쪽을 고른다. 사용자 노트북 사양이 낮다.
- 결정: 착지판은 검은 테이프 팔각형 네 줄이고 가운데부터 10, 8, 6, 4점. 장애물은 관계자(심판)가 +1, -1을 누르고 모든 심판 기기에 실시간으로 보인다.
- 가정(사용자 확인 전): 테이프 위는 안쪽 점수, 판 밖은 0점, 총점은 착지 + 장애물이고 음수도 된다.
- 결정(3단계에서 바뀜): 착지 점수는 카메라가 자동으로 넣는다. 게임하는 60초 안에 드론이 움직였다가 멈춘 때만 넣고, 심판이 고른 점수는 덮지 않으며 "카메라에 맡기기"로 되돌린다. 확정은 심판이 한다. 드론이 줄을 가리는 동안은 마지막으로 찾은 판 자리를 쓴다.
- 게임은 카운트다운 3초, 60초. 끝나면 점수 확정을 기다리는 상태(scoring)가 되고, 확정해야 다음 사람을 부른다.
- 알림: 앞에 2명, 내 차례, 1분 전, 노쇼, 결과. 아이폰은 홈 화면에 추가한 앱에서만 되고 복구 번호로 순서를 잇는다. 카카오톡 같은 앱 안 화면은 바깥 브라우저로 안내한다. 알림 열쇠는 Firebase 값에서 만들어 따로 넣지 않는다. 방금 켠 폰은 몇 초 동안 "없는 폰"이라고 답할 수 있어 바로 지우지 않고 다시 보낸다.
- 저장: live/game은 지금 진행 중인 게임 하나, live/queue는 줄 전체(지금 차례 한 명 + 기다리는 사람 + 규칙 + 멈춤), live/people은 학번과 이름마다 한 줄인 참가자 기록(점수 전부, 노쇼, 차단, 한 번 더 허용)으로 순위와 참가 제한을 여기서 계산한다, players는 등록한 사람마다 한 줄(학번, 이름, 복구 번호, 상태, 점수), results는 확정한 게임 기록, recovery는 복구 번호를 틀린 횟수. 미리보기는 같은 것을 preview/app 아래에 따로 쓴다.
- 줄 규칙 기본값(내가 정함, 설정 탭에서 바꾼다): 노쇼 3분, 첫 번째는 맨 뒤로, 두 번째는 줄에서 빠지고 다시 못 섬(참가자 탭의 한 번 더 허용으로 풂), 최대 100명, 참가 횟수 제한 없음, 순위는 최고 점수에 같은 점수면 먼저 낸 사람, 10명 공개, 접수는 닫힌 채 시작.
- /ranking과 /call은 누구나 보는 큰 화면이라 이름 가운데를 서버에서 가려 보낸다. 게임을 멈추면 아직 시작하지 않은 사람은 맨 앞으로 돌아간다.
- 학번만으로는 남의 순서를 볼 수 없다. 쿠키(7일)나 학번+복구 번호로만 보고, 없는 학번과 틀린 번호는 똑같이 답한다.
- 양식은 화면이 준비된 뒤에만 보낼 수 있게 한다(useReady). 없으면 느린 폰에서 학번이나 비밀번호가 주소에 붙는다.
- 동시에 들어온 점수는 묶어서 한 번에 저장한다(하나씩 하면 10초 넘게 밀린다).
- Firebase 연결 완료(2026-12-24): 로그인, 관리자 계정, 저장을 실제로 확인했다. 저장 공간은 서울이고 서버로만 읽고 쓰므로 보안 규칙은 사용자 확인을 받고 모두 막았다(firestore.rules). 브라우저에서 직접 읽는 코드를 만들지 않는다. Vercel 서버 위치도 서울(icn1)로 맞춘다.
- Ultralytics YOLO가 AGPL-3.0이라 코드를 공개하기로 했다. 사이트 첫 화면에 코드 주소를 걸어 둔다. 저장소에 사람 사진, 키, 프로젝트 이름을 넣지 않는다.
- 공개 주소는 https://club-festival-drone.vercel.app (2026-12-24, 1단계와 2단계 전체 흐름, 화면을 모두 닫은 3분 노쇼를 이 주소에서 확인). GitHub에 올려도 자동으로 바뀌지 않으니 고친 뒤 Vercel에도 다시 올린다. Vercel에는 사용자가 카드로 넣은 VERCEL_TOKEN으로 직접 올린다. Firebase 값 두 개는 Vercel 환경 변수에 넣고, ADMIN_NAME과 ADMIN_PASSWORD는 배포본에 필요 없어 넣지 않는다.
- package.json의 jose 버전 고정은 지우지 않는다. 없으면 Vercel에서 로그인과 점수 저장이 전부 오류가 난다.
