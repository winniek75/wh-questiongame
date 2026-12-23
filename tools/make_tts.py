"""ギモンスターズの英語音声（Kokoro af_heart, 0.9倍）を monster/tts/<FNV1a>.mp3 に作る。
使い方: node tools/list_texts.js > texts.json && python3 tools/make_tts.py texts.json <kokoro.onnx> <voices.bin>
すでにあるファイルは作らない。"""
import json, os, re, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'monster', 'tts')
# 数字は読みまちがえないように、読み上げ用のつづりにする
SAY = {'100 yen.': 'One hundred yen.', '200 yen.': 'Two hundred yen.', '300 yen.': 'Three hundred yen.', '400 yen.': 'Four hundred yen.',
       '10 yen.': 'Ten yen.', '50 yen.': 'Fifty yen.', 'At 7:00.': "At seven o'clock.", 'On May 5th.': 'On May fifth.', '500 yen.': 'Five hundred yen.',
       '10 dollars.': 'Ten dollars.', "It's 100 yen.": "It's one hundred yen.", '3,000 yen.': 'Three thousand yen.',
       "It's 200 yen.": "It's two hundred yen.", '50 dollars.': 'Fifty dollars.', "It's 300 yen.": "It's three hundred yen.",
       '1,000 yen.': 'One thousand yen.', "They're 5 dollars.": "They're five dollars.",
       "He's 70 years old.": "He's seventy years old.", "She's 40 years old.": "She's forty years old.",
       "It's 100 years old.": "It's one hundred years old.", "He's 12 years old.": "He's twelve years old.",
       'For 30 minutes.': 'For thirty minutes.', '30 centimeters.': 'Thirty centimeters.'}

def key(t):
    h = 0x811c9dc5
    for c in t:
        h = ((h ^ ord(c)) * 0x01000193) & 0xffffffff
    return f'{h:08x}'

def main():
    texts = json.load(open(sys.argv[1]))
    k = Kokoro(sys.argv[2], sys.argv[3])
    for t in texts:
        say = SAY.get(t, t)
        if t not in SAY and re.search(r'\d', t):
            sys.exit(f'数字の読みが SAY にありません: {t}')
        out = os.path.join(OUT, key(t) + '.mp3')
        if os.path.exists(out):
            continue
        a, sr = k.create(say, voice='af_heart', speed=0.9, lang='en-us')
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            sf.write(w.name, a, sr)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-af',
                            'silenceremove=start_periods=1:start_threshold=-45dB', '-ac', '1', '-ar', '24000', '-b:a', '48k', out], check=True)

main()
