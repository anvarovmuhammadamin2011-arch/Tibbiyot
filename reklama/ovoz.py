# Диктор матни → овоз (edge-tts, uz-UZ-MadinaNeural) ва саҳна вақтлари (vaqt.js). python reklama/ovoz.py [MadinaNeural|SardorNeural|reklama/ovozlar/<ism>]
import math, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
D = Path(__file__).parent; W = D / '../android/build/ovoz'; W.mkdir(parents=True, exist_ok=True); A = sys.argv[1] if len(sys.argv) > 1 else 'MadinaNeural'; SRC = Path(A) if Path(A).is_dir() else None   # SRC: тайёр mp3 папкаси (eleven.py)
TXT = ["O‘ttiz yoshdan oshdingizmi? Qon bosimingizni oxirgi marta qachon o‘lchadingiz?",
       "Sog‘lom hayot o‘ttiz plyus. Sog‘liq kundaligingiz endi telefonda.",
       "Ovqat suratini oling, sun’iy intellekt taxminiy kaloriyani hisoblaydi.",
       "Savolingiz bormi? Yozing yoki ovozda ayting, sun’iy intellekt javob beradi.",
       "Qon bosimi va qandni yozib boring. Natija va grafik bitta joyda.",
       "Mos smart soatdan puls ham ilovaga yoziladi.",
       "Suv, mashq va dori vaqtini ilova eslatib turadi.",
       "O‘zingizga g‘amxo‘rlikni bugun boshlang. Havola profilda."]
def one(i):
    if not SRC: subprocess.run(['edge-tts', '-v', 'uz-UZ-' + A, '--rate=+8%', '-t', TXT[i], '--write-media', W / f'{i}.mp3'], check=True, capture_output=True)
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', (SRC or W) / f'{i}.mp3', '-af', trim, '-ac', '1', '-ar', '44100', W / f'{i}.wav'], check=True)
    return ((W / f'{i}.wav').stat().st_size - 78) / 88200
if __name__ == '__main__':
    d = list(ThreadPoolExecutor(8).map(one, range(8))); cut = [0]
    for x in d[:-1]: cut.append(round(cut[-1] + math.ceil((x + .55) / .6) * .6, 1))      # кесиш мусиқа зарбига тушади
    cut.append(round(math.ceil((cut[-1] + d[-1] + 1.6) / 2.4) * 2.4, 1))
    (D / 'vaqt.js').write_text(f'const CUT={cut};\n'); print([round(x, 2) for x in d], cut)
