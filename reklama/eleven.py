# ElevenLabs'да диктор намуналари: python reklama/eleven.py  (калит экранда сўралади, ҳеч қаерга ёзилмайди)
# Натижа: reklama/ovozlar/<ism>/0..7.mp3. Кейин: python reklama/ovoz.py reklama/ovozlar/<ism>
import getpass, json, os, sys, urllib.error, urllib.request
from pathlib import Path
from ovoz import TXT
D = Path(__file__).parent / 'ovozlar'; API = os.environ.get('ELEVEN_URL', 'https://api.elevenlabs.io')
MSG = {401: 'Kalit noto‘g‘ri yoki unga ruxsat berilmagan (Text to Speech va Voices: Read kerak).', 402: 'Bu ovoz yoki model tarifingizda yo‘q.', 429: 'Limit tugagan yoki so‘rov ko‘p. Birozdan keyin qayta urining.'}

def call(path, key, body=None):
    q = urllib.request.Request(API + path, json.dumps(body).encode() if body else None, {'xi-api-key': key, 'content-type': 'application/json'})
    return urllib.request.urlopen(q, timeout=90).read()

def why(e):
    if not isinstance(e, urllib.error.HTTPError): return 'Internetga ulanib bo‘lmadi.'
    try: d = json.loads(e.read())['detail']; d = d.get('status') or d.get('code') if isinstance(d, dict) else ''
    except Exception: d = ''
    return f"{MSG.get(e.code, 'ElevenLabs xato qaytardi.')} [{e.code} {d or ''}]"

def pick(vs):
    """2 аёл ва 2 эркак: реклама ва ҳикоя учун мослари олдинда."""
    def score(v): l = json.dumps(v.get('labels') or {}).lower(); return sum(w in l for w in ('narrat', 'advert', 'informative', 'middle')) 
    out = []
    for g in ('female', 'male'): out += sorted([v for v in vs if (v.get('labels') or {}).get('gender') == g], key=score, reverse=True)[:2]
    return out

def main():
    key = (os.environ.get('ELEVENLABS_API_KEY') or getpass.getpass('ElevenLabs kalitini qo‘ying (ko‘rinmaydi) va Enter bosing: ')).strip()
    if not key: sys.exit('Kalit kiritilmadi.')
    try: vs = pick(json.loads(call('/v2/voices?category=premade&page_size=100', key))['voices'])
    except (OSError, ValueError, KeyError) as e: sys.exit(why(e))
    if not vs: sys.exit('Tayyor ovozlar topilmadi.')
    models = ['eleven_v4', 'eleven_v3']; done = 0
    print(f'{len(vs)} ta ovoz, jami taxminan {len(vs) * sum(map(len, TXT))} belgi ishlatiladi.')
    for v in vs:
        name = ''.join(c for c in v['name'].split(' ')[0] if c.isalnum()) or v['voice_id']; W = D / name; W.mkdir(parents=True, exist_ok=True); i = 0
        while i < len(TXT):
            try: (W / f'{i}.mp3').write_bytes(call(f"/v1/text-to-speech/{v['voice_id']}?output_format=mp3_44100_128", key, {'text': TXT[i], 'model_id': models[0], 'language_code': 'uz', 'seed': 7})); i += 1
            except OSError as e:
                if isinstance(e, urllib.error.HTTPError) and e.code in (400, 402, 403, 404, 422) and len(models) > 1 and not done and not i: models.pop(0); continue
                print(f'{name}: {why(e)}'); break
        if i == len(TXT): done += 1; print(f"Tayyor: {name} ({v['labels'].get('gender')}, {models[0]})")
    print(f'Tugadi: {done} ta ovoz. Endi chatga «tayyor» deb yozing.' if done else 'Birorta ovoz tayyor bo‘lmadi.'); sys.exit(not done)

if __name__ == '__main__': sys.stdout.reconfigure(encoding='utf8'); sys.stderr.reconfigure(encoding='utf8'); main()
