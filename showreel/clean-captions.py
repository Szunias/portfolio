"""Takes the old burnt-in caption out of one clip of the finished reel.

Most original recordings are not in the repository, so the paper edition starts
from the delivered films. Three things are undone, and nothing else is touched:

1. Two encodes of the same edit (v2 and v3) are averaged, which cancels part of
   their compression noise.
2. The old dark gradient behind the caption is a known picture (libass draws it
   from editorial-captions.cjs), so it is divided out again row by row.
3. The letters are filled from neighbouring frames, where the moving picture has
   shown what was behind them. Where nothing ever moved, the gap between two
   letter edges is continued from its surroundings.

Called by render-paper.cjs with one JSON argument. Needs numpy and
opencv-contrib-python-headless.
"""
import json
import subprocess
import sys

import cv2
import numpy as np

W, H = 1920, 1080
TOP = 640            # first row the old gradient reaches
CHUNK, LAP = 250, 24  # frames held in memory at once, and their overlap
BLEED = 6            # how far the letters' colour reaches past their shape
DETAIL = (0.9, 1.8)  # luma levels of fine detail: below the first a plain bridge is best, above the second motion is


class Hole:
    """Push-pull interpolation across one fixed mask."""

    def __init__(self, valid, levels=6):
        self.w = [valid]
        for _ in range(levels):
            self.w.append(cv2.pyrDown(self.w[-1]))
        self.v3 = valid[..., None]

    def fill(self, img):
        c = img.shape[2]
        a = [img * self.v3]
        for w in self.w[1:]:
            a.append(cv2.pyrDown(a[-1]).reshape(w.shape + (c,)))
        out = a[-1] / np.maximum(self.w[-1], 1e-3)[..., None]
        for level in range(len(a) - 2, -1, -1):
            h, wd = self.w[level].shape
            up = cv2.pyrUp(out, dstsize=(wd, h)).reshape(h, wd, c)
            wl = self.w[level][..., None]
            k = np.clip(wl * 2.5, 0, 1)
            out = up * (1 - k) + (a[level] / np.maximum(wl, 1e-3)) * k
        return img * self.v3 + out * (1 - self.v3)


def gray8(img):
    g = img[..., 0]
    lo, hi = np.percentile(g, (1, 99))
    return np.clip((g - lo) * 235 / max(40, hi - lo) + 10, 0, 255).astype(np.uint8)


def anchor(img, hole, textured):
    """First frame of a shot: continue the picture into the letters."""
    src = np.clip(img, 0, 255).astype(np.uint8)
    src[hole] = 0
    dst = np.zeros_like(src)
    mode = cv2.xphoto.INPAINT_SHIFTMAP if textured else cv2.xphoto.INPAINT_FSR_FAST
    cv2.xphoto.inpaint(src, ((~hole) * 255).astype(np.uint8), dst, mode)
    return np.where(hole[..., None], dst.astype(np.float32), img)


def softness(calm, away):
    """1 where the picture around the letters is out of focus or empty, 0 where it has detail.

    calm: the frame with the letters bridged; away: 1 outside the letters and their rim.
    """
    size = (81, 61)
    y = calm[..., 0]
    fine = (y - cv2.GaussianBlur(y, (0, 0), 4)) * away
    share = np.maximum(cv2.boxFilter(away, -1, size), 0.05)
    detail = np.sqrt(np.maximum(cv2.boxFilter(fine * fine, -1, size) / share, 0))
    k = np.clip((DETAIL[1] - detail) / (DETAIL[1] - DETAIL[0]), 0, 1)
    return cv2.GaussianBlur(k * k * (3 - 2 * k), (0, 0), 6)[..., None]


