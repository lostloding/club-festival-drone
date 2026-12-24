"""드론과 흰색 덮개를 찾는 모델을 학습한다. Google Colab의 GPU에서 실행하는 것을 권한다.

사용법:
  python ml/train.py <데이터셋 폴더>/data.yaml [반복 횟수, 기본 100]

옆에 brc105-starter.pt가 있으면 거기서 이어서 배운다. 이미 BRC-105 모양을 알고 있어 사진이 적어도 된다.
"""
import sys
from pathlib import Path

from ultralytics import YOLO

KOREAN = {"drone": "드론", "drone_top": "흰색 덮개"}


def main() -> None:
    if len(sys.argv) not in (2, 3):
        sys.exit("사용법: python ml/train.py <data.yaml> [반복 횟수]")
    epochs = int(sys.argv[2]) if len(sys.argv) == 3 else 100
    starter = Path(__file__).with_name("brc105-starter.pt")
    print("이어서 배우는 모델:" if starter.exists() else "처음부터 배우는 모델:", starter.name if starter.exists() else "yolo11n.pt")
    # 위에서 찍으면 드론이 어느 방향으로든 돌아가 있으므로 회전과 상하 반전도 섞는다.
    YOLO(starter if starter.exists() else "yolo11n.pt").train(
        data=sys.argv[1], epochs=epochs, imgsz=640, batch=16, patience=25,
        degrees=20, flipud=0.3, project=str(Path("runs").resolve()), name="drone", exist_ok=True,
    )
    metrics = YOLO("runs/drone/weights/best.pt").val(data=sys.argv[1])
    for position, number in enumerate(metrics.box.ap_class_index):
        precision, recall = metrics.box.class_result(position)[:2]
        name = KOREAN[metrics.names[int(number)]]
        print(f"\n[{name}] 놓치지 않은 비율: {recall * 100:.0f}%")
        print(f"[{name}] 찾은 것이 맞는 비율: {precision * 100:.0f}%")
    print("\n학습한 모델: runs/drone/weights/best.pt")


if __name__ == "__main__":
    main()
