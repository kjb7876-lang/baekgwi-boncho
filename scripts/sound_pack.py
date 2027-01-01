"""Cut, clean, level and pack the public-domain (CC0) recordings that src/audio.js plays.

    python3 -I scripts/sound_pack.py RECORDINGS

RECORDINGS is a folder that holds these CC0 collections (only the files named below are needed):
    oga/<repo>/...   mirrors of OpenGameArt entries, github.com/zuujis-cc0/<REPO[repo]>
    vcsl/...         Versilian Community Sample Library, github.com/sgossner/VCSL
    xiao/...         "Raw Beixiao audio" from OpenGameArt, unpacked

Writes src/assets/sound/{fx,foes,music,air}.pack and docs/sound-sources.json, which names the page, author,
licence and SHA-256 of every recording used. Needs ffmpeg with libmp3lame, numpy and scipy.

A pack is "BSP1", the length of a JSON index (uint32, little endian), the index, then MP3 clips end to end.
Index: {"clips": {group: [[offset, bytes, hz?], ...]}}. MP3 because every browser, Safari included, decodes it.
"""
import fnmatch
import hashlib
import html
import json
import os
import re
import struct
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote

import numpy as np
from scipy.signal import butter, sosfiltfilt

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/assets/sound"
LEDGER = ROOT / "docs/sound-sources.json"
RATE = 44100
OGA = "https://opengameart.org/content/"
AUTHORS = {}
# Entries whose own OpenGameArt page, title or credits file was read and says CC0 (2026-12-30). For the rest that page could
# not be read, or came back without its licence field, and the word of the mirror stands alone.
READ = {"gunshots", "ambient-bird-sounds", "80-cc0-rpg-sfx", "medieval-sound-effects-weapon-impacts", "rpg-sound-pack",
        "swish-bamboo-stick-weapon-swhoshes", "100-cc0-sfx-2", "40-cc0-water-splash-slime-sfx", "75-cc0-breaking-falling-hit-sfx",
        "25-cc0-bang-firework-sfx", "100-cc0-metal-and-wood-sfx", "battle-at-sea", "cave-in", "wind1", "amb-rain-loop-1",
        "rain-long-thunder", "fireplace-sound-loop", "fantasy-accessory-sfx-library", "moving-boulder", "monster-or-beast-sounds",
        "sack-of-gold", "ghost-breath", "ice-breakingshattering", "25-cc0-mud-sfx", "energy-drain", "big-scary-troll-sounds",
        "80-cc0-creature-sfx", "20-sword-sound-effects-attacks-and-clashes", "cure-magic"}
# Part of "150 Combat Sound Effects" is the work of lentikula, whose own pages were read as well (2027-01-01): CC0, made without AI.
BY_LENTIKULA = {"_s06.wav": "freecc0-basic-spell-impacts-sfx", "_s07.wav": "druid-spell-impacts", "_s08.wav": "healing-spell-impacts"}
REPO = {"r": "opengameart-sound-effect", **{f"r-{n}": f"opengameart-sound-effect-{n}" for n in range(2, 13)}}

fx, foes, music, air = [], [], [], []


def cut(pack, group, name, at=(0,), seconds=1.0, *, low=40, high=16000, level=-15, ceiling=-1.0, pitch=1.0, fade=None, hz=None, lead=.004, snap=True, rise=.002, wide=False):
    """Queue one or more cuts of a recording. low/high: filter corners in Hz. level: loudest 50 ms, in dB RMS.
    wide: keep both channels."""
    for start in at:
        pack.append(dict(group=group, name=name, at=start, seconds=seconds, low=low, high=high, level=level, ceiling=ceiling,
                         pitch=pitch, fade=fade if fade is not None else min(.12, seconds * .4), hz=hz, lead=lead, snap=snap, rise=rise, wide=wide))


W = "Sabre Katana Blade on Blade.wav"
cut(fx, "clash", W, (.46, 1.25, 4.26, 10.29), .62, low=350, level=-17)
cut(fx, "clash", "Axe Katana Blade on Blade.wav", (.20, 5.95), .62, low=300, level=-17)
cut(fx, "clash", "Spear Katana Blade on Blade.wav", (1.14, 8.99), .62, low=350, level=-17)
cut(fx, "swing", "Katana Swing.wav", (2.31, 5.78, 7.02), .32, low=260, level=-19, snap=False)
for n in ("05", "17", "43", "36"):
    cut(fx, "swing", f"swosh-{n}.flac", (0,), .4, low=160, level=-18)
