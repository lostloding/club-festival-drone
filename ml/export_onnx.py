"""학습한 모델(.pt)을 웹사이트용 ONNX 파일로 바꾼다.

사용법:
  python ml/export_onnx.py runs/drone/weights/best.pt public/models/drone.onnx
"""
import shutil
import sys
from pathlib import Path

from ultralytics import YOLO


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("사용법: python ml/export_onnx.py <모델.pt> <저장할 파일.onnx>")
    source, target = sys.argv[1], Path(sys.argv[2])
    # dynamic=True 라서 관리자 화면에서 인식 정밀도(320/480/640)를 바꿀 수 있다.
    exported = YOLO(source).export(format="onnx", dynamic=True, simplify=True, opset=17, nms=False)
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(exported, target)
    print(f"저장했어요: {target} ({target.stat().st_size / 1_000_000:.1f}MB)")


if __name__ == "__main__":
    main()
