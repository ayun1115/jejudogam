# shapes.txt → public/silhouettes/*.svg   (실행: python art/silhouettes/build.py)
import math, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'public', 'silhouettes')
f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def smooth(p, closed):
    n = len(p); at = (lambda i: p[i % n]) if closed else (lambda i: p[min(max(i, 0), n - 1)])
    d = f'M{f(p[0][0])} {f(p[0][1])}'
    for i in range(n if closed else n - 1):
        a, b, c, e = at(i - 1), at(i), at(i + 1), at(i + 2); k = 1 / 6
        d += f'C{f(b[0]+(c[0]-a[0])*k)} {f(b[1]+(c[1]-a[1])*k)} {f(c[0]-(e[0]-b[0])*k)} {f(c[1]-(e[1]-b[1])*k)} {f(c[0])} {f(c[1])}'
    return d + ('Z' if closed else '')
sharp = lambda p: 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in p) + 'Z'
def fuzzy(p):  # 산호처럼 들쭉날쭉한 가장자리
    q = []
    for i, a in enumerate(p):
        b = p[(i + 1) % len(p)]; L = math.dist(a, b); m = max(1, round(L / 16))
        if a[1] > 970 and b[1] > 970: q.append(a); continue
        for j in range(m):
            t = j / m; s = (9 + 5 * math.sin(i * 7 + j * 3)) * (1 if j % 2 else -.35)
            q.append((a[0] + (b[0]-a[0])*t + (b[1]-a[1])/L*s, a[1] + (b[1]-a[1])*t - (b[0]-a[0])/L*s))
    return q
def build(text):
    for block in re.split(r'^= ', text, flags=re.M)[1:]:
        head, *lines = block.strip().split('\n'); no, name, *opt = head.split(); items = []; axis = None
        for o in opt:
            if o.startswith('mirror='): axis = float(o[7:])
        for l in lines:
            k, *pts = l.split(); items.append((k, [tuple(map(float, q.split(','))) for q in pts]))
        if axis is not None:  # 사진에 반쪽만 보이면 대칭으로 이어요
            m = lambda p: [(2 * axis - x, y) for x, y in p]
            items = [(k, p + m(p)[::-1]) if k == 'B' else (k, p) for k, p in items] + [(k, m(p[:1]) + p[1:] if k == 'O' else m(p)) for k, p in items if k != 'B']
        bodies = [p for k, p in items if k in 'BPCR']; xs = [x for p in bodies for x, _ in p]; ys = [y for p in bodies for _, y in p]
        x0, y0, w, h = min(xs) - 6, min(ys) - 6, max(xs) - min(xs) + 12, max(ys) - min(ys) + 12; g = max(w, h) / 1000 * 13
        fills, mask = [], []
        for k, p in items:
            if k == 'B': fills.append(smooth(fuzzy(p) if 'fuzz' in opt else p, True))
            elif k == 'P': fills.append(sharp(p))
            elif k == 'G': mask.append(f'<path d="{smooth(p, False)}"/>')
            elif k == 'D': mask.append(f'<path d="{smooth(p, False)}" stroke-dasharray="{f(g*2.2)} {f(g*2.6)}"/>')
            elif k == 'O': mask.append(f'<ellipse cx="{f(p[0][0])}" cy="{f(p[0][1])}" rx="{f(p[1][0])}" ry="{f(p[1][1])}"/>')
            elif k == 'H': mask.append(f'<path d="{smooth(p, True)}" fill="#000" stroke="none"/>')
            else:
                d = smooth(p, True) if k == 'C' else sharp(p); fills.append(d); mask.append(f'<path d="{d}" fill="#fff"/>')
        box = f'x="{f(x0)}" y="{f(y0)}" width="{f(w)}" height="{f(h)}"'
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x0)} {f(y0)} {f(w)} {f(h)}"><mask id="m" maskUnits="userSpaceOnUse" {box}><rect {box} fill="#fff"/>'
               f'<g fill="none" stroke="#000" stroke-width="{f(g)}" stroke-linecap="round" stroke-linejoin="round">{"".join(mask)}</g></mask>'
               f'<g mask="url(#m)">{"".join(f"<path d={chr(34)}{d}{chr(34)}/>" for d in fills)}</g></svg>\n')
        open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8', newline='\n').write(svg); yield no, name
if __name__ == '__main__':
    done = list(build(open(os.path.join(HERE, 'shapes.txt'), encoding='utf-8').read())); print(len(done), '개:', ' '.join(n for _, n in done))