for n in (19, 25, 28, 30, 33, 36):
    cut(fx, "thud", f"hit{n}.mp3.flac", (0,), .5, low=45, high=9000, level=-14)
cut(fx, "gun", "*gunshots/Black Powder.wav", (.84, 1.55, 2.26, 2.94, 3.51), .62, low=60, level=-14, fade=.3)
cut(fx, "boom", "battle-at-sea/cannon_fire_1.ogg", (0,), 1.9, low=32, level=-12, fade=1.0)
cut(fx, "boom", "cannon_hit_1.ogg", (0,), 1.7, low=32, level=-12, fade=1.0)
cut(fx, "crack", "25-CC0-bang-sfx/cannon_02.ogg", (0,), 1.0, low=70, level=-14, fade=.6)
cut(fx, "crack", "25-CC0-bang-sfx/cannon_01.ogg", (0,), .9, low=60, level=-14, fade=.5)
cut(fx, "blast", "cannon_hit_ship_short.ogg", (0,), 2.2, low=35, level=-13, fade=1.4)
cut(fx, "blast", "cannon_hit_wall_no_splash.ogg", (0,), 1.5, low=40, level=-13, fade=.7)
for n in ("rock_breaking_01", "rock_falling_01", "rock_falling_03", "rock_breaking_02"):
    cut(fx, "rubble", f"bfh1_{n}.ogg", (0,), .95, low=60, level=-16)
cut(fx, "collapse", "cave_in_-_starninjas_0.ogg", (0,), 3.2, low=45, level=-14, fade=1.2)
cut(fx, "rock", "bfh1_hit_02.ogg", (0,), .6, low=45, level=-14)
cut(fx, "rock", "bfh1_rock_falling_02.ogg", (0,), .5, low=45, level=-14)
cut(fx, "rock", "boulder_drop_0.ogg", (0,), .6, low=40, level=-14)
for n in ("01", "03", "07"):
    cut(fx, "timber", f"impactwood{n}.mp3.flac", (0,), .9, low=50, level=-14, fade=.4)
cut(fx, "stick", "Axe Spear Haft on Haft.wav", (.12, .70, 2.61, 3.43), .2, low=180, level=-17)
cut(fx, "stick", "Spear Spear Haft on Haft.wav", (.15, 1.58, 2.31), .2, low=180, level=-17)
cut(fx, "knock", "bfh1_wood_hit_01.ogg", (0,), .22, low=90, level=-17)
cut(fx, "knock", "bfh1_wood_hit_03.ogg", (0,), .26, low=90, level=-17)
cut(fx, "knock", "sfx100v2_wood_hit_02.ogg", (0,), .26, low=90, level=-17)
cut(fx, "tock", "sfx100v2_wood_04.ogg", (0,), .12, low=300, level=-20)
cut(fx, "tock", "sfx100v2_footstep_wood_03.ogg", (0,), .12, low=200, level=-20)
for n in ("01", "02", "09", "10", "11", "12", "17", "20"):
    cut(fx, "leaf", f"rustle{n}.flac", (0,), .42, low=350, high=11000, level=-21, fade=.2)
for n in (1, 3, 4, 6, 7, 9):
    cut(fx, "page", f"book_flip.{n}.ogg", (0,), .6, low=140, high=12000, level=-19, fade=.2)
for n in (1, 2, 5, 7, 8, 9):
    cut(fx, "coin", f"coin.{n}.ogg", (0,), .42, low=900, high=15000, level=-21, fade=.2)
cut(fx, "purse", "gold_sack.wav", (0,), 1.3, low=500, high=15000, level=-20, fade=.5)
for n in ("01", "02", "03"):
    cut(fx, "cork", f"bottle-clay-uncork-{n}.wav", (0,), .4, low=90, level=-17)
for n in ("01", "03", "04"):
    cut(fx, "shards", f"bfh1_glass_breaking_{n}.ogg", (0,), .8, low=300, high=11000, level=-18, pitch=.72)
