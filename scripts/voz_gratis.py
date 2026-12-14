"""Voz grátis (Microsoft Edge, via edge-tts). Gera voz.mp3 e legendas.json (tempo de cada palavra).

Uso:
  python voz_gratis.py --texto narracao.txt --saida voz.mp3 [--voz pt-homem|pt-mulher|<nome>] [--velocidade 1.12]
  python voz_gratis.py --listar            # vozes em português
Precisa de internet. Sem internet: --motor espeak (voz robótica, só para teste).
"""
import argparse
import asyncio
import os
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tempos  # noqa: E402

APELIDOS = {
    "pt-homem": "pt-BR-AntonioNeural",
    "pt-mulher": "pt-BR-FranciscaNeural",
    "pt-mulher2": "pt-BR-ThalitaMultilingualNeural",
    "pt-pt-homem": "pt-PT-DuarteNeural",
    "pt-pt-mulher": "pt-PT-RaquelNeural",
    "en-homem": "en-US-GuyNeural",
    "en-mulher": "en-US-JennyNeural",
    "es-homem": "es-MX-JorgeNeural",
    "es-mulher": "es-MX-DaliaNeural",
}


async def edge(texto, voz, taxa, saida):
    import edge_tts
    try:
        com = edge_tts.Communicate(texto, voz, rate=taxa, boundary="WordBoundary")
    except TypeError:  # versões antigas
        com = edge_tts.Communicate(texto, voz, rate=taxa)
    eventos, frases = [], []
    with open(saida, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                eventos.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
            elif ch["type"] == "SentenceBoundary":
                frases.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
    return eventos, frases


async def listar():
    import edge_tts
    for v in sorted(await edge_tts.list_voices(), key=lambda v: v["ShortName"]):
        if v["Locale"].startswith(("pt-", "es-", "en-US")):
            print(f"{v['ShortName']:40s} {v['Gender']}")


def espeak(texto, velocidade, saida):
    prog = shutil.which("espeak-ng") or shutil.which("espeak")
    if not prog:
        print("ERRO: espeak-ng não instalado")
        sys.exit(1)
    wav = saida + ".wav"
    subprocess.check_call([prog, "-v", "pt-br", "-s", str(int(165 * velocidade)), "-w", wav, texto])
    subprocess.check_call(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", wav, "-b:a", "160k", saida])
    os.remove(wav)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--texto")
    ap.add_argument("--saida")
    ap.add_argument("--voz", default="pt-homem")
    ap.add_argument("--velocidade", type=float, default=1.1)
    ap.add_argument("--motor", default="edge", choices=["edge", "espeak"])
    ap.add_argument("--listar", action="store_true")
    a = ap.parse_args()
    if a.listar:
        asyncio.run(listar())
        return
    if not a.texto or not a.saida:
        ap.error("use --texto e --saida")
    texto = open(a.texto, encoding="utf-8").read().strip()
    palavras = tempos.palavras_do_texto(texto)
    os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)

    if a.motor == "espeak":
        espeak(texto, a.velocidade, a.saida)
        leg = tempos.estimar(palavras, tempos.duracao(a.saida))
        fonte = "espeak (tempos estimados)"
    else:
        try:
            import edge_tts  # noqa: F401
        except ImportError:
            print("ERRO: falta o edge-tts. Rode: python preparar.py --instalar")
            sys.exit(1)
        voz = APELIDOS.get(a.voz, a.voz)
        taxa = f"{round((a.velocidade - 1) * 100):+d}%"
        try:
            eventos, frases = asyncio.run(edge(texto, voz, taxa, a.saida))
        except Exception as e:  # noqa: BLE001
            print("ERRO na voz grátis (precisa de internet):", str(e).splitlines()[0][:200])
            sys.exit(1)
        dur = tempos.duracao(a.saida)
        if eventos:
            leg = tempos.casar(palavras, eventos)
            fonte = f"edge-tts {voz} (tempos por palavra)"
        else:
            leg = tempos.estimar(palavras, dur)
            fonte = f"edge-tts {voz} (tempos estimados)"
    arq = tempos.gravar(a.saida, leg, fonte)
    print(f"VOZ: {a.saida}\nLEGENDAS: {arq}\nDURACAO: {tempos.duracao(a.saida):.1f} s")


if __name__ == "__main__":
    main()
