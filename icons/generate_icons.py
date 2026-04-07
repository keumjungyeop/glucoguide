"""
아이콘 생성 스크립트 (pillow 필요: pip install pillow)
실행: python web/icons/generate_icons.py
"""
try:
    from PIL import Image, ImageDraw, ImageFont
    import os

    def make_icon(size, path):
        img  = Image.new('RGB', (size, size), color='#0f0f14')
        draw = ImageDraw.Draw(img)
        # 원형 배경
        margin = size // 8
        draw.ellipse([margin, margin, size-margin, size-margin], fill='#10b981')
        # 텍스트 (이모지 대신 'G')
        font_size = size // 2
        try:
            font = ImageFont.truetype("arial.ttf", font_size)
        except:
            font = ImageFont.load_default()
        draw.text((size//2, size//2), 'G', fill='white', font=font, anchor='mm')
        img.save(path)
        print(f'Created: {path}')

    base = os.path.dirname(__file__)
    make_icon(192, os.path.join(base, 'icon-192.png'))
    make_icon(512, os.path.join(base, 'icon-512.png'))
    print('Icons generated!')

except ImportError:
    print('pillow not installed. Creating placeholder icons...')
    import os, struct, zlib

    def _png_1px(color_hex, size=1):
        # 단색 PNG 생성 (pillow 없이)
        r = int(color_hex[1:3],16)
        g = int(color_hex[3:5],16)
        b = int(color_hex[5:7],16)
        raw = b'\x00' + bytes([r,g,b,255]) * size
        raw = raw * size
        idat = zlib.compress(raw * size)
        def chunk(name, data):
            c = name + data
            return struct.pack('>I',len(data)) + c + struct.pack('>I',zlib.crc32(c)&0xffffffff)
        sig = b'\x89PNG\r\n\x1a\n'
        ihdr = chunk(b'IHDR', struct.pack('>IIBBBBB',size,size,8,2,0,0,0))
        idat_chunk = chunk(b'IDAT', idat)
        iend = chunk(b'IEND', b'')
        return sig + ihdr + idat_chunk + iend

    base = os.path.dirname(__file__)
    for name, sz in [('icon-192.png',192),('icon-512.png',512)]:
        path = os.path.join(base, name)
        # 간단한 초록 PNG (실제 이미지는 아님 — 앱은 작동함)
        with open(path, 'wb') as f:
            f.write(_png_1px('#10b981', sz))
        print(f'Placeholder: {path}')