cut(fx, "splash", "splash_07.ogg", (0,), 1.1, low=150, level=-19, fade=.5)
cut(fx, "splash", "splash_11.ogg", (0,), 1.0, low=150, level=-19, fade=.5)
cut(fx, "bubble", "bubble_01.ogg", (0,), .5, low=120, level=-18)
cut(fx, "bubble", "splash_10.ogg", (0,), .3, low=120, level=-18)
cut(fx, "bubble", "splash_09.ogg", (0,), .33, low=120, level=-18)
cut(fx, "pour", "pour_tea.wav", (2.24,), 1.6, low=140, high=11000, level=-19, fade=.6)
cut(fx, "steam", "sfx100v2_air_01.ogg", (0,), 1.5, low=700, high=11000, level=-23, fade=1.0)
for n in (3, 5, 6, 7, 9, 10, 14, 15):
    cut(fx, "wraith", f"shade{n}.wav", (0,), 1.1, low=170, high=8000, level=-18, fade=.35)
cut(fx, "wail", "ghostbreath.flac", (0,), 2.6, low=150, high=9000, level=-19, fade=1.0)
cut(fx, "roar", "creature_roar_02.ogg", (0,), 1.04, low=45, level=-14, fade=.3)
cut(fx, "roar", "creature_roar_03.ogg", (0,), 1.16, low=45, level=-14, fade=.3)
cut(fx, "roar", "Dieing Beast.wav", (0,), 1.41, low=60, high=9000, level=-15, fade=.4)
cut(fx, "dread", "bassdrum_hit_ff.wav", (0,), 3.6, low=28, high=9000, level=-13, pitch=.55, fade=2.0)
cut(fx, "thunder", "sfx100v2_thunder_01.ogg", (0,), 4.2, low=35, high=9000, level=-15, fade=2.0)
cut(fx, "latch", "bfh1_metal_falling_02.ogg", (0,), .5, low=200, level=-19)
cut(fx, "latch", "100-CC0-wood-metal-SFX/lock_open_01.ogg", (0,), .7, low=150, level=-18)
cut(fx, "draw", "Katana Draw Fast.wav", (.22,), .7, low=350, level=-19, fade=.35)
cut(fx, "pop", "fireplace-sound-loop/fire.wav", (26.48, 11.61, 18.44, 10.52), .13, low=500, level=-21)
cut(fx, "arrow", "Scythian Recurve Arrow Passby.wav", (.76, 2.35, 2.87), .4, low=350, level=-20)

# What the great foes do. The elements are in stereo and start a breath before their peak; src/foe-sounds.js also plays them backwards,
# so that the same matter that strikes is heard gathering first.
SPELL = "150gameeffectsounds/04_magic_spells/%s Spell Impact %d_s0%d.wav"
for group, kind, pack, takes in (
        ("frost", "Ice", 6, {1: .39, 2: .33, 4: .36, 5: .09}), ("flame", "Fire", 6, {1: .44, 2: .74, 4: .10, 5: .28}),
        ("surge", "Water", 6, {1: .32, 2: .54, 3: .38}), ("quake", "Earth", 7, {1: .10, 2: .36, 4: .05, 5: .06}),
        ("vine", "Plant", 7, {1: .17, 3: .32, 4: .46, 5: .50}), ("squall", "Wind", 7, {1: .42, 3: .20, 5: .15}),
        ("hex", "Lightning", 6, {1: .42, 2: .88, 3: .15}), ("balm", "Healing", 8, {2: .20, 5: .32, 7: .18})):
    for n, at in takes.items():
        cut(foes, group, SPELL % (kind, n, pack), (at,), 1.7, low=32, level=-14 if group != "balm" else -19, fade=.7, rise=.012, snap=False, wide=True)
for n in ("33", "4", "5"):
    cut(foes, "rime", f"LedasLuzta{n}.ogg", (0,), .8, low=350, level=-19, fade=.3)
for n in ("03", "04", "17", "19"):
    cut(foes, "mire", f"mud_{n}.ogg", (0,), .75, low=70, level=-16, fade=.2)
for n in ("creature_slime_02", "slime_09", "slime_10"):
    cut(foes, "gore", f"{n}.ogg", (0,), .6, low=60, level=-16, fade=.2)
cut(foes, "howl", "troll-roars_0.ogg", (1.84, 3.60, 7.06, 9.40), 1.5, low=50, level=-14, fade=.4)
cut(foes, "growl", "troll-idle-noises_0.ogg", (5.62, 6.90, 9.98, 18.08), 1.1, low=45, level=-16, fade=.35)
for n in ("03", "06", "07"):
    cut(foes, "imp", f"80-CC0-creature-SFX*/monster_{n}.ogg", (0,), .8, low=70, level=-17, fade=.2)
