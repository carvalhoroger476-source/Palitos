"""Prepara a pasta de trabalho e confere (ou instala) o que a skill precisa.

Uso:
  python preparar.py                 # cria as pastas, copia o motor, lista o que falta
  python preparar.py --instalar      # instala pacotes Python, Playwright e Chromium
  python preparar.py --pasta "D:/meus-videos"
A última linha é PRONTO quando está tudo certo, ou FALTA: ... com a lista.
"""
import argparse
import importlib.util
import os
import platform
import shutil
import subprocess
import sys

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIT = os.path.join(SKILL, "kit")
SISTEMA = platform.system()  # Windows, Darwin, Linux

PACOTES = {"yt_dlp": "yt-dlp", "edge_tts": "edge-tts", "PIL": "pillow", "numpy": "numpy"}
OPCIONAIS = {"faster_whisper": "faster-whisper"}  # só para ler a fala do vídeo de origem


def pasta_padrao():
    return os.path.join(os.path.expanduser("~"), "palito-videos")


def rodar(cmd, cwd=None):
    print("  >", " ".join(cmd))
    return subprocess.call(cmd, cwd=cwd, shell=(SISTEMA == "Windows"))


def copiar_kit(estudio):
    os.makedirs(estudio, exist_ok=True)
    for nome in os.listdir(KIT):
        orig = os.path.join(KIT, nome)
        dest = os.path.join(estudio, nome)
        if os.path.isdir(orig):
            if nome == "node_modules":
                continue
            shutil.copytree(orig, dest, dirs_exist_ok=True)
        else:
            shutil.copy2(orig, dest)


def tem_modulo(nome):
    return importlib.util.find_spec(nome) is not None


def node_playwright(estudio):
    """0 = ok, 1 = falta o pacote, 2 = falta o Chromium"""
    if not shutil.which("node"):
        return 1
    js = ("let p;try{p=require('playwright')}catch(e){process.exit(1)}"
          "const f=require('fs');process.exit(f.existsSync(p.chromium.executablePath())?0:2)")
    r = subprocess.run(["node", "-e", js], cwd=estudio, capture_output=True)
    return r.returncode if r.returncode in (0, 1, 2) else 1


def versao_node():
    try:
        out = subprocess.run(["node", "--version"], capture_output=True, text=True).stdout.strip()
        return int(out.lstrip("v").split(".")[0])
    except Exception:
        return 0


def comando_sistema(prog):
    if SISTEMA == "Windows":
        return {"node": "winget install -e --id OpenJS.NodeJS.LTS", "ffmpeg": "winget install -e --id Gyan.FFmpeg"}[prog]
    if SISTEMA == "Darwin":
        return {"node": "brew install node", "ffmpeg": "brew install ffmpeg"}[prog]
    return {"node": "sudo apt-get install -y nodejs npm", "ffmpeg": "sudo apt-get install -y ffmpeg"}[prog]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pasta", default=pasta_padrao())
    ap.add_argument("--instalar", action="store_true")
    a = ap.parse_args()

    pasta = os.path.abspath(os.path.expanduser(a.pasta))
    for sub in ("estudio", "origem", "nichos", "videos"):
        os.makedirs(os.path.join(pasta, sub), exist_ok=True)
    estudio = os.path.join(pasta, "estudio")
    copiar_kit(estudio)
    print(f"Pasta de trabalho: {pasta}")

    if a.instalar:
        faltam = [p for m, p in PACOTES.items() if not tem_modulo(m)]
        if faltam:
            print("Instalando pacotes Python:", ", ".join(faltam))
            rodar([sys.executable, "-m", "pip", "install", "--upgrade", *faltam])
        for m, p in OPCIONAIS.items():
            if not tem_modulo(m):
                print(f"Instalando {p} (opcional, para ler a fala do vídeo de origem)...")
                if rodar([sys.executable, "-m", "pip", "install", p]) != 0:
                    print(f"  aviso: {p} não instalou; a skill funciona sem ele.")
        if shutil.which("npm") and node_playwright(estudio) == 1:
            print("Instalando o motor de desenho (Playwright)...")
            rodar(["npm", "install", "--no-audit", "--no-fund"], cwd=estudio)
        if shutil.which("npx") and node_playwright(estudio) == 2:
            print("Baixando o Chromium (cerca de 150 MB)...")
            rodar(["npx", "playwright", "install", "chromium"], cwd=estudio)

    falta = []
    if sys.version_info < (3, 9):
        falta.append("Python 3.9 ou mais novo")
    for prog in ("ffmpeg",):
        if not shutil.which(prog) or not shutil.which("ffprobe"):
            falta.append(f"FFmpeg  ->  {comando_sistema('ffmpeg')}")
    if not shutil.which("node") or versao_node() < 18:
        falta.append(f"Node.js 18+  ->  {comando_sistema('node')}")
    faltam_py = [p for m, p in PACOTES.items() if not tem_modulo(m)]
    if faltam_py:
        falta.append("pacotes Python (" + ", ".join(faltam_py) + ")  ->  python preparar.py --instalar")
    if shutil.which("node"):
        st = node_playwright(estudio)
        if st == 1:
            falta.append("Playwright  ->  python preparar.py --instalar")
        elif st == 2:
            falta.append("Chromium  ->  python preparar.py --instalar")
    opc = [p for m, p in OPCIONAIS.items() if not tem_modulo(m)]
    if opc:
        print("Opcional ausente:", ", ".join(opc), "(sem ele não dá para transcrever a fala do vídeo de origem)")
    if os.environ.get("ELEVENLABS_API_KEY"):
        print("Chave da ElevenLabs: encontrada (só será usada se a pessoa pedir essa voz).")

    if falta:
        print("Falta:")
        for f in falta:
            print("  -", f)
        print("FALTA: " + "; ".join(f.split("  ->")[0] for f in falta))
    else:
        print("PRONTO")


if __name__ == "__main__":
    main()
