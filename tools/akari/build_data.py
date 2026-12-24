#!/usr/bin/env python3
"""トップページの3D「熊本の灯り」で使う地形・灯り・線のデータを作る。

元データ（すべて公式の配布元。サイト内に出典を表示している）
  地形      AWS Terrain Tiles (terrarium, z10)   src/dem/10_{x}_{y}.png
  夜の灯り  NASA GIBS VIIRS Black Marble 2016 (z8)  src/nl/8_{x}_{y}.png
  県・市町村 国土数値情報 行政区域データ 2025年    src/n03*/N03-20250101_{40,41,42,43,46}.geojson
  新幹線    国土数値情報 鉄道データ 2024年        src/n02/UTF-8/N02-24_*.geojson

使い方  python3 tools/akari/build_data.py <元データのフォルダ> public/akari
必要     numpy scipy pillow shapely
"""
import glob, gzip, json, math, re, struct, sys
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from shapely.geometry import LineString, MultiPolygon, Polygon, shape
from shapely.ops import linemerge, unary_union

LON0, LAT0 = 130.70, 32.80                       # 平面座標の原点（熊本市）
KX = 111.320 * math.cos(math.radians(LAT0))      # 経度1度のkm
KY = 110.90                                      # 緯度1度のkm
BOX = (-165.0, 150.0, -135.0, 125.0)             # 西・東・南・北（km）
INNER = (-75.0, 65.0, -80.0, 50.0)               # 熊本県のまわり
RES = 0.1                                        # 作業用の格子（km）


def merc(lon, lat, z):
    n = 256 * 2 ** z
    la = np.radians(lat)
    return (lon + 180) / 360 * n, (1 - np.log(np.tan(la) + 1 / np.cos(la)) / np.pi) / 2 * n