for n in ("01", "02", "03", "04"):
    cut(foes, "bugs", f"80-CC0-creature-SFX*/bug_{n}.ogg", (0,), .5, low=300, level=-21, fade=.15)
for n in ("01", "02", "03"):
    cut(foes, "chain", f"80-CC0-RPG-SFX*/chain_{n}.ogg", (0,), .8, low=300, level=-20, fade=.25)
for n in ("01", "02"):
    cut(foes, "creak", f"wood_squeak_{n}.ogg", (0,), .8, low=120, level=-18, pitch=.55, fade=.2)
for n in ("wood_cracking_03", "wood_cracking_04", "wood_breaking_01"):
    cut(foes, "snap", f"{n}.ogg", (0,), .5, low=120, level=-16, pitch=.75, fade=.15)
for n in ("01", "03", "06"):
    cut(foes, "flare", f"spell_fire_{n}.ogg", (0,), 1.4, low=90, level=-18, pitch=.8, fade=.4)
cut(foes, "jingle", "Sleighbells_Hit_rr1_Mid.wav", (0,), 1.4, low=900, level=-21, pitch=.8, fade=.8)
cut(foes, "jingle", "sleighbell2_hit_loud.wav", (0,), 1.2, low=900, level=-21, pitch=.8, fade=.6)
cut(foes, "hum", "Vibes_bowed_D4_rr1_Main.wav", (1.9,), 3.6, low=90, level=-20, fade=1.4, rise=.5, snap=False)
cut(foes, "hum", "Vibes_bowed_E3_rr1_Main.wav", (1.8,), 3.6, low=70, level=-20, fade=1.4, rise=.5, snap=False)
cut(foes, "drain", "qubodup-PowerDrain.ogg", (0,), 2.8, low=60, high=11000, level=-17, fade=.8)

# The six packs the owner of the game chose (2027-01-01): blades, cures, creatures, wood and metal.
for n in range(1, 11):
    cut(foes, "steel", f"sword_clash.{n}.ogg", (0,), .6, low=420, high=11000, level=-18, pitch=.8, fade=.3)
for n in (3, 4, 5, 6, 7, 8):
    cut(foes, "edge", f"sword - StarNinjas/sword.{n}.ogg", (0,), .5, low=420, high=11000, level=-20, pitch=.84, fade=.25)
# An octave down, where the instruments of the game live; takes whose notes lie in its scales.
for n in (1, 2, 3, 5):
    cut(foes, "cure", f"curemagic/Cure{n}.wav", (0,), 1.9, low=150, high=8000, level=-20, pitch=.5, fade=.9, rise=.02, snap=False)
CREATURE, RPG, WOOD = "80-CC0-creature-SFX*/%s.ogg", "80-CC0-RPG-SFX*/%s.ogg", "100-CC0-wood-metal-SFX/%s.ogg"
# The last breath of the small foes, by what they are made of.
for group, pitch, names in (
        ("moan", .8, (RPG % "creature_hurt_01", RPG % "creature_hurt_02", CREATURE % "grunt_03", CREATURE % "grunt_05", CREATURE % "misc_08")),
        ("shriek", .86, (CREATURE % "hurt_01", CREATURE % "hurt_02", CREATURE % "scream_01", CREATURE % "scream_02", CREATURE % "alien_02")),
        ("spit", .8, (CREATURE % "spit_01", CREATURE % "spit_02", CREATURE % "spit_03", CREATURE % "cough_01")),
        ("slime", .8, (RPG % "creature_slime_01", RPG % "creature_slime_03", RPG % "creature_slime_04", CREATURE % "burble_02")),
        ("bellow", .9, (RPG % "creature_die_01", CREATURE % "roar_02", CREATURE % "monster_04", CREATURE % "misc_04", CREATURE % "grunt_01")),
        ("murmur", .74, (CREATURE % "howl", CREATURE % "weird_01", CREATURE % "misc_09", CREATURE % "ooh"))):
    for name in names:
        cut(foes, group, name, (0,), .8, low=70, high=9000, level=-18, pitch=pitch, fade=.25)
for name in ("metal_falling_01", "metal_falling_02", "wood_falling_02", "wood_falling_05", "metal_sheet_03"):
    cut(foes, "clatter", WOOD % name, (0,), .8, low=160, high=10000, level=-19, pitch=.85, fade=.3)
