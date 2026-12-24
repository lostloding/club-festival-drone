"""사진과 라벨을 학습용과 검사용으로 나눈다.

사용법:
  python ml/prepare_dataset.py <사진 폴더> <라벨 폴더> <데이터셋을 만들 폴더>

라벨은 YOLO 형식(.txt)이고 사진과 이름이 같아야 한다. 0은 drone, 1은 drone_top(흰색 덮개)이다.
라벨이 없는 사진은 "드론이 없는 사진"으로 쓴다.
"""
import random
import shutil
import sys
from collections import Counter
from pathlib import Path

IMAGE_TYPES = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
NAMES = ["drone", "drone_top"]


def read_label(path: Path) -> Counter:
    count = Counter()
    if not path.exists():
        return count
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip():
            continue
        parts = line.split()
        try:
            valid = len(parts) == 5 and parts[0] in ("0", "1") and all(0 <= float(value) <= 1 for value in parts[1:])
        except ValueError:
            valid = False
        if not valid:
            sys.exit(f"{path.name} {number}번째 줄이 잘못됐어요: {line}\n라벨은 drone, drone_top 두 가지만 이 순서로 만들고 YOLO 형식으로 내보내 주세요.")
        count[int(parts[0])] += 1
    return count


def main() -> None:
    if len(sys.argv) != 4:
        sys.exit("사용법: python ml/prepare_dataset.py <사진 폴더> <라벨 폴더> <데이터셋 폴더>")
    images, labels, target = map(Path, sys.argv[1:])
    photos = sorted(path for path in images.iterdir() if path.suffix.lower() in IMAGE_TYPES)
    if len(photos) < 10:
        sys.exit(f"사진이 {len(photos)}장뿐이에요. 최소 10장, 되도록 300장 이상 준비해 주세요.")
    if target.exists():
        sys.exit(f"{target} 폴더가 이미 있어요. 지우거나 다른 이름을 써 주세요.")

    boxes = {photo: read_label(labels / f"{photo.stem}.txt") for photo in photos}
    total = sum(boxes.values(), Counter())
    for number, name in enumerate(NAMES):
        if not total[number]:
            sys.exit(f"{name} 박스가 하나도 없어요. 라벨 순서가 {', '.join(NAMES)}인지, 사진과 라벨 이름이 같은지 확인해 주세요.")
    if total[1] > total[0]:
        sys.exit("흰색 덮개가 드론보다 많아요. 라벨 순서가 뒤바뀌었는지 확인해 주세요.")

    random.Random(7).shuffle(photos)
    held_out = max(1, len(photos) // 5)
    for name, group in (("val", photos[:held_out]), ("train", photos[held_out:])):
        (target / "images" / name).mkdir(parents=True)
        (target / "labels" / name).mkdir(parents=True)
        for photo in group:
            shutil.copyfile(photo, target / "images" / name / photo.name)
            if boxes[photo]:
                shutil.copyfile(labels / f"{photo.stem}.txt", target / "labels" / name / f"{photo.stem}.txt")

    (target / "data.yaml").write_text(
        f"path: {target.resolve().as_posix()}\ntrain: images/train\nval: images/val\nnames:\n  0: {NAMES[0]}\n  1: {NAMES[1]}\n", encoding="utf-8"
    )
    empty = sum(1 for count in boxes.values() if not count)
    print(f"학습용 {len(photos) - held_out}장, 검사용 {held_out}장으로 나눴어요.")
    print(f"드론 박스 {total[0]}개, 흰색 덮개 박스 {total[1]}개, 아무것도 없는 사진 {empty}장")


if __name__ == "__main__":
    main()