def mosaic(folder, z):
    tiles = []
    for f in glob.glob(f'{folder}/{z}_*_*.png'):
        x, y = map(int, re.findall(rf'{z}_(\d+)_(\d+)\.png$', f)[0])
        tiles.append((x, y, f))
    x0, y0 = min(t[0] for t in tiles), min(t[1] for t in tiles)
    x1, y1 = max(t[0] for t in tiles), max(t[1] for t in tiles)
    out = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256, 3), np.uint8)
    for x, y, f in tiles:
        out[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = np.asarray(Image.open(f).convert('RGB'))
    return out.astype(np.float32), x0, y0


def polygons(geo):
    if not geo:
        return []
    return [geo['coordinates']] if geo['type'] == 'Polygon' else geo['coordinates']


def to_km(lonlat):
    a = np.asarray(lonlat, dtype=float)[:, :2]
    return np.stack([(a[:, 0] - LON0) * KX, (a[:, 1] - LAT0) * KY], 1)


def base(src):
    w, h = int(round((BOX[1] - BOX[0]) / RES)), int(round((BOX[3] - BOX[2]) / RES))
    xs, ys = BOX[0] + (np.arange(w) + .5) * RES, BOX[3] - (np.arange(h) + .5) * RES
    lon, lat = LON0 + xs / KX, LAT0 + ys / KY

    def sample(img, x0, y0, z):
        px, _ = merc(lon, LAT0, z)
        _, py = merc(LON0, lat, z)
        g = np.meshgrid(py - y0 * 256 - .5, px - x0 * 256 - .5, indexing='ij')
        return nd.map_coordinates(img, g, order=1, mode='nearest').astype(np.float32)

    t, x0, y0 = mosaic(src / 'dem', 10)
    height = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
    median = nd.median_filter(height, 5)
    height = np.where((np.abs(height - median) > 250) | (height > 1800), median, height)  # 元データの異常点を除く
    dem = sample(height, x0, y0, 10)

    mask = Image.new('L', (w, h), 0)
    draw = ImageDraw.Draw(mask)
    for f in sorted(src.glob('n03*/N03-*.geojson')):
        for feature in json.loads(f.read_text())['features']:
            for p in polygons(feature['geometry']):
                for i, ring in enumerate(p):
                    k = to_km(ring)
                    x, y = (k[:, 0] - BOX[0]) / RES, (BOX[3] - k[:, 1]) / RES
                    if len(k) < 3 or x.max() < 0 or y.max() < 0 or x.min() > w or y.min() > h:
                        continue
                    draw.polygon(list(map(tuple, np.stack([x, y], 1))), fill=0 if i else 255)
    official = np.asarray(mask) > 0
    gx, gy = np.meshgrid(xs, ys)
    near = nd.binary_dilation(official, iterations=25)
    by_dem = nd.binary_opening(dem > 4, iterations=1) | (nd.binary_opening(dem > 1, iterations=2) & ~near & ((gx > 25) | (gy > 95)))
    land = nd.binary_closing(official | by_dem, iterations=3) | official
    label, n = nd.label(land)
    land = np.concatenate([[False], nd.sum(land, label, range(1, n + 1)) > 12])[label]
    coast = (nd.distance_transform_edt(land) - nd.distance_transform_edt(~land)) * RES
    height = np.where(land, np.maximum(dem, 1), 0).astype(np.float32)

    n, x0, y0 = mosaic(src / 'nl', 8)
    light = sample(n[..., 0] * .35 + n[..., 1] * .45 + n[..., 2] * .2, x0, y0, 8)
    light = np.clip(light - 17, 0, 238) / 238
    return height, coast.astype(np.float32), light


def cut(a, box):
    r = lambda v: int(round(v / RES))
    return a[r(BOX[3] - box[3]):r(BOX[3] - box[2]), r(box[0] - BOX[0]):r(box[1] - BOX[0])]


def grid(a, box, cell):
    a = cut(a, box)
    w, h = int(round((box[1] - box[0]) / cell)), int(round((box[3] - box[2]) / cell))
    sy, sx = a.shape[0] / h, a.shape[1] / w
    a = nd.gaussian_filter(a, (sy * .40, sx * .40))
    g = np.meshgrid((np.arange(h) + .5) * sy - .5, (np.arange(w) + .5) * sx - .5, indexing='ij')
    return nd.map_coordinates(a, g, order=1, mode='nearest')


def encode(q):
    """平面予測との差を0に近い順の番号に直し、下位・上位の順に並べる（gzipでよく縮む）"""
    q = np.round(q).astype(np.int32)
    p = np.zeros_like(q)
    p[1:, 1:] = q[1:, :-1] + q[:-1, 1:] - q[:-1, :-1]
    p[0, 1:], p[1:, 0] = q[0, :-1], q[:-1, 0]
    e = q - p
    z = np.where(e >= 0, 2 * e, -2 * e - 1).astype(np.uint16)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def ints(xy, unit):
    q = np.round(np.asarray(xy) / unit).astype(int)
    keep = np.concatenate([[True], np.any(np.diff(q, axis=0) != 0, axis=1)])
    q = q[keep]
    return np.concatenate([q[:1], np.diff(q, axis=0)]).ravel().tolist()


def municipalities(src):
    names = {}
    for f in json.loads(next(src.glob('n03/N03-*_43.geojson')).read_text())['features']:
        p = f['properties']
        g = [Polygon(to_km(r[0]), [to_km(h) for h in r[1:]]) for r in polygons(f['geometry'])]
        names.setdefault(p['N03_004'], []).extend(x if x.is_valid else x.buffer(0) for x in g)
    order = list(names)
    return order, [unary_union(names[k]) for k in order]


def lines(src):
    order, polys = municipalities(src)
    pref = unary_union(polys).buffer(.02).buffer(-.02)
    rings = [r for r in (pref.geoms if isinstance(pref, MultiPolygon) else [pref]) if r.area > 2.5]
    rings.sort(key=lambda r: -r.area)
    outline = [ints(Polygon(r.exterior).simplify(.22).exterior.coords, .05) for r in rings]

    rail = json.loads((src / 'n02/UTF-8/N02-24_RailroadSection.geojson').read_text())
    seg = [LineString(to_km(f['geometry']['coordinates'])) for f in rail['features'] if f['properties']['N02_003'] == '九州新幹線']
    line = linemerge(shapely.set_precision(unary_union(seg), .001))
    if line.geom_type != 'LineString':
        # 駅の中の短い側線を除き、端どうしを北から順につなぐ
        parts = sorted((g for g in line.geoms if g.length > .6), key=lambda g: -max(g.coords[0][1], g.coords[-1][1]))
        path = []
        for g in parts:
            c = list(g.coords)
            if c[0][1] < c[-1][1]:
                c.reverse()
            path += [p for p in c if not path or p[1] < path[-1][1] + .4]
        line = LineString(path)
    c = np.asarray(line.coords)
    if c[0][1] < c[-1][1]:
        c = c[::-1]
    c = c[(c[:, 1] > BOX[2] + 2) & (c[:, 1] < BOX[3] - 2)]
    shinkansen = ints(LineString(c).simplify(.06).coords, .05)

    towns = {}
    simple = shapely.coverage_simplify(polys, .32)
    for name, g in zip(order, simple):
        g = [p for p in (g.geoms if isinstance(g, MultiPolygon) else [g]) if p.area > 1.2]
        g.sort(key=lambda p: -p.area)
        towns[name] = [ints(p.exterior.coords, .1) for p in g[:14]]
    return outline, shinkansen, towns


def figures(font):
    """数字の形（1ビットの点の集まり）"""
    out = {}
    for text in ('100', '4.8', '300'):
        f = ImageFont.truetype(font, 220, index=1)
        im = Image.new('L', (560, 260), 0)
        ImageDraw.Draw(im).text((280, 130), text, font=f, fill=255, anchor='mm')
        im = im.crop(im.getbbox())
        im = im.resize((round(im.width * 132 / 220), round(im.height * 132 / 220)), Image.LANCZOS)
        a = np.asarray(im) > 110
        out[text] = (a.shape[1], a.shape[0], np.packbits(a).tobytes())
    return out


def write(path, spec, height, coast, light, outline, shinkansen, figs):
    body, grids = b'', {}
    for name, a, box, cell, q in (
        ('hi', height, INNER, spec['hi'], lambda g: g / 5),
        ('ho', height, BOX, spec['ho'], lambda g: g / 6),
        ('ci', coast, INNER, spec['ci'], lambda g: np.clip(g / (spec['ci'] * 3), -1, 1) * 15 + 15),
        ('co', coast, BOX, spec['co'], lambda g: np.clip(g / (spec['co'] * 3), -1, 1) * 15 + 15),
        ('li', light, BOX, spec['li'], lambda g: np.sqrt(np.clip(g, 0, 1)) * 31),
    ):
        g = grid(a, box, cell)
        b = encode(q(g))
        grids[name] = {'w': g.shape[1], 'h': g.shape[0], 'x': box[0], 'y': box[3], 'c': cell, 'o': len(body)}
        body += b
    shapes = {}
    for k, (w, h, b) in figs.items():
        shapes[k] = {'w': w, 'h': h, 'o': len(body)}
        body += b
    head = json.dumps({'v': 1, 'grids': grids, 'shapes': shapes, 'unit': .05, 'outline': outline, 'rail': shinkansen}, separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    raw = struct.pack('<I', len(head)) + head + body
    data = gzip.compress(raw, 9, mtime=0)
    path.write_bytes(data)
    print(path, len(raw), '->', len(data))


def main():
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    font = sys.argv[3] if len(sys.argv) > 3 else '/System/Library/Fonts/HelveticaNeue.ttc'
    out.mkdir(parents=True, exist_ok=True)
    height, coast, light = base(src)
    print('height', height.max(), 'light', light.max())
    outline, shinkansen, towns = lines(src)
    print('outline', len(outline), sum(map(len, outline)) // 2, 'rail', len(shinkansen) // 2, 'towns', len(towns), sum(len(r) for t in towns.values() for r in t) // 2)
    figs = figures(font)
    write(out / 'kumamoto-l.bin', dict(hi=.2, ho=.8, ci=.25, co=1., li=.5), height, coast, light, outline, shinkansen, figs)
    write(out / 'kumamoto-s.bin', dict(hi=.35, ho=1.4, ci=.4, co=1.4, li=.7), height, coast, light, outline, shinkansen, figs)
    (out / 'towns.json').write_text(json.dumps({'unit': .1, 'towns': towns}, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main()
