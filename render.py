#!/usr/bin/env python3
"""Render the 29 November 2026 world-news front page as entry.png (1024x1024).

Deterministic: fixed layout, fixed fonts, no timestamps inside the image.
Run:  python3 render.py   (writes entry.png next to this file)
"""
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1024, 1024
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "entry.png")

FONT_DIR = "/usr/share/fonts/truetype/dejavu/"
SERIF_B = os.path.join(FONT_DIR, "DejaVuSerif-Bold.ttf")
SERIF = os.path.join(FONT_DIR, "DejaVuSerif.ttf")
SANS_B = os.path.join(FONT_DIR, "DejaVuSans-Bold.ttf")
SANS = os.path.join(FONT_DIR, "DejaVuSans.ttf")
SANS_I = os.path.join(FONT_DIR, "DejaVuSans-Oblique.ttf")
if not os.path.exists(SANS_I):
    SANS_I = SANS

# Palette
PAPER = (247, 243, 234)      # warm newsprint
NAVY = (11, 37, 69)          # masthead / ticker
NAVY2 = (16, 41, 74)         # ticker strip
GOLD = (201, 162, 39)        # rule + labels
RED = (178, 34, 34)          # kicker
INK = (24, 24, 24)           # body text
GREY = (90, 90, 90)          # decks / footer
LINE = (180, 172, 156)       # thin rules
PANEL = (214, 226, 238)      # illustration panel background

M = 36  # side margin


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(draw, text, fnt, max_w):
    """Greedy word wrap; returns list of lines that fit max_w."""
    lines, cur = [], ""
    for word in text.split(" "):
        trial = (cur + " " + word).strip()
        if draw.textlength(trial, font=fnt) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def draw_lines(draw, lines, x, y, fnt, fill, lh):
    for ln in lines:
        draw.text((x, y), ln, font=fnt, fill=fill)
        y += lh
    return y


