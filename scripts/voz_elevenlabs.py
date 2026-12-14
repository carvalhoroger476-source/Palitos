"""Voz da ElevenLabs. Gera voz.mp3 e legendas.json (tempo de cada palavra, vindo da própria ElevenLabs).

A chave fica SÓ na variável de ambiente ELEVENLABS_API_KEY (a pessoa cria; nunca no chat, nunca em arquivo).
Uso:
  python voz_elevenlabs.py --texto narracao.txt --saida voz.mp3 [--voz pt-homem|pt-mulher|<id ou nome>] [--velocidade 1.0]
  python voz_elevenlabs.py --listar
Saídas especiais: FALTA_CHAVE (sem a variável), CHAVE_INVALIDA, SEM_CREDITOS.
"""
import argparse
import base64
import json
import os
import re
import sys
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tempos  # noqa: E402

API = "https://api.elevenlabs.io/v1"
# vozes prontas da biblioteca da ElevenLabs (falam português com o modelo multilíngue)
APELIDOS = {"pt-homem": "nPczCjzI2devNBz1zQrb", "pt-mulher": "EXAVITQu4vr4xnSDxMaL", "pt-homem2": "JBFqnCBsd6RMkjVDRZzb"}


def chamar(caminho, corpo=None):
    chave = os.environ.get("ELEVENLABS_API_KEY")
    if not chave:
        print("FALTA_CHAVE: crie a variável de ambiente ELEVENLABS_API_KEY com a sua chave (veja references/voz.md).")
        sys.exit(2)
    req = urllib.request.Request(API + caminho, method="POST" if corpo is not None else "GET",
                                 headers={"xi-api-key": chave, "Content-Type": "application/json", "Accept": "application/json"},
                                 data=json.dumps(corpo).encode() if corpo is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        corpo_erro = e.read().decode(errors="replace")[:400]
        if e.code == 401:
            print("CHAVE_INVALIDA:", corpo_erro)
        elif e.code in (402, 429) or "quota" in corpo_erro.lower() or "credits" in corpo_erro.lower():
            print("SEM_CREDITOS:", corpo_erro)
        else:
            print(f"ERRO {e.code}:", corpo_erro)
        sys.exit(1)
    except urllib.error.URLError as e:
        print("ERRO de conexão com a ElevenLabs:", e.reason)
        sys.exit(1)


def achar_voz(nome):
    if nome in APELIDOS:
        return APELIDOS[nome]
    if re.fullmatch(r"[A-Za-z0-9]{20}", nome):
        return nome
    vozes = chamar("/voices")["voices"]
    for v in vozes:
        if v["name"].lower().startswith(nome.lower()):
            return v["voice_id"]
    print("ERRO: não achei a voz", nome, "- use --listar")
    sys.exit(1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--texto")
    ap.add_argument("--saida")
    ap.add_argument("--voz", default="pt-homem")
    ap.add_argument("--modelo", default="eleven_multilingual_v2")
    ap.add_argument("--velocidade", type=float, default=1.0, help="0.7 a 1.2")
    ap.add_argument("--estabilidade", type=float, default=0.45)
    ap.add_argument("--listar", action="store_true")
    a = ap.parse_args()
    if a.listar:
        for v in chamar("/voices")["voices"]:
            lab = v.get("labels") or {}
            print(f"{v['voice_id']}  {v['name']:28s} {lab.get('gender', '')} {lab.get('accent', '')} {lab.get('description', '')}")
        return
    if not a.texto or not a.saida:
        ap.error("use --texto e --saida")
    texto = open(a.texto, encoding="utf-8").read().strip()
    if len(texto) > 4800:
        print("ERRO: texto longo demais para uma chamada (máx. ~4800 letras). Divida em partes.")
        sys.exit(1)
    voz = achar_voz(a.voz)
    corpo = {"text": texto, "model_id": a.modelo,
             "voice_settings": {"stability": a.estabilidade, "similarity_boost": 0.75, "style": 0.0,
                                "use_speaker_boost": True, "speed": max(0.7, min(1.2, a.velocidade))}}
    r = chamar(f"/text-to-speech/{voz}/with-timestamps?output_format=mp3_44100_128", corpo)
    os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)
    with open(a.saida, "wb") as f:
        f.write(base64.b64decode(r["audio_base64"]))
    al = r.get("normalized_alignment") or r.get("alignment") or {}
    eventos, atual, ini, fim = [], "", None, None
    for c, s, e in zip(al.get("characters", []), al.get("character_start_times_seconds", []), al.get("character_end_times_seconds", [])):
        if c.isspace():
            if atual:
                eventos.append((atual, ini, fim))
            atual, ini = "", None
            continue
        if ini is None:
            ini = s
        atual += c
        fim = e
    if atual:
        eventos.append((atual, ini, fim))
    palavras = tempos.palavras_do_texto(texto)
    leg = tempos.casar(palavras, eventos) if eventos else tempos.estimar(palavras, tempos.duracao(a.saida))
    arq = tempos.gravar(a.saida, leg, f"elevenlabs {voz} {a.modelo}")
    print(f"VOZ: {a.saida}\nLEGENDAS: {arq}\nDURACAO: {tempos.duracao(a.saida):.1f} s")


if __name__ == "__main__":
    main()
