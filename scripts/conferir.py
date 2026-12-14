"""Confere o MP4 final antes de entregar.

Uso: python conferir.py <video.mp4> [--alvo 70]
Mostra duração, tamanho, qps, áudio, volume, e gera folha_final.jpg (18 quadros) para abrir com a ferramenta Read.
Última linha: OK ou AVISOS: ...
"""
import json
import os
import re
import subprocess
import sys


def main():
    if len(sys.argv) < 2:
        print("uso: python conferir.py <video.mp4> [--alvo segundos]")
        sys.exit(1)
    v = os.path.abspath(sys.argv[1])
    alvo = float(sys.argv[sys.argv.index("--alvo") + 1]) if "--alvo" in sys.argv else None
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", v],
                                   capture_output=True, text=True).stdout)
    vs = next((s for s in pr["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in pr["streams"] if s["codec_type"] == "audio"), None)
    dur = float(pr["format"]["duration"])
    mb = os.path.getsize(v) / 1e6
    avisos = []
    print(f"Arquivo: {v}\nDuração: {dur:.1f} s · {vs['width']}x{vs['height']} · {vs['avg_frame_rate']} qps · {mb:.1f} MB")
    if vs.get("pix_fmt") != "yuv420p":
        avisos.append("formato de cor não é yuv420p (pode não tocar no celular)")
    if not au:
        avisos.append("sem áudio")
    else:
        err = subprocess.run(["ffmpeg", "-hide_banner", "-i", v, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
        m = re.findall(r"I:\s+([-\d.]+) LUFS", err)
        pk = re.findall(r"Peak:\s+([-\d.]+) dBFS", err)
        lufs = float(m[-1]) if m else None
        pico = float(pk[-1]) if pk else None
        print(f"Volume: {lufs} LUFS (ideal entre -16 e -12) · pico {pico} dBFS")
        if lufs is not None and not -17 <= lufs <= -11:
            avisos.append(f"volume fora do ideal ({lufs} LUFS)")
        if pico is not None and pico > -0.5:
            avisos.append("áudio pode estourar (pico alto)")
    if alvo and abs(dur - alvo) > max(3, alvo * 0.1):
        avisos.append(f"duração {dur:.0f} s longe do alvo {alvo:.0f} s")
    larg = 180 if vs["height"] > vs["width"] else 320
    folha = os.path.join(os.path.dirname(v), "folha_final.jpg")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", v, "-vf",
                    f"fps=18/{dur:.2f},scale={larg}:-2,tile=6x3:padding=4:color=black", "-frames:v", "1", "-q:v", "3", folha])
    print("Folha final:", folha, "(abra com a ferramenta Read)")
    print("AVISOS: " + "; ".join(avisos) if avisos else "OK")


if __name__ == "__main__":
    main()
