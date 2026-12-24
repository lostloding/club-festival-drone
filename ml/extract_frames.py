"""드론을 찍은 영상에서 학습용 사진을 뽑는다.

사용법:
  python ml/extract_frames.py <영상 폴더> <사진을 저장할 폴더> [초당 장수, 기본 2]
"""
import sys
from pathlib import Path

import cv2

VIDEO_TYPES = {".mp4", ".mov", ".avi", ".mkv", ".webm"}


def main() -> None:
    if len(sys.argv) not in (3, 4):
        sys.exit("사용법: python ml/extract_frames.py <영상 폴더> <저장할 폴더> [초당 장수]")
    source, target = Path(sys.argv[1]), Path(sys.argv[2])
    per_second = float(sys.argv[3]) if len(sys.argv) == 4 else 2.0
    if per_second <= 0:
        sys.exit("초당 장수는 0보다 커야 해요.")
    videos = sorted(path for path in source.iterdir() if path.suffix.lower() in VIDEO_TYPES)
    if not videos:
        sys.exit(f"{source} 폴더에 영상이 없어요.")
    target.mkdir(parents=True, exist_ok=True)

    total = 0
    for number, path in enumerate(videos, start=1):
        video = cv2.VideoCapture(str(path))
        step = max(1, round((video.get(cv2.CAP_PROP_FPS) or 30) / per_second))
        index = 0
        while True:
            ok, frame = video.read()
            if not ok:
                break
            if index % step == 0:
                # 한글 경로에서도 저장되도록 imwrite 대신 직접 쓴다.
                data = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 92])[1]
                (target / f"video{number:02d}_{index:06d}.jpg").write_bytes(data.tobytes())
                total += 1
            index += 1
        video.release()
    print(f"영상 {len(videos)}개에서 사진 {total}장을 뽑았어요: {target}")


if __name__ == "__main__":
    main()