for name in ("hammer_01", "hammer_03", "hammer_04", "wood_hammer_01", "wood_hammer_02"):
    cut(foes, "hammer", WOOD % name, (0,), .4, low=110, high=10000, level=-18, pitch=.9, fade=.15)
for name in ("stones_04", "item_stone_02", "item_stone_04", "stones_01"):
    cut(foes, "brick", RPG % name, (0,), .5, low=90, high=9000, level=-18, pitch=.72, fade=.2)
for name in ("wood_slam_01", "wood_slam_02", "wood_slam_03", "wood_slam_04", "metal_slam_01"):
    cut(foes, "gate", WOOD % name, (0,), .9, low=45, high=9000, level=-14, pitch=.7, fade=.35)
for name in ("keys_05", "keys_06"):
    cut(foes, "keys", WOOD % name, (0,), .6, low=500, high=12000, level=-21, pitch=.9, fade=.25)

# 단소·가야금·장구·징을 대신하는 실제 악기. hz: the pitch that was measured, not the one in the file name.
for name, hz in {"B1": 123.5, "D#2": 157.8, "F#2": 186.7, "G#2": 210.6, "B2": 250.3, "D#3": 313.2, "F#3": 369.1, "G#3": 414.2,
                 "B3": 493.6, "C#4": 554.8, "D#4": 623.5, "F#4": 737.2, "G#4": 828.7, "B4": 981.8}.items():
    cut(music, "zither", f"Dan Tranh/Normal/{name}_f_1.wav", (0,), 2.6 if hz < 500 else 1.9, low=70, level=-17, fade=.6, hz=hz)
for name, hz in {"D4": 294.1, "F4": 348.6, "G4": 393.3, "A4": 444.5, "B4": 492.9, "C#5": 537, "D#5": 598.9, "A5": 859.6}.items():
    cut(music, "flute", f"xiao/*{name} 1.wav", (0,), 3.6, low=180, high=12000, level=-19, fade=.25, hz=hz, lead=.02)
for name, hz in {"C4": 522.2, "D4": 585.1, "F#4": 740.0, "A#4": 932.3}.items():
    cut(music, "bow", f"BowedPsaltery_{name}_*", (0,), 2.4, low=300, high=11000, level=-20, fade=.25, hz=hz, lead=.01)
for name, hz in {"C3": 263.4, "E3": 331.1, "G#3": 416.2, "C4": 523.2, "E4": 660.1, "G#4": 832.1, "C5": 1047.1, "D5": 1172.9, "F#5": 1481.1, "A#5": 1868.3}.items():
    cut(music, "chime", f"Hand Chimes/sus_{name}_*", (0,), 1.8 if hz > 900 else 2.4, low=150, level=-19, fade=.9, hz=hz)
for name, hz in {"D2": 146.8, "G#2": 207.7, "D3": 293.7, "G#3": 415.3}.items():
    cut(music, "organ", f"RenOrgan_8foot_Room_{name}_*", (0,), 2.4, low=80, high=9000, level=-20, fade=.3, hz=hz, lead=.01)
cut(music, "gong", "gong_f.wav", (0,), 5.0, low=45, high=12000, level=-15, fade=3.0, hz=140)
cut(music, "gong", "gong_mf.wav", (0,), 5.0, low=45, high=12000, level=-16, fade=3.0, hz=140)
for n in ("Darbuka_1_hit_vl2_rr1", "Darbuka_1_hit_vl2_rr2"):
    cut(music, "low", f"{n}.wav", (0,), .7, low=45, level=-15, fade=.3)
for n in ("Darbuka_4_hit_vl2_rr1", "Darbuka_4_hit_vl2_rr2", "Darbuka_5_hit_vl2_rr1", "Darbuka_5_hit_vl2_rr2"):
    cut(music, "rim", f"{n}.wav", (0,), .3, low=200, level=-17)
cut(music, "drum", "*Frame Drum/HDrumL_Hit_v*", (0,), .9, low=38, level=-14, fade=.4)
cut(music, "taiko", "bassdrum_hit_ff.wav", (0,), 2.4, low=30, level=-12, fade=1.4)
cut(music, "taiko", "bassdrum_hit_f.wav", (0,), 2.2, low=30, level=-12, fade=1.3)
cut(music, "taiko", "bassdrum_hit_mf1.wav", (0,), 1.8, low=30, level=-12, fade=1.1)
for n in ("BrakeDrum1_Susp_v3", "BrakeDrum1_Hammer_v3", "BrakeDrum2_Susp_v2"):
    cut(music, "clang", f"{n}_rr1_Mid.wav", (0,), .9, low=400, level=-19, fade=.5)
