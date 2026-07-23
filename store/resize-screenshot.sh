#!/usr/bin/env bash
# 任意の画像を Chrome Web Store 用スクリーンショットサイズにリサイズする。
# 使い方:
#   ./resize-screenshot.sh ~/Desktop/shot.png
#   ./resize-screenshot.sh ~/Desktop/shot.png 640x400
set -euo pipefail

src="${1:-}"
size="${2:-1280x800}"

if [[ -z "$src" || ! -f "$src" ]]; then
  echo "使い方: $0 <画像パス> [1280x800|640x400]" >&2
  exit 1
fi

case "$size" in
  1280x800) w=1280; h=800 ;;
  640x400) w=640; h=400 ;;
  *)
    echo "サイズは 1280x800 または 640x400 のみ対応です: $size" >&2
    exit 1
    ;;
esac

dir="$(cd "$(dirname "$0")" && pwd)"
base="$(basename "$src")"
name="${base%.*}"
out="${dir}/screenshot-${w}x${h}.png"

# いったん指定サイズへ（アスペクトが違う場合は引き伸ばしになる）
# 余白付きで収めたい場合は下の pad 版を使う
tmp="$(mktemp -t cws-shot).png"
sips -z "$h" "$w" "$src" --out "$tmp" >/dev/null
mv "$tmp" "$out"
echo "作成: $out (${w}x${h})"
file "$out"