def main():
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    # ---- Masthead -------------------------------------------------------
    d.rectangle([0, 0, W, 112], fill=NAVY)
    d.text((M, 18), "THE WORLD", font=font(SERIF_B, 62), fill=(255, 255, 255))
    date_f = font(SANS_B, 20)
    date_t = "SUNDAY 29 NOVEMBER 2026"
    d.text((W - M - d.textlength(date_t, font=date_f), 30),
           date_t, font=date_f, fill=(255, 255, 255))
    sub_f = font(SANS, 15)
    sub_t = "ONE DAY  •  ONE IMAGE"
    d.text((W - M - d.textlength(sub_t, font=sub_f), 62),
           sub_t, font=sub_f, fill=(210, 220, 235))
    d.rectangle([0, 112, W, 117], fill=GOLD)

    # ---- Lead story -----------------------------------------------------
    y = 134
    d.text((M, y), "LEAD STORY  •  ISRAEL", font=font(SANS_B, 16), fill=RED)
    y = 158
    lead_f = font(SERIF_B, 40)
    lead = "NETANYAHU OFFERS RIVAL EISENKOT PM CHAIR FIRST IN UNITY GOVERNMENT BID"
    y = draw_lines(d, wrap(d, lead, lead_f, W - 2 * M), M, y, lead_f, INK, 48)

    # Lead body (left) + illustration (right)
    body_x, body_w = M, 556
    body_y = y + 10
    body_f = font(SANS, 19)
    body = ("Netanyahu has proposed an Israeli unity government in which "
            "rival Gadi Eisenkot would serve as prime minister first. "
            "Coalition talks are set for Sunday 29 November.")
    draw_lines(d, wrap(d, body, body_f, body_w), body_x, body_y, body_f, INK, 27)
    src_f = font(SANS_B, 15)
    d.text((body_x, body_y + 96), "— BBC / NYT", font=src_f, fill=GREY)

    # Illustration panel: two chairs at a negotiation table
    px, py, pw, ph = 628, body_y, 360, 120
    d.rectangle([px, py, px + pw, py + ph], fill=PANEL, outline=NAVY, width=2)
    # table
    tx, ty = px + 180, py + 92
    d.ellipse([tx - 78, ty - 10, tx + 78, ty + 10], fill=NAVY)
    d.rectangle([tx - 6, ty + 8, tx + 6, py + ph - 6], fill=NAVY)
    # document on the table
    d.rectangle([tx - 26, ty - 24, tx + 26, ty - 8], fill=(255, 255, 255),
                outline=NAVY, width=1)
    d.line([tx - 20, ty - 18, tx + 20, ty - 18], fill=NAVY, width=1)
    d.line([tx - 20, ty - 13, tx + 8, ty - 13], fill=NAVY, width=1)
    # two chairs facing each other
    for cx in (px + 62, px + 298):
        d.rectangle([cx - 26, py + 34, cx + 26, py + 52], fill=NAVY)
        d.rectangle([cx - 26, py + 52, cx - 18, py + 92], fill=NAVY)
        d.rectangle([cx + 18, py + 52, cx + 26, py + 92], fill=NAVY)
        d.rectangle([cx - 26, py + 20, cx - 18, py + 52], fill=NAVY)
    # small flag above the table
    fx, fy = tx, py + 18
    d.line([fx, fy, fx, fy + 26], fill=NAVY, width=2)
    d.polygon([(fx, fy), (fx + 34, fy + 6), (fx, fy + 12)], fill=(255, 255, 255),
              outline=NAVY)
    d.line([fx + 4, fy + 3, fx + 30, fy + 3], fill=(0, 56, 184), width=1)
    d.line([fx + 4, fy + 9, fx + 30, fy + 9], fill=(0, 56, 184), width=1)
    cap_f = font(SANS_I, 13)
    cap = "Unity talks: Eisenkot would serve as PM first."
    d.text((px, py + ph + 6), cap, font=cap_f, fill=GREY)

    # ---- Divider ---------------------------------------------------------
    d.line([M, 458, W - M, 458], fill=LINE, width=2)

    # ---- 2x2 grid --------------------------------------------------------
    grid = [
        ("MYANMAR AIRSTRIKE ON VILLAGE SCHOOL KILLS AT LEAST 30",
         "Myanmar's military bombed a village school, the opposition "
         "says; at least 30 people are dead.", "Reuters"),
        ("10 KILLED, 100+ HURT IN BLAST AT AFGHAN SCHOOL",
         "An explosion at a school in eastern Afghanistan kills at "
         "least 10 and injures more than 100.", "The Hindu"),
        ("5.0 QUAKE RATTLES LOS ANGELES",
         "A 5.0-magnitude quake off the California coast shakes Los "
         "Angeles; smoke is spotted at Chevron's El Segundo refinery.",
         "India Today"),
        ("SPAIN VOTES IN PIVOTAL GENERAL ELECTION",
         "Live results from Spain's 2026 general election, closely "
         "watched across Europe.", "Reuters"),
    ]
    gx = [M, 524]
    gy = [478, 634]
    cell_w = 464
    h_f = font(SANS_B, 21)
    dk_f = font(SANS, 15)
    tg_f = font(SANS_B, 13)
    for i, (head, deck, src) in enumerate(grid):
        x = gx[i % 2]
        y = gy[i // 2]
        y = draw_lines(d, wrap(d, head, h_f, cell_w), x, y, h_f, INK, 26)
        y = draw_lines(d, wrap(d, deck, dk_f, cell_w), x, y + 4, dk_f, GREY, 20)
        d.text((x, y + 4), "— " + src, font=tg_f, fill=RED)
    d.line([512, 478, 512, 774], fill=LINE, width=1)
    d.line([M, 618, W - M, 618], fill=LINE, width=1)

    # ---- Ticker: ALSO TODAY ----------------------------------------------
    ty0, ty1 = 782, 946
    d.rectangle([M, ty0, W - M, ty1], fill=NAVY2)
    d.text((M + 16, ty0 + 12), "ALSO TODAY", font=font(SANS_B, 18), fill=GOLD)
    items = [
        "New Zealand election ends in deadlock, outsider becomes kingmaker",
        "Hackers breach US Air Force Cloud One platform",
        "US Black Friday online spend rises 11% to record $13.1bn",
        "Davis Cup: Alcaraz powers Spain into final",
        "World Chess Championship Game 4: Gukesh vs Sindarov draw, level 2-2",
        "Taiwan local elections: ruling DPP loses Taipei as KMT retains capital",
    ]
    tick = "  •  ".join(items)
    tk_f = font(SANS, 15)
    draw_lines(d, wrap(d, tick, tk_f, W - 2 * M - 32),
               M + 16, ty0 + 42, tk_f, (235, 238, 245), 21)

    # ---- Footer ------------------------------------------------------------
    ft_f = font(SANS, 15)
    foot = "Sources: Reuters  •  BBC  •  NYT  •  The Hindu  •  India Today"
    d.text(((W - d.textlength(foot, font=ft_f)) / 2, 962),
           foot, font=ft_f, fill=GREY)
    ft2 = "29 NOVEMBER 2026 — One image, one day of world news."
    d.text(((W - d.textlength(ft2, font=ft_f)) / 2, 986),
           ft2, font=ft_f, fill=GREY)

    img.save(OUT, format="PNG")
    print("wrote", OUT, img.size)


if __name__ == "__main__":
    main()
