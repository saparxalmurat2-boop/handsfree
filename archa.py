#!/usr/bin/env python3
"""Terminalda aylanib turadigan yangi yil archasi. Faqat ASCII belgilardan yasalgan.

Ishga tushirish:  python archa.py
To'xtatish:       Ctrl+C
"""
import math
import os
import random
import shutil
import sys
import time
from datetime import date, timedelta

# ---------- Sozlamalar: bemalol o'zgartirib ko'ring ----------
FPS = 12        # bir soniyadagi kadrlar soni
SPIN = 0.07     # archaning aylanish tezligi (0 bo'lsa, aylanmaydi)
SNOW = 0.04     # qor miqdori (0 bo'lsa, qor yog'maydi)
YEAR = (date.today() + timedelta(days=31)).year  # dekabrda kelasi yil, boshqa oylarda joriy yil
GREETING = f"Yangi {YEAR}-yil muborak bo'lsin!"

# ---------- Ranglar: terminalning 256 rangli palitrasidan ----------
NIGHT = 16                          # qora osmon
GREENS = (28, 34, 40, 76)           # archa: soya tomondan yorug' tomongacha
LIGHTS = ((196, 124), (226, 142), (51, 37), (213, 133), (208, 130))  # chiroqlar: (yoniq, o'chiq)
WHITE, GREY, DARK, GOLD, RED, BLUE, BROWN = 231, 248, 240, 220, 160, 39, 130


class Canvas:
    """Bitta kadr: har bir katakda bitta belgi va uning rangi turadi."""

    def __init__(self, width, height):
        self.width, self.height = width, height
        self.cells = [[(" ", WHITE)] * width for _ in range(height)]

    def put(self, x, y, text, color):
        """Matnni (x, y) nuqtadan boshlab yozadi. Ekrandan chiqqan qismi tashlab yuboriladi."""
        for i, char in enumerate(text, start=x):
            if 0 <= i < self.width and 0 <= y < self.height:
                self.cells[y][i] = (char, color)

    def plain(self):
        """Kadrning rangsiz ko'rinishi."""
        return "\n".join("".join(char for char, _ in row).rstrip() for row in self.cells)

    def ansi(self):
        """Kadrning rangli ko'rinishi. Rang kodi faqat rang o'zgarganda yoziladi."""
        out = [f"\x1b[48;5;{NIGHT}m"]
        for y, row in enumerate(self.cells, start=1):
            out.append(f"\x1b[{y};1H")
            current = None
            for char, color in row:
                if char != " " and color != current:
                    out.append(f"\x1b[38;5;{color}m")
                    current = color
                out.append(char)
            out.append("\x1b[K")
        return "".join(out)


def tree_shape(rows):
    """Har bir qatorning yarim kengligi (1 2 4 6 7, 3 4 6 8 9 ...) va qavatlar tugaydigan qatorlar."""
    tiers = min(4, max(1, round(rows / 5)))
    shape, tips, half = [], set(), 1
    for tier in range(tiers):
        length = rows // tiers + (tier >= tiers - rows % tiers)  # ortgan qatorlar pastki qavatlarga
        shape += [int(half + 1.7 * i) for i in range(length)]
        tips.add(len(shape) - 1)
        half = max(2, round(shape[-1] * (0.45 + 0.07 * tier)))  # keyingi qavat torroq boshlanib, kengroq tugaydi
    return shape, tips


