import os
os.environ["OPENCV_VIDEOIO_MSMF_ENABLE_HW_TRANSFORMS"] = "0"  # cegah layar hitam di MSMF

import math
import random
import time
import urllib.request

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision

# ------------------------------------------------------------ pengaturan ---
DISPLAY_WIDTH = 480         # ukuran jendela tampilan (lebih kecil = lebih ringan)
PROCESS_WIDTH = 288         # lebar gambar untuk deteksi & segmentasi (tetap halus & ringan)
DETECT_EVERY = 4            # jalankan deteksi tiap N frame (naikkan ke 5 kalau masih berat)
HOLD_TIME = 0.14            # efek tetap aktif sebentar setelah gestur hilang
WIN = "Hand Effects"

# sakelar optimasi efek berat (False = lebih ringan & halus)
ENABLE_DISCO_GLOW = False
ENABLE_STROBE = False

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
HAND_MODEL_PATH = os.path.join(BASE_DIR, "hand_landmarker.task")
SEG_MODEL_PATH = os.path.join(BASE_DIR, "selfie_segmenter.tflite")

HAND_MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/"
    "hand_landmarker/float16/1/hand_landmarker.task"
)
SEG_MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/image_segmenter/"
    "selfie_segmenter/float16/latest/selfie_segmenter.tflite"
)

HAND_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4),
    (0, 5), (5, 6), (6, 7), (7, 8),
    (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16),
    (13, 17), (17, 18), (18, 19), (19, 20),
    (0, 17),
]

# --- pengaturan efek love ---
HEART_SPAWN_EVERY = 4       # hati muncul tiap N frame
HEART_MAX_PARTICLES = 28    # batas maksimal partikel love di layar

TIPS = [4, 8, 12, 16, 20]
PIPS = [2, 6, 10, 14, 18]
FINGER_NAMES = ["Jempol", "Telunjuk", "Tengah", "Manis", "Kelingking"]

# ---------------------------------------------------------------- kamera ---
BACKENDS = [("DSHOW", cv2.CAP_DSHOW), ("MSMF", cv2.CAP_MSMF), ("AUTO", cv2.CAP_ANY)]
FORMATS = ["MJPG", None, "YUY2"]
SIZES = [(640, 480), (1280, 720), (1920, 1080)]
MAX_INDEX = 6  # cek kamera index 0 sampai 5


def ensure_model(path, url, label, required=True):
    """Pastikan file model tersedia secara lokal; hapus file kosong jika gagal unduh."""
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    print(f"Mengunduh model {label} ke {path} ...")
    try:
        urllib.request.urlretrieve(url, path)
        return path
    except Exception as e:
        if os.path.exists(path):
            try:
                os.remove(path)
            except OSError:
                pass
        if required:
            raise
        print(f"Peringatan: gagal mengunduh {label} ({e}). Melanjutkan tanpa segmentasi latar.")
        return None


def draw_hand_landmarks(img, lm, w, h):
    """Gambar garis koneksi dan titik landmark tangan menggunakan OpenCV."""
    pts = [(int(pt.x * w), int(pt.y * h)) for pt in lm]
    for a, b in HAND_CONNECTIONS:
        if 0 <= a < len(pts) and 0 <= b < len(pts):
            cv2.line(img, pts[a], pts[b], (255, 255, 255), 2, cv2.LINE_AA)
    for idx, (px, py) in enumerate(pts):
        r = 5 if idx in TIPS else 3
        color = (0, 255, 255) if idx in TIPS else (0, 200, 0)
        cv2.circle(img, (px, py), r, color, -1, cv2.LINE_AA)


def open_cam(index, b, f, s):
    """Buka kamera sesuai pilihan. Return cap atau None."""
    cap = cv2.VideoCapture(index, BACKENDS[b][1])
    if not cap.isOpened():
        cap.release()
        return None
    fourcc = FORMATS[f]
    if fourcc:
        cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*fourcc))
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, SIZES[s][0])
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, SIZES[s][1])
    cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
    return cap


