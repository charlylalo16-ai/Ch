# Mosaicos de mapa estilizados (calles, manzanas, un lago al suroeste) para las capturas sin conexión a OSM.
# python3 gen_tiles.py <outdir>  -> tiles/<z>_<x>_<y>.png para z 13..17 alrededor de Quiroga
import numpy as np, math, os, sys
from PIL import Image, ImageFilter
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'tiles'); os.makedirs(OUT, exist_ok=True)
LAT, LON = 19.6650, -101.5240
def tile_xy(lat, lon, z):
    n = 2 ** z; x = (lon + 180) / 360 * n; y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n; return x, y
cx18, cy18 = [v * 256 for v in tile_xy(LAT, LON, 18)]
def h(a, b):  # hash por manzana
    v = np.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - np.floor(v)
def render(z, tx, ty):
    s = 2 ** (18 - z)
    i, j = np.meshgrid(np.arange(256), np.arange(256))
    X = ((tx * 256 + i) * s - cx18); Y = ((ty * 256 + j) * s - cy18)   # px a z18 (~0.56 m) relativo al centro
    a = math.radians(9); U = X * math.cos(a) + Y * math.sin(a); V = -X * math.sin(a) + Y * math.cos(a)
    B = 150.0; bu, bv = np.floor(U / B), np.floor(V / B); fu, fv = U / B - bu, V / B - bv
    img = np.zeros((256, 256, 3)); img[:] = (242, 239, 233)
    hb = h(bu, bv)
    img[hb < .07] = (205, 232, 196)                       # parques
    img[(hb > .07) & (hb < .12)] = (232, 226, 214)
    sw = max(.02, 7 / B * (1 if z >= 16 else 1.3)) * (1 + 0.0 * s)
    main_u = (np.abs(((U / B) % 6) - 0) < sw * 2.2) | (np.abs(((U / B) % 6) - 6) < sw * 2.2)
    main_v = (np.abs(((V / B) % 7) - 0) < sw * 2.2) | (np.abs(((V / B) % 7) - 7) < sw * 2.2)
    street = (np.minimum(fu, 1 - fu) < sw) | (np.minimum(fv, 1 - fv) < sw)
    edge = (np.minimum(fu, 1 - fu) < sw * 1.5) | (np.minimum(fv, 1 - fv) < sw * 1.5)
    img[edge] = (214, 208, 198); img[street] = (255, 255, 255)
    img[main_u | main_v] = (252, 214, 140)
    # lago (suroeste)
    r = np.hypot((X + 5200) / 1.4, Y - 4800) + 380 * np.sin(X / 900) + 260 * np.cos(Y / 700)
    lake = r < 3600; img[lake] = (170, 211, 223)
    shore = (r >= 3600) & (r < 3800); img[shore] = (200, 225, 200)
    # carretera diagonal
    d = np.abs((X - Y * .35) - 2600) / math.hypot(1, .35)
    img[(d < 26) & ~lake] = (250, 196, 105)
    im = Image.fromarray(img.astype(np.uint8)).filter(ImageFilter.SMOOTH)
    im.save(os.path.join(OUT, f'{z}_{tx}_{ty}.png'), optimize=True)
cnt = 0
for z in range(13, 18):
    x0, y0 = tile_xy(LAT, LON, z); R = 5 if z <= 15 else 6
    for tx in range(int(x0) - R, int(x0) + R + 1):
        for ty in range(int(y0) - R, int(y0) + R + 1): render(z, tx, ty); cnt += 1
print('mosaicos:', cnt)
