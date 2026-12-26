import argparse
import sys
from pathlib import Path
from PIL import Image, ImageOps

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tiff"}


def build_output_dir(input_dir: Path, max_width: int, max_height: int) -> Path:
    # 若輸入是 "a/b/cardBg"，輸出會是 "a/b/cardBg_smaller1920x1080"
    suffix = f"_smaller{max_width}x{max_height}"
    return input_dir.parent / f"{input_dir.name}{suffix}"


def process_folder(
    input_dir: str | Path,
    output_dir: str | Path | None = None,
    max_width: int = 1920,
    max_height: int = 1080,
    jpeg_quality: int = 85,
    webp_quality: int = 85,
    keep_names: bool = True,
    prefix: str = "image",
) -> Path:
    src_dir = Path(input_dir).resolve()
    if not src_dir.is_dir():
        raise FileNotFoundError(f"找不到輸入資料夾：{src_dir}")

    dst_dir = (
        Path(output_dir).resolve()
        if output_dir is not None
        else build_output_dir(src_dir, max_width, max_height)
    )
    dst_dir.mkdir(parents=True, exist_ok=True)

    files = sorted(
        (p for p in src_dir.iterdir() if p.is_file() and p.suffix.lower() in VALID_EXTENSIONS),
        key=lambda p: p.name.lower(),
    )

    resized_count = 0
    kept_size_count = 0
    saved_count = 0

    for file_path in files:
        ext = file_path.suffix.lower()
        if keep_names:
            out_name = file_path.name
        else:
            out_name = f"{prefix}{saved_count + 1:05d}{ext}"

        output_path = dst_dir / out_name

        try:
            with Image.open(file_path) as raw_img:
                img = ImageOps.exif_transpose(raw_img)
                orig_w, orig_h = img.size
                should_resize = orig_w > max_width or orig_h > max_height

                if should_resize:
                    img.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)

                save_kwargs: dict = {}
                target_ext = ext

                if ext in {".jpg", ".jpeg"}:
                    if img.mode in {"RGBA", "LA", "P"}:
                        rgba = img.convert("RGBA")
                        bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
                        img = Image.alpha_composite(bg, rgba).convert("RGB")
                    elif img.mode != "RGB":
                        img = img.convert("RGB")
                    save_kwargs = {"quality": jpeg_quality, "optimize": True, "progressive": True}
                elif ext == ".webp":
                    save_kwargs = {"quality": webp_quality, "method": 4}
                elif ext == ".png":
                    save_kwargs = {"optimize": True}
                else:
                    # bmp / tiff 轉成 png 較適合網頁輪播牆與貼紙素材
                    target_ext = ".png"
                    output_path = output_path.with_suffix(".png")
                    save_kwargs = {"optimize": True}

                img.save(output_path, **save_kwargs)

                saved_count += 1
                if should_resize:
                    resized_count += 1
                    print(f"[縮圖] {file_path.name} -> {output_path.name} ({orig_w}x{orig_h} -> {img.width}x{img.height})")
                else:
                    kept_size_count += 1
                    print(f"[保留] {file_path.name} -> {output_path.name} ({orig_w}x{orig_h})")

        except Exception as exc:
            print(f"[錯誤] {file_path.name}：{exc}")

    print(
        f"\n完成！輸出至：{dst_dir}\n"
        f"共處理 {saved_count} 個檔案（縮圖 {resized_count}、維持尺寸 {kept_size_count}）。"
    )
    return dst_dir


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="將資料夾內的圖片/卡片/貼紙等比縮放，並輸出至 <原資料夾>_smaller<寬>x<高>"
    )
    parser.add_argument("input_dir", help="來源資料夾路徑（例如 ./cardBg 或 ./photos）")
    parser.add_argument("-o", "--output-dir", default=None, help="自訂輸出資料夾路徑（預設自動加後綴）")
    parser.add_argument("--max-width", type=int, default=1920, help="最大寬度（預設 1920）")
    parser.add_argument("--max-height", type=int, default=1080, help="最大高度（預設 1080）")
    parser.add_argument("--jpeg-quality", type=int, default=85, help="JPEG 品質 1-95（預設 85）")
    parser.add_argument("--webp-quality", type=int, default=85, help="WebP 品質 1-95（預設 85）")
    parser.add_argument(
        "--sequence",
        action="store_true",
        help="改用流水號檔名（預設保留原檔名，適合卡片模板與貼紙）",
    )
    parser.add_argument("--prefix", default="image", help="流水號前綴（搭配 --sequence 使用）")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    try:
        process_folder(
            input_dir=args.input_dir,
            output_dir=args.output_dir,
            max_width=args.max_width,
            max_height=args.max_height,
            jpeg_quality=args.jpeg_quality,
            webp_quality=args.webp_quality,
            keep_names=not args.sequence,
            prefix=args.prefix,
        )
    except FileNotFoundError as exc:
        print(f"錯誤：{exc}")
        sys.exit(1)