for n in (1, 2):
    cut(music, "brass", f"HB_{n}.wav", (0,), 1.8, low=300, level=-19, fade=1.0)
cut(music, "glitter", "BellTree_Stroke_1_Mid.wav", (0,), 2.4, low=900, level=-24, fade=1.4)
cut(music, "glitter", "BellTree_Stroke_6_Mid.wav", (0,), 2.4, low=900, level=-24, fade=1.4)
cut(music, "cymbal", "*Clash Cymbals 2/cymbal_crash2_f*", (0,), 2.6, low=250, level=-18, fade=1.8)

# Beds. src/audio.js overlaps the ends, so they need no perfect loop point.
bed = dict(level=-24, fade=.02, snap=False, lead=0, ceiling=-6, wide=True)
cut(air, "crickets", "crickets_1.mp3", (.1,), 11.0, low=250, high=9000, **bed)
cut(air, "birds", "birds-isaiah658_0.ogg", (.3,), 22, low=500, high=12000, **{**bed, "level": -23})
cut(air, "breeze", "wind1/wind2.wav", (8,), 14, low=90, high=5000, **bed)
cut(air, "gale", "wind1/wind5.wav", (20,), 14, low=60, high=5000, pitch=.8, **bed)
cut(air, "rain", "amb_rain_loop_1.wav", (10,), 14, low=150, high=11000, **bed)
cut(air, "storm", "rain-thunder.ogg", (3,), 30, low=40, high=10000, **{**bed, "level": -20})
cut(air, "fire", "fireplace-sound-loop/fire.wav", (4,), 14, low=60, high=10000, **bed)
cut(air, "boil", "cooking_without_cover_01_0.ogg", (.2,), 9, low=120, high=9000, **bed)


def index(base):
    names = sorted(Path(folder, f).relative_to(base).as_posix() for folder, _, files in os.walk(base, followlinks=True) if ".git" not in folder
                   for f in files if f.lower().endswith((".wav", ".ogg", ".mp3", ".flac")))
    origin = {}
    # The mirror's README names the author of every entry.
    for readme in base.glob("oga/*/README.md"):
        for page, author in re.findall(r'<b><a href="([^"]+)">.*?<sub>by (.*?) · ', readme.read_text(encoding="utf-8")):
            AUTHORS[unquote(page)] = AUTHORS[page] = html.unescape(author)
    for table in base.glob("oga/*/MANIFEST.tsv"):
        for line in table.read_text(encoding="utf-8").splitlines()[1:]:
            path, _, digest, _, source = line.split("\t")
            origin[f"oga/{table.parent.name}/{path}"] = (digest, source)
    return names, origin


def find(names, wanted, group):
    pattern = wanted.replace("[", "[[]") if "*" in wanted else "*/" + wanted
    hits = [n for n in names if fnmatch.fnmatchcase(n, pattern if pattern.startswith("*") else "*" + pattern)]
    if not hits or len(hits) > 1 and group not in {"drum", "cymbal"} and len({Path(h).name for h in hits}) > 1:
        raise SystemExit(f"{group}: {wanted} matches {len(hits)} files: {hits[:6]}")
    return hits if group in {"drum", "cymbal"} else hits[:1]


def load(path, channels, start, seconds):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(max(0, start)), "-t", str(seconds), "-i", str(path), "-ac", str(channels), "-ar", str(RATE), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).astype(np.float64)


def loudest(x):
    """RMS of the loudest 50 ms, over all channels."""
    power = np.convolve((x ** 2).mean(1), np.ones(2205) / 2205, "same")
    return np.sqrt(power.max())


