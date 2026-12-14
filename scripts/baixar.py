"""Baixa o vídeo de origem (link) ou copia o arquivo que a pessoa mandou.

Uso: python baixar.py "<link ou caminho do .mp4>" "<pasta>/origem/<nome-curto>"
Saída: <destino>/origem.mp4 e info.json.
Imprime OK: <arquivo>  |  PRECISA_ARQUIVO (peça o .mp4 à pessoa)  |  ERRO: ...
Nunca peça senha nem cookie.
"""
import json
import os
import re
import shutil
import subprocess
import sys

PRECISA = re.compile(r"login|log in|cookie|private|privad|rate.?limit|not available|unavailable|403|401|"
                     r"allowlist|forbidden|empty media|requested content is not available|sign in", re.I)


def converter_para_mp4(orig, dest):
    if orig.lower().endswith(".mp4"):
        shutil.copy2(orig, dest)
        return
    subprocess.check_call(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", orig,
                           "-c:v", "libx264", "-crf", "18", "-c:a", "aac", dest])


def main():
    if len(sys.argv) < 3:
        print("uso: python baixar.py <link ou arquivo> <pasta-destino>")
        sys.exit(1)
    fonte, destino = sys.argv[1], os.path.abspath(sys.argv[2])
    os.makedirs(destino, exist_ok=True)
    saida = os.path.join(destino, "origem.mp4")

    caminho = os.path.expanduser(fonte.strip('"'))
    if os.path.isfile(caminho):
        converter_para_mp4(caminho, saida)
        with open(os.path.join(destino, "info.json"), "w", encoding="utf-8") as f:
            json.dump({"fonte": "arquivo", "arquivo": os.path.basename(caminho)}, f, ensure_ascii=False, indent=2)
        print("OK:", saida)
        return

    if not re.match(r"https?://", fonte):
        print("ERRO: isso não é um link nem um arquivo que eu consiga achar:", fonte)
        sys.exit(1)
    try:
        import yt_dlp
    except ImportError:
        print("ERRO: falta o yt-dlp. Rode: python preparar.py --instalar")
        sys.exit(1)

    opcoes = {
        "outtmpl": os.path.join(destino, "baixado.%(ext)s"),
        "format": "bv*[height<=1920]+ba/b",
        "merge_output_format": "mp4",
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
    }
    try:
        with yt_dlp.YoutubeDL(opcoes) as ydl:
            info = ydl.extract_info(fonte, download=True)
            arq = ydl.prepare_filename(info)
    except Exception as e:  # noqa: BLE001
        msg = str(e)
        if PRECISA.search(msg) or "instagram.com" in fonte:
            print("Motivo:", msg.splitlines()[0][:200])
            print("PRECISA_ARQUIVO")
            sys.exit(2)
        print("ERRO:", msg.splitlines()[0][:300])
        sys.exit(1)

    base = os.path.splitext(arq)[0]
    achado = next((base + ext for ext in (".mp4", ".mkv", ".webm", ".mov") if os.path.exists(base + ext)), None)
    if not achado:
        print("ERRO: o download terminou mas não achei o arquivo.")
        sys.exit(1)
    converter_para_mp4(achado, saida)
    if achado != saida:
        os.remove(achado)
    resumo = {k: info.get(k) for k in ("title", "uploader", "duration", "description", "webpage_url", "like_count", "view_count")}
    with open(os.path.join(destino, "info.json"), "w", encoding="utf-8") as f:
        json.dump(resumo, f, ensure_ascii=False, indent=2)
    print("OK:", saida)


if __name__ == "__main__":
    main()