class Scene:
    """Archa, chiroqlar, sovg'alar va qor. Har bir kadr faqat `tick` ga (vaqtga) bog'liq."""

    def __init__(self, width, height):
        self.width, self.height = width, height
        self.center = width // 2
        self.ground = max(1, height - 4)

        # Archa ekranga sig'adigan eng katta o'lchamda olinadi: tepada yulduz, pastda tana uchun joy qoladi.
        rows = max(1, self.ground - 5)
        while rows > 1 and max(tree_shape(rows)[0]) > width // 2 - 1:
            rows -= 1
        self.shape, tips = tree_shape(rows)
        self.top = self.ground - 2 - rows
        self.branches = [self.make_branch(half, row in tips) for row, half in enumerate(self.shape)]

        # O'yinchoqlar: (qator, burchak, belgi, ranglar, miltillash vaqti)
        self.toys = [
            (random.randrange(rows), random.uniform(0, math.tau), random.choice("O@0"),
             random.choice(LIGHTS), random.randrange(20))
            for _ in range(sum(self.shape) // 5)
        ]
        # Qor parchalari: (x, y, tezlik, tebranish)
        self.flakes = [
            (random.uniform(0, width), random.uniform(0, height), random.uniform(0.1, 0.45), random.uniform(0, math.tau))
            for _ in range(int(width * height * SNOW))
        ]
        # Qor uyumlari: ikkita to'lqin yig'indisi belgining balandligini tanlaydi
        self.drift = "".join("_.-'\""[int(2.5 + 1.6 * math.sin(x / 2.3) + 0.8 * math.sin(x / 7))] for x in range(width))

    @staticmethod
    def make_branch(half, is_tip):
        """Archaning bitta qatori. Yorug'lik chapdan tushadi, qavatlarning uchida qor bor."""
        branch = []
        for x in range(-half, half + 1):
            char = "/" if x == -half else "\\" if x == half else random.choice("^^<>")
            light = math.cos(math.asin(x / (half + 0.5)) + 0.7) * 3 + random.uniform(-0.8, 0.8)
            color = GREENS[min(3, max(0, round(light)))]
            branch.append((char, WHITE if is_tip and abs(x) >= half - 1 else color))
        return branch

    def draw(self, tick):
        canvas = Canvas(self.width, self.height)
        self.draw_snow(canvas, tick, near=False)
        self.draw_ground(canvas, tick)
        self.draw_tree(canvas)
        self.draw_lights(canvas, tick)
        self.draw_star(canvas, tick)
        self.draw_snow(canvas, tick, near=True)  # yaqindagi qor archaning oldidan o'tadi
        return canvas

    def draw_snow(self, canvas, tick, near):
        for x, y, speed, phase in self.flakes:
            if (speed > 0.4) == near:
                char, color = ("*", WHITE) if speed > 0.33 else ("+", GREY) if speed > 0.22 else (".", GREY)
                sway = 1.5 * math.sin(phase + tick * 0.06)
                canvas.put(int(x + sway) % self.width, int(y + speed * tick) % self.ground, char, color)

    def draw_ground(self, canvas, tick):
        canvas.put(0, self.ground, self.drift, WHITE)
        for i, char in enumerate(GREETING, start=self.center - len(GREETING) // 2):
            canvas.put(i, self.height - 2, char, LIGHTS[(i // 2 - tick // 3) % len(LIGHTS)][0])

    def draw_tree(self, canvas):
        for y, (half, branch) in enumerate(zip(self.shape, self.branches), start=self.top):
            for x, (char, color) in enumerate(branch, start=self.center - half):
                canvas.put(x, y, char, color)
        trunk = max(1, len(self.shape) // 12)
        for y in (self.ground - 2, self.ground - 1):
            canvas.put(self.center - trunk, y, "|" * (2 * trunk + 1), BROWN)
        self.draw_gift(canvas, self.center - trunk - 8, "[##|##]", RED, GOLD)
        self.draw_gift(canvas, self.center + trunk + 3, "[=|=]", BLUE, WHITE)

    def draw_gift(self, canvas, x, box, color, ribbon):
        middle = x + len(box) // 2
        canvas.put(x, self.ground - 1, box, color)
        canvas.put(middle, self.ground - 1, "|", ribbon)
        canvas.put(middle - 1, self.ground - 2, "\\o/", ribbon)

    def draw_lights(self, canvas, tick):
        """O'yinchoqlar va girlyanda archani konus deb olib, uning atrofida aylanadi."""
        rows = len(self.shape)

        def put_on_cone(row, angle, char, color):
            angle += tick * SPIN
            if math.cos(angle) > 0:  # konusning orqa tomoni ko'rinmaydi
                x = self.center + round((self.shape[row] - 1) * math.sin(angle))
                canvas.put(x, self.top + row, char, color)

        for row, angle, char, (on, off), phase in self.toys:
            put_on_cone(row, angle, char, on if (tick + phase) % 20 < 14 else off)

        turns = max(1, round(rows / 5))  # girlyanda archaga necha marta o'ralgani
        bulbs = 4 * turns * sum(self.shape) // rows  # archa qancha keng bo'lsa, chiroq shuncha ko'p
        for i in range(bulbs):
            on, off = LIGHTS[i % len(LIGHTS)]
            put_on_cone(i * rows // bulbs, math.tau * turns * i / bulbs, "*", on if (i + tick // 4) % 3 else off)

    def draw_star(self, canvas, tick):
        y = self.top - 1
        if tick // 5 % 2:
            canvas.put(self.center - 1, y - 1, "\\|/", GOLD)
            canvas.put(self.center - 2, y, "--*--", GOLD)
        else:
            canvas.put(self.center, y - 1, "|", GOLD)
            canvas.put(self.center - 1, y, "-*-", GOLD)
        canvas.put(self.center, y, "*", WHITE)


def animate():
    os.system("")  # eski Windows konsolida ranglarni yoqadi
    write = sys.stdout.write
    write("\x1b[?1049h\x1b[?25l")  # alohida ekran ochiladi, kursor yashiriladi
    try:
        size, tick = None, 0
        while True:
            if shutil.get_terminal_size() != size:  # oyna o'lchami o'zgarsa, sahna qayta quriladi
                size = shutil.get_terminal_size()
                scene = Scene(max(1, size.columns - 1), max(1, size.lines))
                write(f"\x1b[48;5;{NIGHT}m\x1b[2J")
            frame = scene.draw(tick)
            frame.put(0, frame.height - 1, "Chiqish: Ctrl+C", DARK)
            write(frame.ansi())
            sys.stdout.flush()
            time.sleep(1 / FPS)
            tick += 1
    except KeyboardInterrupt:
        pass
    finally:
        write("\x1b[0m\x1b[?25h\x1b[?1049l")  # terminal avvalgi holiga qaytadi
        sys.stdout.flush()


def main():
    if sys.stdout.isatty() and "idlelib" not in sys.modules:
        animate()
    else:  # IDLE oynasi yoki faylga yozish: u yerda animatsiya ishlamaydi, bitta kadr chiqadi
        print(Scene(79, 24).draw(0).plain())
        print("Animatsiyani ko'rish uchun faylni terminalda ishga tushiring: python archa.py", file=sys.stderr)


if __name__ == "__main__":
    main()