def fill_letters(X, hole, firsts, textured, passes=3, tau=6.0, floor=50.0):
    """X: frames, rows, columns, YUV in 1/128 steps; firsts: where shots begin."""
    n, h, w, _ = X.shape
    valid = (~hole).astype(np.float32)
    H_ = Hole(valid)
    soft = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 0.8)
    soft[hole] = 1
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    frame = lambda i: X[i].astype(np.float32) / 128
    # the letters' colour is stored at half size and bleeds further than their shape
    rim = cv2.dilate(hole.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (BLEED * 2 + 1,) * 2)) > 0
    away = (~rim).astype(np.float32)
    wide = Hole(away)
    base, flat = np.empty_like(X), np.empty((n, h, w, 1), np.float32)
    for i in range(n):
        cur = frame(i)
        calm = np.clip(wide.fill(cur), 0, 255)
        flat[i] = softness(calm, away)
        # colour always, brightness only where there is nothing but coding noise to lose
        cur[..., 1:][rim] = calm[..., 1:][rim]
        cur[..., :1][rim] = (cur[..., :1] * (1 - flat[i]) + calm[..., :1] * flat[i])[rim]
        X[i] = cur * 128
        base[i] = np.clip(H_.fill(frame(i)), 0, 255) * 128
    lasts = [b - 1 for b in firsts[1:] + [n]]
    anchors = {i: anchor(frame(i), hole, textured(i)) for i in firsts}

    around = np.ones((61, 121), np.uint8)
    look = base
    for number in range(passes):
        dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM if number else cv2.DISOPTICAL_FLOW_PRESET_FAST)
        gray = [gray8(look[i].astype(np.float32) / 128) for i in range(n)]

        def sweep(order, starts):
            outs, ages, prev = np.empty_like(X), np.empty((n, h, w), np.uint8), None
            for i in order:
                cur = frame(i)
                if i in starts:
                    val, age = np.where(hole[..., None], starts[i], cur), np.where(hole, 40.0, 0.0)
                else:
                    flow = dis.calc(gray[i], gray[prev], None)
                    if not number:
                        flow = H_.fill(flow)
                    mx, my = gx + flow[..., 0], gy + flow[..., 1]
                    pv = cv2.remap(outs[prev].astype(np.float32) / 128, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
                    pa = cv2.remap(ages[prev].astype(np.float32), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=60)
                    # spread the mismatch on the rim across the letter, so no edge shows
                    d = H_.fill(np.dstack([cur - pv, np.abs(cur[..., 0] - pv[..., 0])]))
                    val = np.where(hole[..., None], pv + d[..., :3], cur)
                    older = np.where(pa < 32, pa + 1, pa) + np.clip(d[..., 3] - 2, 0, 20) * 0.6
                    age = np.where(hole, np.minimum(older, 60), 0)
                outs[i], ages[i], prev = np.clip(val, 0, 255) * 128, np.round(age), i
            return outs, ages

        fw, fa = sweep(range(n), anchors)
        ends = {last: fw[last].astype(np.float32) / 128 for last in lasts}
        bw, ba = sweep(range(n - 1, -1, -1), ends)
        out = np.empty_like(X)
        for i in range(n):
            # a soft leash: far brighter or darker than everything around it cannot be right
            cur = frame(i)
            low = cv2.blur(cv2.erode(np.where(hole[..., None], 255, cur), around), (41, 41)) - 5
            high = cv2.blur(cv2.dilate(np.where(hole[..., None], 0, cur), around), (41, 41)) + 5
            wf = np.exp(-fa[i].astype(np.float32) / tau) + 1e-9
            wb = np.exp(-ba[i].astype(np.float32) / tau) + 1e-9
            ws = np.exp(-floor / tau)
            v = (fw[i] * wf[..., None] + bw[i] * wb[..., None] + base[i] * ws) / (wf + wb + ws)[..., None]
            v = v * (1 - flat[i]) + base[i] * flat[i]
            v = np.clip(v, low * 128, high * 128)
            out[i] = np.clip(X[i] * (1 - soft[..., None]) + v * soft[..., None], 0, 65535)
        look = out
    return look


def decode(path, start, count):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-ss', f'{start / 60:.6f}', '-i', path, '-frames:v', str(count),
                          '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], stdout=subprocess.PIPE)
    size = W * H * 3 // 2
    for _ in range(count):
        data = p.stdout.read(size)
        if len(data) < size:
            raise SystemExit(f'{path} ended early')
        yield np.frombuffer(data, np.uint8)
    p.stdout.close()
    p.wait()


FINE = 16


def undo(plane):
    """plane: rows x 256 results; returns rows x (values in 1/16 steps) of originals."""
    want = np.arange(255 * FINE + 1) / FINE
    back = np.empty((len(plane), len(want)), np.float32)
    done = {}
    for y, row in enumerate(plane):
        key = row.tobytes()
        if key not in done:
            made, where = np.unique(row[16:241], return_inverse=True)
            source = np.bincount(where, np.arange(16, 241)) / np.bincount(where)
            slope = (source[-1] - source[0]) / (float(made[-1]) - made[0])
            line = np.interp(want, made, source)
            line = np.where(want < made[0], source[0] + (want - made[0]) * slope, line)
            done[key] = np.where(want > made[-1], source[-1] + (want - made[-1]) * slope, line)
        back[y] = done[key]
    return back


def main():
    job = json.loads(sys.argv[1])
    cv2.setNumThreads(job.get('threads', 3))
    count = job['frames']

    # the old caption as drawn on black and on white gives its exact coverage
    black, white = (cv2.imread(job[k]).astype(np.float32) for k in ('black', 'white'))
    cover = 1 - (white - black).mean(2) / 255
    shade = cover[:, 1200:1201]
    text = np.clip((cover - shade) / (1 - shade), 0, 1)[TOP:] > 0.012
    p = cv2.GaussianBlur(shade, (1, 31), 6)[TOP:, 0]
    h = H - TOP
    luma = slice(W * TOP, W * H)
    chroma = [slice(W * H * s // 4 + 960 * TOP // 2, W * H * s // 4 + 960 * H // 2) for s in (4, 5)]

    tables = {}  # frame number -> what the gradient made of every value, turned around
    for ramp in job['ramps']:
        data = np.fromfile(ramp['file'], np.uint8).reshape(ramp['count'], -1)
        for i, seen in enumerate(data):
            planes = [seen[luma].reshape(h, W)[:, 901:901 + 768:3], *(seen[part].reshape(h // 2, 960)[:, 450:706] for part in chroma)]
            tables[ramp['start'] + i] = [undo(plane) for plane in planes]
    first, steady, last = (ramp['start'] for ramp in job['ramps'])

    def lit(frame, i):
        """Undo the gradient on frame i, in place."""
        if not first <= i < last + 14:
            return frame
        table = tables[i if i in tables else steady]
        for part, width, rows in zip([luma, *chroma], (W, 960, 960), table):
            plane = frame[part].reshape(-1, width)
            at = np.clip(np.rint(plane * FINE), 0, 255 * FINE).astype(np.int64)
            at += np.arange(len(plane))[:, None] * rows.shape[1]
            frame[part] = rows.ravel()[at].ravel()
        return frame

    ys, xs = np.where(text)
    boxes = []
    for lo, hi in ((0, 1200), (1200, W)):
        m = (xs >= lo) & (xs < hi)
        pad = 40
        boxes.append((max(0, (xs[m].min() - pad) // 16 * 16), max(0, (ys[m].min() - pad) // 16 * 16),
                      min(W, (xs[m].max() + pad + 15) // 16 * 16), min(h, (ys[m].max() + pad + 7) // 8 * 8)))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    # slits between two letters are too narrow to hold clean picture, so they are filled as well
    gap = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    holes = [cv2.morphologyEx(cv2.dilate(text[y0:y1, x0:x1].astype(np.uint8), kernel), cv2.MORPH_CLOSE, gap) > 0
             for x0, y0, x1, y1 in boxes]
    cuts = set(job['cuts'])
    shown = job['caption']  # first and last second of the old caption, from the clip's start

    def pictures():
        """Lit frames; a frame that was only repeated for 60 fps is averaged with its copies."""
        streams = [decode(s['path'], s['start'], count) for s in job['films']]
        first, copies, total, seen = 0, 0, None, None
        for i, same in enumerate(zip(*streams)):
            t = i / 60
            k = float(np.clip((t - shown[0]) / 0.18, 0, 1) * np.clip((shown[1] - t) / 0.16, 0, 1))
            frame = np.mean([s.astype(np.float32) for s, film in zip(same, job['films']) if i >= film.get('from', 0)], axis=0)
            view = cv2.resize(frame[:W * H].reshape(H, W), (192, 108), interpolation=cv2.INTER_AREA)
            lit(frame, i)
            if copies and i not in cuts and k in (0.0, 1.0) and np.abs(view - seen).max() < 1.6:
                total += frame
                copies += 1
                continue
            if copies:
                yield first, copies, total / copies, first in cuts
            first, copies, total, seen = i, 1, frame, view
        yield first, copies, total / copies, first in cuts

    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', f'{W}x{H}', '-r', '60', '-i', '-',
                            '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-threads', '2', job['out']], stdin=subprocess.PIPE)
    grain = np.random.default_rng(1).random(W * H * 3 // 2, dtype=np.float32)  # one fixed dither: dark gradients must not band

    def part_of(frame, box):
        x0, y0, x1, y1 = box
        planes = [frame[luma].reshape(h, W)[y0:y1, x0:x1]]
        for part in chroma:
            planes.append(cv2.resize(frame[part].reshape(h // 2, 960)[y0 // 2:y1 // 2, x0 // 2:x1 // 2], (x1 - x0, y1 - y0), interpolation=cv2.INTER_LINEAR))
        return (np.clip(np.dstack(planes), 0, 255) * 128).astype(np.uint16)

    def flush(batch, rois, lead, final, tail):
        """Fill a chunk, blend with the previous chunk's tail, write what is settled."""
        filled = []
        firsts = sorted({0} | {j for j, item in enumerate(batch) if item[3]})
        textured = lambda j: any(a <= batch[j][0] < b for a, b in job.get('textured', []))
        for r, hole in enumerate(holes):
            res = fill_letters(np.stack(rois[r]), hole, firsts, textured)
            if tail:
                for j in range(lead):
                    k = (j + 1) / (lead + 1)
                    res[j] = tail[r][j] * (1 - k) + res[j] * k
            filled.append(res)
        print(f'  {job["id"]}: up to frame {batch[-1][0]} of {count}, shots from {[batch[j][0] for j in firsts]}', flush=True)
        keep = len(batch) if final else len(batch) - LAP
        for j in range(keep):
            whole = batch[j][2].astype(np.float32) / 16
            y, u, v = whole[luma].reshape(h, W), whole[chroma[0]].reshape(h // 2, 960), whole[chroma[1]].reshape(h // 2, 960)
            for r, (x0, y0, x1, y1) in enumerate(boxes):
                res = filled[r][j].astype(np.float32) / 128
                touched = cv2.dilate(holes[r].astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (BLEED * 2 + 5,) * 2)) > 0
                y[y0:y1, x0:x1][touched] = res[..., 0][touched]
                half = cv2.resize(res[..., 1:], ((x1 - x0) // 2, (y1 - y0) // 2), interpolation=cv2.INTER_AREA)
                hit = touched[::2, ::2]
                box = (slice(y0 // 2, y1 // 2), slice(x0 // 2, x1 // 2))
                u[box][hit] = half[..., 0][hit]
                v[box][hit] = half[..., 1][hit]
            data = np.clip(whole + grain, 0, 255).astype(np.uint8).tobytes()
            for _ in range(batch[j][1]):
                out.stdin.write(data)
        return None if final else [f[keep:].astype(np.float32) for f in filled]

    batch, rois, tail, lead = [], [[] for _ in boxes], None, 0
    for first, copies, frame, cutting in pictures():
        if len(batch) == CHUNK:
            tail = flush(batch, rois, lead, False, tail)
            batch, rois, lead = batch[-LAP:], [r[-LAP:] for r in rois], LAP
        batch.append((first, copies, np.clip(frame * 16, 0, 65535).astype(np.uint16), cutting))
        for r, box in enumerate(boxes):
            rois[r].append(part_of(frame, box))
    flush(batch, rois, lead, True, tail)
    out.stdin.close()
    if out.wait():
        raise SystemExit('ffmpeg could not write the cleaned clip')


main()
