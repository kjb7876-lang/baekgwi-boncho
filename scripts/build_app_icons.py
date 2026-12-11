#!/usr/bin/env python3
"""안드로이드 앱 아이콘(app/android/.../mipmap-*)을 게임의 홈 화면 아이콘에서 만든다.

원본은 src/shell.html 의 apple-touch-icon(180px PNG, 약탕기 낙관)이다. 별도 원본 파일이 없어 그대로 키운다.
스토어 등록용 512px 아이콘은 이보다 큰 원본이 있어야 선명하다(지금은 만들지 않는다).
사용: python3 scripts/build_app_icons.py   (Pillow 필요: pip install pillow)
"""
import base64, io, os, re
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RES = os.path.join(ROOT, 'app/android/app/src/main/res')
BG = (0x17, 0x2A, 0x24)  # 아이콘 바탕색. values/ic_launcher_background.xml 과 같다.


def source():
    html = open(os.path.join(ROOT, 'src/shell.html'), encoding='utf-8').read()
    m = re.search(r'rel="apple-touch-icon" href="data:image/png;base64,([^"]+)"', html)
    if not m:
        raise SystemExit('apple-touch-icon not found in src/shell.html')
    im = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB')
    corner = im.getpixel((1, 1))
    if max(abs(a - b) for a, b in zip(corner, BG)) > 4:
        raise SystemExit('icon background changed: %r; update BG and ic_launcher_background.xml' % (corner,))
    return im


def mask(im, shape):
    s = im.size[0] * 4
    m = Image.new('L', (s, s), 0)
    d = ImageDraw.Draw(m)
    if shape == 'circle':
        d.ellipse((0, 0, s - 1, s - 1), fill=255)
    else:
        d.rounded_rectangle((0, 0, s - 1, s - 1), int(s * .18), fill=255)
    out = im.convert('RGBA')
    out.putalpha(m.resize(im.size, Image.LANCZOS))
    return out


def centred(im, size, scale):
    base = Image.new('RGB', (size, size), BG)
    a = int(size * scale)
    base.paste(im.resize((a, a), Image.LANCZOS), ((size - a) // 2, (size - a) // 2))
    return base


def main():
    src = source()
    n = 0
    for name, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
        d = os.path.join(RES, 'mipmap-' + name)
        os.makedirs(d, exist_ok=True)
        mask(src.resize((px, px), Image.LANCZOS), 'square').save(os.path.join(d, 'ic_launcher.png'), optimize=True)
        mask(centred(src, px, .9), 'circle').save(os.path.join(d, 'ic_launcher_round.png'), optimize=True)
        # 적응형 전경: 108dp 중 가운데 66dp 만 확실히 보인다
        centred(src, px * 108 // 48, .66).save(os.path.join(d, 'ic_launcher_foreground.png'), optimize=True)
        n += 3
    print('android icons: %d files' % n)


if __name__ == '__main__':
    main()