def make(base, job, channels):
    pad = .06 if job["snap"] and job["at"] else 0
    x = load(base / job["file"], channels, job["at"] - pad, (job["seconds"] + .6) * job["pitch"] + pad)
    if job["pitch"] != 1:
        # Slower and lower, like a tape: read the wave at a different speed.
        at = np.arange(0, len(x) - 1, job["pitch"])
        x = np.stack([np.interp(at, np.arange(len(x)), x[:, c]) for c in range(channels)], 1)
    x = np.pad(x, ((2048, 2048), (0, 0)))
    x = sosfiltfilt(butter(2, [job["low"], min(job["high"], 20000)], "bandpass", fs=RATE, output="sos"), x, axis=0)[2048:-2048]
    if job["snap"]:
        size = abs(x).max(1)
        first = int(np.argmax(size > size[:int(RATE * max(.3, min(job["seconds"], 1)))].max() * .09))
        x = x[max(0, first - int(job["lead"] * RATE)):]
    x = x[:int(job["seconds"] * RATE)].copy()
    out = min(len(x), max(1, int(job["fade"] * RATE)))
    x[-out:] *= np.cos(np.linspace(0, np.pi / 2, out))[:, None] ** 2
    rise = int(job["rise"] * RATE)
    x[:rise] *= np.linspace(0, 1, rise)[:, None]
    x *= 10 ** (job["level"] / 20) / loudest(x)
    top = 10 ** (job["ceiling"] / 20)
    # Rounds off the rare peak above the ceiling instead of cutting it flat.
    knee = top * .7
    over = abs(x) > knee
    x[over] = np.sign(x[over]) * (knee + (top - knee) * np.tanh((abs(x[over]) - knee) / (top - knee)))
    quality = ["-b:a", "80k"] if channels == 2 else ["-q:a", "4"]
    return subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", str(channels), "-i", "-", "-c:a", "libmp3lame", *quality,
                           "-map_metadata", "-1", "-id3v2_version", "0", "-f", "mp3", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout


def main():
    base = Path(sys.argv[1]).resolve()
    names, origin = index(base)
    ledger, OUT_BYTES = {}, 0
    OUT.mkdir(parents=True, exist_ok=True)
    for title, jobs in (("fx", fx), ("foes", foes), ("music", music), ("air", air)):
        jobs = [{**job, "file": file} for job in jobs for file in find(names, job["name"], job["group"])]
        with ThreadPoolExecutor() as pool:
            made = list(pool.map(lambda job: make(base, job, 2 if job["wide"] else 1), jobs))
        clips, body = {}, b""
        for job, data in zip(jobs, made):
            clips.setdefault(job["group"], []).append([len(body), len(data)] + ([job["hz"]] if job["hz"] else []))
            body += data
            entry = ledger.setdefault(job["file"], None) or describe(base, job["file"], origin)
            ledger[job["file"]] = entry
            entry["used"] = sorted({*entry["used"], f"{title}/{job['group']}"})
        head = json.dumps({"clips": clips}, separators=(",", ":")).encode()
        (OUT / f"{title}.pack").write_bytes(b"BSP1" + struct.pack("<I", len(head)) + head + body)
        OUT_BYTES += len(body)
        print(f"{title}: {len(jobs)} clips, {len(body):,} bytes")
    LEDGER.write_text(json.dumps([ledger[k] for k in sorted(ledger)], ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(ledger)} recordings, {OUT_BYTES:,} bytes")


def describe(base, file, origin):
    digest = hashlib.sha256((base / file).read_bytes()).hexdigest()
    entry = {"file": file, "sha256": digest, "licence": "CC0-1.0", "used": []}
    if file.startswith("oga/"):
        _, repo, page, *_ = file.split("/")
        if origin[file][0] != digest:
            raise SystemExit(f"{file} differs from the mirror's own checksum")
        for tail, original in BY_LENTIKULA.items():
            if page == "150-combat-sound-effects" and file.endswith(tail):
                return {**entry, "author": "lentikula", "page": OGA + page, "original": "https://lentikula.itch.io/" + original, "licence_seen_at": "page",
                        "mirror": "https://github.com/zuujis-cc0/" + REPO[repo], "download": origin[file][1]}
        return {**entry, "author": AUTHORS[page], "page": OGA + page, "licence_seen_at": "page" if page in READ else "mirror", "mirror": "https://github.com/zuujis-cc0/" + REPO[repo], "download": origin[file][1].split(" → ")[0]}
    if file.startswith("vcsl/"):
        return {**entry, "author": "Versilian Studios and contributors", "page": "https://github.com/sgossner/VCSL", "licence_seen_at": "page"}
    return {**entry, "author": "pattingthestar", "page": OGA + "raw-b%C4%9Bixi%C4%81o-audio", "licence_seen_at": "mirror"}


if __name__ == "__main__":
    main()