def cfg_text(cfg):
    index, b, f, s = cfg
    fmt = FORMATS[f] or "default"
    return f"Kamera {index} | {BACKENDS[b][0]} | {fmt} | {SIZES[s][0]}x{SIZES[s][1]}"


def select_camera(current=None):
    """
    Jendela pilih kamera dengan preview langsung.
      n / p = kamera berikutnya / sebelumnya
      b     = ganti backend (DSHOW / MSMF / AUTO)
      f     = ganti format (MJPG / default / YUY2)
      r     = ganti resolusi
      ENTER = pakai kamera ini
      q     = keluar
    Return (cap, cfg) atau (None, None).
    """
    index, b, f, s = current if current else (0, 0, 0, 0)
    win = "Pilih Kamera"
    cap = None
    need_open = True

    while True:
        if need_open:
            if cap is not None:
                cap.release()
            cap = open_cam(index, b, f, s)
            need_open = False

        frame = None
        if cap is not None:
            ok, frame = cap.read()
            if not ok:
                frame = None

        if frame is None:
            view = np.zeros((480, 640, 3), np.uint8)
            cv2.putText(view, "Tidak ada gambar dari pengaturan ini",
                        (30, 240), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)
        else:
            view = frame.copy()
            if view.shape[1] > 960:
                nh = int(view.shape[0] * 960 / view.shape[1])
                view = cv2.resize(view, (960, nh), interpolation=cv2.INTER_LINEAR)

        vh, vw = view.shape[:2]
        cv2.rectangle(view, (0, 0), (vw, 62), (0, 0, 0), -1)
        cv2.putText(view, cfg_text((index, b, f, s)), (10, 22),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
        cv2.putText(view, "n/p=kamera  b=backend  f=format  r=resolusi  ENTER=pakai  q=keluar",
                    (10, 48), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
        cv2.imshow(win, view)

        key = cv2.waitKey(15) & 0xFF
        if cv2.getWindowProperty(win, cv2.WND_PROP_VISIBLE) < 1:
            key = ord("q")

        if key in (13, 32):  # ENTER / SPASI
            if cap is not None and frame is not None:
                cv2.destroyWindow(win)
                cv2.waitKey(1)
                return cap, (index, b, f, s)
        elif key == ord("q"):
            if cap is not None:
                cap.release()
            cv2.destroyAllWindows()
            return None, None
        elif key == ord("n"):
            index = (index + 1) % MAX_INDEX
            need_open = True
        elif key == ord("p"):
            index = (index - 1) % MAX_INDEX
            need_open = True
        elif key == ord("b"):
            b = (b + 1) % len(BACKENDS)
            need_open = True
        elif key == ord("f"):
            f = (f + 1) % len(FORMATS)
            need_open = True
        elif key == ord("r"):
            s = (s + 1) % len(SIZES)
            need_open = True


# ---------------------------------------------------------------- deteksi ---
def dist(a, b):
    return math.hypot(a.x - b.x, a.y - b.y)


def hand_size(lm):
    return dist(lm[0], lm[9]) + 1e-6


def fingers_up(lm):
    """List 5 boolean: [jempol, telunjuk, tengah, manis, kelingking]."""
    up = [dist(lm[4], lm[17]) > dist(lm[3], lm[17])]
    for tip, pip in zip(TIPS[1:], PIPS[1:]):
        up.append(dist(lm[tip], lm[0]) > dist(lm[pip], lm[0]))
    return up


def is_thumb_down(lm, up):
    """Jempol ke bawah, 4 jari lain menekuk, jempol tidak menempel telunjuk."""
    size = hand_size(lm)
    others_folded = not any(up[1:])
    pointing_down = lm[4].y > lm[3].y > lm[2].y
    below_knuckle = lm[4].y > lm[5].y + 0.35 * size
    vertical = abs(lm[4].y - lm[2].y) > 1.0 * abs(lm[4].x - lm[2].x)
    not_touching_index = dist(lm[4], lm[8]) > 0.5 * size
    return (others_folded and pointing_down and below_knuckle
            and vertical and not_touching_index)


def is_finger_heart(lm, up):
    """Jempol & telunjuk saling menyentuh, 3 jari lain menekuk."""
    close = dist(lm[4], lm[8]) < 0.45 * hand_size(lm)
    return close and not (up[2] or up[3] or up[4])


def is_rock(lm, up):
    return up[1] and up[4] and not up[2] and not up[3]


def two_hand_heart(hands):
    """Dua tangan membentuk hati: ujung jempol & telunjuk saling bertemu."""
    if len(hands) < 2:
        return None
    a, b = hands[0], hands[1]
    ref = (hand_size(a) + hand_size(b)) / 2
    if dist(a[4], b[4]) < 0.8 * ref and dist(a[8], b[8]) < 0.8 * ref:
        cx = (a[4].x + b[4].x + a[8].x + b[8].x) / 4
        cy = (a[4].y + b[4].y + a[8].y + b[8].y) / 4
        return cx, cy
    return None


# ------------------------------------------------------- efek: love imut ---
_t = np.linspace(0, 2 * math.pi, 36)
HEART_UNIT = np.stack([
    16 * np.sin(_t) ** 3,
    -(13 * np.cos(_t) - 5 * np.cos(2 * _t) - 2 * np.cos(3 * _t) - np.cos(4 * _t)),
], axis=1) / 16.0

PALETTE = [
    ((203, 182, 255), (140, 100, 230)),
    ((180, 140, 255), (120, 70, 220)),
    ((230, 190, 255), (170, 110, 230)),
    ((190, 205, 255), (120, 135, 235)),
    ((210, 170, 255), (150, 90, 225)),
]
DARK = (60, 30, 50)


def draw_cute_heart(img, cx, cy, size, fill, outline, face=True):
    if size < 2:
        return
    pts = (HEART_UNIT * size + np.array([cx, cy])).astype(np.int32)
    cv2.fillPoly(img, [pts], fill, cv2.LINE_AA)
    cv2.polylines(img, [pts], True, outline, max(1, int(size / 9)), cv2.LINE_AA)
    cv2.ellipse(img, (int(cx - size * 0.5), int(cy - size * 0.35)),
                (max(1, int(size * 0.2)), max(1, int(size * 0.11))),
                -35, 0, 360, (255, 255, 255), -1, cv2.LINE_AA)
    if face and size >= 15:
        eye_r = max(1, int(size * 0.09))
        ey = int(cy + size * 0.08)
        for sx in (-1, 1):
            cv2.circle(img, (int(cx + sx * size * 0.55), int(cy + size * 0.30)),
                       max(1, int(size * 0.11)), (150, 150, 255), -1, cv2.LINE_AA)
            ex = int(cx + sx * size * 0.32)
            cv2.circle(img, (ex, ey), eye_r, DARK, -1, cv2.LINE_AA)
            if size >= 24:
                cv2.circle(img, (ex - eye_r // 3, ey - eye_r // 3),
                           max(1, eye_r // 3), (255, 255, 255), -1, cv2.LINE_AA)
        cv2.ellipse(img, (int(cx), int(cy + size * 0.28)),
                    (max(1, int(size * 0.10)), max(1, int(size * 0.07))),
                    0, 0, 180, DARK, max(1, int(size / 18)), cv2.LINE_AA)


def draw_sparkle(img, cx, cy, s, color):
    k = 0.28
    pts = np.array([[cx, cy - s], [cx + s * k, cy - s * k], [cx + s, cy],
                    [cx + s * k, cy + s * k], [cx, cy + s], [cx - s * k, cy + s * k],
                    [cx - s, cy], [cx - s * k, cy - s * k]]).astype(np.int32)
    cv2.fillPoly(img, [pts], color, cv2.LINE_AA)


class Hearts:
    def __init__(self):
        self.particles = []

    def spawn(self, cx, cy, count, scale):
        for _ in range(count):
            if len(self.particles) >= HEART_MAX_PARTICLES:
                break
            fill, outline = random.choice(PALETTE)
            self.particles.append({
                "kind": "heart" if random.random() < 0.7 else "spark",
                "x": cx + random.uniform(-60, 60) * scale,
                "y": cy + random.uniform(-60, 60) * scale,
                "vx": random.uniform(-1.2, 1.2) * scale,
                "vy": random.uniform(-4, -2) * scale,
                "size": random.uniform(8, 20) * scale,
                "life": random.randint(22, 42),
                "phase": random.uniform(0, 6.28),
                "fill": fill,
                "outline": outline,
            })

    def update_draw(self, frame, big_points, scale, now):
        alive = []
        for p in self.particles:
            p["x"] += p["vx"] + math.sin(p["phase"]) * 1.2 * scale
            p["y"] += p["vy"]
            p["phase"] += 0.2
            p["life"] -= 1
            if p["life"] > 0:
                s = p["size"] * min(1.0, p["life"] / 20)
                if p["kind"] == "heart":
                    draw_cute_heart(frame, p["x"], p["y"], s, p["fill"], p["outline"])
                else:
                    twinkle = 0.6 + 0.4 * math.sin(p["phase"] * 2)
                    color = (255, 255, 255) if int(p["phase"]) % 2 == 0 else (150, 240, 255)
                    draw_sparkle(frame, p["x"], p["y"], s * 0.9 * twinkle, color)
                alive.append(p)
        self.particles = alive

        for (bx, by) in big_points:
            pulse = 1 + 0.12 * math.sin(now * 9)
            size = 28 * scale * pulse
            cy = by - 65 * scale
            draw_cute_heart(frame, bx, cy, size, (203, 182, 255), (140, 100, 230))
            for k in range(2):
                a = now * 3 + k * 3.14
                draw_sparkle(frame, bx + math.cos(a) * 55 * scale,
                             cy + math.sin(a) * 45 * scale, 7 * scale, (255, 255, 255))


# ------------------------------------------------- efek: hujan + petir ------
class Rain:
    def __init__(self):
        self.drops = []
        self.intensity = 0.0
        self.next_bolt = 0.0
        self.bolt = None
        self.bolt_time = -10.0
        self.was_active = False

    @staticmethod
    def jagged(x, y, steps, step_h, spread, drift=0):
        pts = [(int(x), int(y))]
        for _ in range(steps):
            x += random.randint(-spread, spread) + drift
            y += random.randint(int(step_h * 0.6), int(step_h * 1.2))
            pts.append((int(x), int(y)))
        return pts

    def make_bolt(self, w, h):
        main = self.jagged(random.randint(int(w * 0.1), int(w * 0.9)), 0,
                           random.randint(5, 7), h / 7, max(2, int(w * 0.05)))
        paths = [main]
        i = random.randint(2, len(main) - 2)
        bx, by = main[i]
        paths.append(self.jagged(bx, by, random.randint(2, 3), h / 11,
                                 max(2, int(w * 0.04)),
                                 random.choice([-1, 1]) * int(w * 0.03)))
        return paths

    def update_draw(self, frame, active, power, now):
        h, w = frame.shape[:2]
        S = w / 640.0
        self.intensity += ((1.0 if active else 0.0) - self.intensity) * 0.18

        if active:
            if not self.was_active:
                self.next_bolt = now + random.uniform(0.3, 0.8)
            if len(self.drops) < 90:
                for _ in range(3 * power):
                    self.drops.append([random.randint(0, w), -20,
                                       random.uniform(20, 34) * S, random.uniform(15, 32) * S])
            if now >= self.next_bolt:
                self.bolt = self.make_bolt(w, h)
                self.bolt_time = now
                self.next_bolt = now + random.uniform(0.9, 2.4) / power
        self.was_active = active

        if self.intensity < 0.02 and not self.drops:
            return frame

        if self.intensity > 0.02:
            tint = np.full_like(frame, (60, 35, 15))
            frame = cv2.addWeighted(frame, 1 - 0.42 * self.intensity,
                                    tint, 0.42 * self.intensity, 0)

        alive = []
        for d in self.drops:
            x, y, speed, length = d
            cv2.line(frame, (int(x), int(y)), (int(x - 3 * S), int(y + length)),
                     (255, 210, 160), max(1, int(2 * S)), cv2.LINE_AA)
            d[0] -= 2 * S
            d[1] += speed
            if d[1] < h + 40:
                alive.append(d)
        self.drops = alive

        age = now - self.bolt_time
        if self.bolt is not None and age < 0.28:
            if age < 0.16 and not (0.09 < age < 0.12):
                for idx, pts in enumerate(self.bolt):
                    k = 1.0 if idx == 0 else 0.6
                    arr = np.array(pts, np.int32).reshape(-1, 1, 2)
                    cv2.polylines(frame, [arr], False, (255, 255, 255),
                                  max(1, int(2 * S * k)), cv2.LINE_AA)
            flash = 0.35 * max(0.0, 1 - age / 0.28)
            if flash > 0.02:
                frame = cv2.addWeighted(frame, 1 - flash,
                                        np.full_like(frame, (255, 245, 235)), flash, 0)
        return frame


# ----------------------------------------- efek: disko + laser di belakang ---
LASER_COLORS = [(0, 255, 0), (0, 0, 255), (255, 255, 0), (255, 0, 255), (0, 255, 255)]


class Disco:
    def __init__(self):
        self.intensity = 0.0

    @staticmethod
    def hue_color(hue):
        bgr = cv2.cvtColor(np.uint8([[[int(hue) % 180, 255, 255]]]),
                           cv2.COLOR_HSV2BGR)[0][0]
        return tuple(int(c) for c in bgr)

    @staticmethod
    def glow(img, sigma):
        h, w = img.shape[:2]
        small = cv2.resize(img, (max(1, w // 4), max(1, h // 4)), interpolation=cv2.INTER_LINEAR)
        small = cv2.GaussianBlur(small, (0, 0), sigma)
        return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)

    def draw_lasers(self, img, w, h, t, power, S):
        emitters = [(0.0, 0.0), (1.0, 0.0), (0.5, 0.0)]
        if power >= 2:
            emitters += [(0.25, 0.0), (0.75, 0.0)]
        cx, cy = w / 2, h * 0.6
        length = 2 * math.hypot(w, h)
        for ei, (ex, ey) in enumerate(emitters):
            ox, oy = ex * w, ey * h
            color = LASER_COLORS[ei % len(LASER_COLORS)]
            base = math.atan2(cy - oy, cx - ox)
            for k in range(3):
                ang = base + math.radians(55) * math.sin(t * 1.7 + k * 0.9 + ei * 1.3)
                p0 = (int(ox), int(oy))
                p1 = (int(ox + math.cos(ang) * length), int(oy + math.sin(ang) * length))
                cv2.line(img, p0, p1, color, max(1, int(2 * S)), cv2.LINE_AA)

    def update_draw(self, frame, active, power, mask, now):
        h, w = frame.shape[:2]
        S = w / 640.0
        self.intensity += ((1.0 if active else 0.0) - self.intensity) * 0.22
        I = self.intensity
        if I < 0.02:
            return frame
        t = now

        bg = cv2.convertScaleAbs(frame, alpha=0.42)

        layer = np.zeros_like(frame)
        n = 4
        for i in range(n):
            color = self.hue_color(t * 80 + i * 35)
            x0 = (i + 0.5) * w / n
            angle = math.sin(t * 2.2 + i * 1.3) * 0.7
            x1 = x0 + math.tan(angle) * h
            pts = np.array([[x0 - 8 * S, 0], [x0 + 8 * S, 0],
                            [x1 + 110 * S, h], [x1 - 110 * S, h]], dtype=np.int32)
            cv2.fillPoly(layer, [pts], color, cv2.LINE_AA)
        if ENABLE_DISCO_GLOW and I > 0.25:
            layer = cv2.add(layer, self.glow(layer, 2))
        bg = cv2.add(bg, cv2.convertScaleAbs(layer, alpha=0.55))

        self.draw_lasers(bg, w, h, t, power, S)

        if ENABLE_STROBE and (t * 3) % 1.0 < 0.1:
            bg = cv2.addWeighted(bg, 0.85, np.full_like(bg, 255), 0.15, 0)

        for _ in range(5):
            cv2.circle(bg, (random.randint(0, w - 1), random.randint(0, h - 1)),
                       random.randint(1, 3), (255, 255, 255), -1, cv2.LINE_AA)

        if mask is not None:
            m = cv2.resize(mask, (w, h), interpolation=cv2.INTER_LINEAR)
            np.copyto(bg, frame, where=(m > 0.5)[..., None])
        return cv2.addWeighted(frame, 1 - I, bg, I, 0)


# ----------------------------------------------------------------- main ----
def main():
    hand_model = ensure_model(HAND_MODEL_PATH, HAND_MODEL_URL, "Hand Landmarker", required=True)
    seg_model = ensure_model(SEG_MODEL_PATH, SEG_MODEL_URL, "Selfie Segmenter", required=False)

    cap, cfg = select_camera()
    if cap is None:
        print("Keluar.")
        return

    rain, hearts, disco = Rain(), Hearts(), Disco()
    last_seen = {"rain": 0.0, "heart": 0.0, "disco": 0.0}
    power = {"rain": 1, "heart": 1, "disco": 1}

    display_width = DISPLAY_WIDTH
    need_resize = True
    fullscreen = False
    spawn_tick = 0
    frame_idx = 0
    last_res = None
    last_mask = None
    cv2.namedWindow(WIN, cv2.WINDOW_NORMAL)

    hand_opts = vision.HandLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=hand_model),
        running_mode=vision.RunningMode.IMAGE,
        num_hands=2,
        min_hand_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )

    segmenter = None
    if seg_model:
        try:
            seg_opts = vision.ImageSegmenterOptions(
                base_options=mp_python.BaseOptions(model_asset_path=seg_model),
                running_mode=vision.RunningMode.IMAGE,
                output_category_mask=False,
                output_confidence_masks=True,
            )
            segmenter = vision.ImageSegmenter.create_from_options(seg_opts)
        except Exception as e:
            print(f"Peringatan: gagal memuat ImageSegmenter ({e}). Melanjutkan tanpa segmentasi latar.")
            segmenter = None

    try:
        with vision.HandLandmarker.create_from_options(hand_opts) as landmarker:
            while True:
                ok, raw = cap.read()
                if not ok:
                    if cv2.waitKey(10) & 0xFF == ord("q"):
                        break
                    continue

                raw = cv2.flip(raw, 1)  # mode cermin
                fh, fw = raw.shape[:2]

                # gambar halus untuk deteksi & tampilan tanpa kotak-kotak
                if fw > PROCESS_WIDTH:
                    small = cv2.resize(raw, (PROCESS_WIDTH, int(fh * PROCESS_WIDTH / fw)),
                                       interpolation=cv2.INTER_LINEAR)
                else:
                    small = raw
                if fw != display_width:
                    frame = cv2.resize(raw, (display_width, int(fh * display_width / fw)),
                                       interpolation=cv2.INTER_LINEAR)
                else:
                    frame = raw
                h, w = frame.shape[:2]
                S = w / 640.0
                now = time.time()
                frame_idx += 1

                mp_img = None
                if frame_idx % max(1, DETECT_EVERY) == 0 or last_res is None:
                    rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
                    mp_img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                    last_res = landmarker.detect(mp_img)

                res = last_res
                counts = {"rain": 0, "heart": 0, "disco": 0}
                heart_pts = []
                big_pts = []

                if res and res.hand_landmarks:
                    hand_list = res.hand_landmarks
                    center = two_hand_heart(hand_list)

                    for i, lm in enumerate(hand_list):
                        draw_hand_landmarks(frame, lm, w, h)

                        side = ""
                        if res.handedness and i < len(res.handedness) and res.handedness[i]:
                            side = res.handedness[i][0].category_name
                        side_id = "Kiri" if side == "Left" else ("Kanan" if side == "Right" else "Tangan")
                        up = fingers_up(lm)

                        gesture = ""
                        if center:
                            counts["heart"] += 1
                            gesture = "Love 2 tangan"
                        elif is_finger_heart(lm, up):
                            counts["heart"] += 1
                            px = (lm[4].x + lm[8].x) / 2 * w
                            py = (lm[4].y + lm[8].y) / 2 * h
                            heart_pts.append((px, py, 2))
                            big_pts.append((px, py))
                            gesture = "Love"
                        elif is_thumb_down(lm, up):
                            counts["rain"] += 1
                            gesture = "Jempol bawah"
                        elif is_rock(lm, up):
                            counts["disco"] += 1
                            gesture = "Metal"

                        x, y = int(lm[0].x * w), int(lm[0].y * h)
                        text = f"{side_id}: {sum(up)} jari"
                        if gesture:
                            text += f" | {gesture}"
                        cv2.putText(frame, text, (int(x - 60 * S), int(y + 40 * S)),
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.6 * S, (0, 255, 0),
                                    max(1, round(1.5 * S)))
                        names = [FINGER_NAMES[k] for k, v in enumerate(up) if v]
                        cv2.putText(frame, ", ".join(names), (int(x - 60 * S), int(y + 65 * S)),
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.45 * S, (255, 255, 0), 1)

                    if center:
                        cxp, cyp = center[0] * w, center[1] * h
                        heart_pts.append((cxp, cyp, 4))
                        big_pts.append((cxp, cyp))

                for k, c in counts.items():
                    if c > 0:
                        last_seen[k] = now
                        power[k] = min(2, c)

                disco_active = (now - last_seen["disco"] < HOLD_TIME) or (disco.intensity > 0.05)
                if segmenter is not None and disco_active:
                    if frame_idx % max(1, DETECT_EVERY) == 0 or last_mask is None:
                        try:
                            if mp_img is None:
                                rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
                                mp_img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                            seg_res = segmenter.segment(mp_img)
                            if seg_res.confidence_masks:
                                last_mask = seg_res.confidence_masks[0].numpy_view()
                        except Exception:
                            last_mask = None
                    mask = last_mask
                else:
                    last_mask = None
                    mask = None

                frame = rain.update_draw(frame, now - last_seen["rain"] < HOLD_TIME,
                                         power["rain"], now)
                frame = disco.update_draw(frame, now - last_seen["disco"] < HOLD_TIME,
                                          power["disco"], mask, now)

                spawn_tick += 1
                if (spawn_tick % HEART_SPAWN_EVERY == 0
                        and len(hearts.particles) < HEART_MAX_PARTICLES):
                    for (hx, hy, cnt) in heart_pts:
                        hearts.spawn(hx, hy, cnt, S)
                hearts.update_draw(frame, big_pts, S, now)

                cv2.putText(frame, "Jempol bawah=Hujan+Petir | Love=Spam love | Metal=Disko+Laser",
                            (10, int(h - 38 * S)), cv2.FONT_HERSHEY_SIMPLEX, 0.55 * S,
                            (255, 255, 255), max(1, round(1.5 * S)))
                cv2.putText(frame, "f=layar penuh | +/-=ukuran | c=ganti kamera | q=keluar",
                            (10, int(h - 14 * S)), cv2.FONT_HERSHEY_SIMPLEX, 0.45 * S,
                            (200, 200, 200), 1)

                if need_resize:
                    cv2.resizeWindow(WIN, w, h)
                    need_resize = False
                cv2.imshow(WIN, frame)

                key = cv2.waitKey(1) & 0xFF
                if cv2.getWindowProperty(WIN, cv2.WND_PROP_VISIBLE) < 1:
                    break
                if key == ord("q"):
                    break
                elif key == ord("f"):
                    fullscreen = not fullscreen
                    cv2.setWindowProperty(
                        WIN, cv2.WND_PROP_FULLSCREEN,
                        cv2.WINDOW_FULLSCREEN if fullscreen else cv2.WINDOW_NORMAL)
                    if not fullscreen:
                        need_resize = True
                elif key in (ord("+"), ord("=")):
                    display_width = min(1600, display_width + 160)
                    need_resize = True
                elif key in (ord("-"), ord("_")):
                    display_width = max(480, display_width - 160)
                    need_resize = True
                elif key == ord("c"):
                    cap.release()
                    cap, new_cfg = select_camera(cfg)
                    if cap is None:
                        return
                    cfg = new_cfg
    finally:
        if segmenter is not None:
            segmenter.close()
        cap.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()