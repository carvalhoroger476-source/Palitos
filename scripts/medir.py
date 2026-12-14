"""Mede o vídeo de origem e gera imagens para olhar.

Uso: python medir.py "<pasta>/origem/<nome-curto>"   (ou o caminho do .mp4)
Gera na pasta: medidas.json, folha_gancho.jpg (primeiros 3 s), folha_01.jpg..., quadro_1..6.jpg, paleta.png
e, se o faster-whisper estiver instalado, fala_origem.txt (só para entender o ritmo e o tom; NUNCA copiar).
"""
import json
import os
import re
import subprocess
import sys


def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def ffmpeg(*a):
    r = sh(["ffmpeg", "-hide_banner", "-y", *a])
    return r.stderr


def main():
    if len(sys.argv) < 2:
        print("uso: python medir.py <pasta-da-origem ou arquivo.mp4>")
        sys.exit(1)
    alvo = os.path.abspath(sys.argv[1])
    if os.path.isdir(alvo):
        pasta = alvo
        video = os.path.join(pasta, "origem.mp4")
    else:
        pasta, video = os.path.dirname(alvo), alvo
    if not os.path.exists(video):
        print("ERRO: não achei", video)
        sys.exit(1)

    pr = json.loads(sh(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", video]).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    tem_audio = any(s["codec_type"] == "audio" for s in pr["streams"])
    dur = float(pr["format"]["duration"])
    w, h = int(v["width"]), int(v["height"])
    num, den = (v.get("avg_frame_rate") or "30/1").split("/")
    fps = round(float(num) / float(den or 1), 2) if float(den or 1) else 30
    formato = "vertical" if h > w * 1.2 else "horizontal" if w > h * 1.2 else "quadrado"
    print(f"Vídeo: {dur:.1f} s, {w}x{h} ({formato}), {fps} qps, áudio: {'sim' if tem_audio else 'não'}")

    # cortes de cena
    # nota de mudança de cada quadro; o limite se adapta (fundo branco muda pouco entre cenas)
    err = ffmpeg("-i", video, "-vf", "scale=320:-2,select='gte(scene,0)',metadata=print:key=lavfi.scene_score", "-an", "-f", "null", "-")
    pares = re.findall(r"pts_time:([\d.]+)[^\n]*\n[^\n]*scene_score=([\d.]+)", err)
    notas = sorted(float(n) for _, n in pares)
    limite = min(0.3, max(0.03, (notas[int(len(notas) * 0.95)] if notas else 0) * 2.5))
    cortes = []
    for t, n in pares:
        t = float(t)
        if float(n) > limite and (not cortes or t - cortes[-1] > 0.4):
            cortes.append(round(t, 2))
    planos = len(cortes) + 1
    print(f"Cortes de cena: {len(cortes)}  ->  um plano a cada {dur / planos:.1f} s em média")

    # folhas de quadros
    larg = 216 if formato == "vertical" else 320
    ffmpeg("-t", "3", "-i", video, "-vf", f"fps=10/3,scale={larg}:-2,tile=5x2:padding=4:color=black", "-frames:v", "1", "-q:v", "3",
           os.path.join(pasta, "folha_gancho.jpg"))
    passo = max(1.0, dur / 90)  # no máximo ~90 quadros no total
    por_folha = 18
    for f in os.listdir(pasta):
        if re.match(r"folha_\d+\.jpg$", f):
            os.remove(os.path.join(pasta, f))
    ffmpeg("-i", video, "-vf", f"fps=1/{passo:.3f},scale={larg}:-2,tile=6x3:padding=4:color=black", "-q:v", "3",
           os.path.join(pasta, "folha_%02d.jpg"))
    folhas = sorted(f for f in os.listdir(pasta) if re.match(r"folha_\d+\.jpg$", f))
    print(f"Folhas: folha_gancho.jpg + {len(folhas)} folhas (1 quadro a cada {passo:.1f} s, {por_folha} por folha)")

    for i in range(6):
        t = dur * (i + 0.5) / 6
        ffmpeg("-ss", f"{t:.2f}", "-i", video, "-frames:v", "1", "-vf", "scale='min(1080,iw)':-2", "-q:v", "2",
               os.path.join(pasta, f"quadro_{i + 1}.jpg"))

    # paleta de cores
    paleta = []
    try:
        from PIL import Image, ImageDraw, ImageFont
        amostra = os.path.join(pasta, "_amostra.png")
        ffmpeg("-i", video, "-vf", f"fps=12/{dur:.2f},scale=120:-2,tile=12x1", "-frames:v", "1", amostra)
        img = Image.open(amostra).convert("RGB")
        q = img.quantize(colors=16, method=Image.Quantize.MEDIANCUT)
        pal = q.getpalette()
        contagem = sorted(q.getcolors(), reverse=True)
        total = sum(c for c, _ in contagem)
        grupos = []  # junta tons quase iguais (vários brancos viram um só)
        for c, idx in contagem:
            rgb = pal[idx * 3: idx * 3 + 3]
            for gr in grupos:
                if sum((a - b) ** 2 for a, b in zip(gr[1], rgb)) < 40 ** 2:
                    gr[0] += c
                    break
            else:
                grupos.append([c, rgb])
        for c, (r, g, b) in sorted(grupos, key=lambda x: -x[0])[:8]:
            paleta.append({"cor": f"#{r:02x}{g:02x}{b:02x}", "fração": round(c / total, 3)})
        os.remove(amostra)
        sw = Image.new("RGB", (160 * len(paleta), 220), "white")
        d = ImageDraw.Draw(sw)
        try:
            fonte = ImageFont.truetype("arial.ttf", 22)
        except Exception:  # noqa: BLE001
            fonte = ImageFont.load_default()
        for i, p in enumerate(paleta):
            d.rectangle([i * 160, 0, i * 160 + 159, 160], fill=p["cor"])
            d.text((i * 160 + 8, 170), f"{p['cor']}\n{p['fração'] * 100:.0f}%", fill="black", font=fonte)
        sw.save(os.path.join(pasta, "paleta.png"))
        print("Cores principais:", ", ".join(f"{p['cor']} ({p['fração'] * 100:.0f}%)" for p in paleta))
    except ImportError:
        print("aviso: sem Pillow, pulei a paleta (python preparar.py --instalar)")

    # áudio: volume, partes com som e pausas
    audio = {}
    if tem_audio:
        err = ffmpeg("-i", video, "-af", "volumedetect", "-vn", "-f", "null", "-")
        m = re.search(r"mean_volume: ([-\d.]+)", err)
        audio["volume_medio_db"] = float(m.group(1)) if m else None
        err = ffmpeg("-i", video, "-af", "silencedetect=noise=-35dB:d=0.35", "-vn", "-f", "null", "-")
        sil = [float(x) for x in re.findall(r"silence_duration: ([\d.]+)", err)]
        audio["pausas"] = len(sil)
        audio["tempo_em_silencio_s"] = round(sum(sil), 1)
        print(f"Áudio: volume médio {audio['volume_medio_db']} dB, {len(sil)} pausas, {sum(sil):.1f} s em silêncio")

    # fala (opcional)
    fala = None
    if tem_audio:
        try:
            from faster_whisper import WhisperModel
            print("Lendo a fala do vídeo (pode levar 1 minuto)...")
            modelo = WhisperModel("small", device="cpu", compute_type="int8")
            segs, info = modelo.transcribe(video, vad_filter=True)
            linhas = [(s.start, s.end, s.text.strip()) for s in segs]
            texto = " ".join(t for _, _, t in linhas)
            palavras = len(texto.split())
            fala = {"idioma": info.language, "palavras": palavras, "palavras_por_minuto": round(palavras / (dur / 60))}
            with open(os.path.join(pasta, "fala_origem.txt"), "w", encoding="utf-8") as f:
                f.write("# Só para entender ritmo, tom e estrutura. NÃO copiar frases.\n")
                for a, b, t in linhas:
                    f.write(f"[{a:6.1f}-{b:6.1f}] {t}\n")
            print(f"Fala: {fala['idioma']}, {palavras} palavras, {fala['palavras_por_minuto']} palavras/min -> fala_origem.txt")
        except ImportError:
            print("Fala: não transcrevi (faster-whisper não instalado). Ouça/olhe as folhas para o ritmo.")
        except Exception as e:  # noqa: BLE001
            print("Fala: não consegui transcrever:", str(e).splitlines()[0][:150])

    medidas = {
        "duracao_s": round(dur, 2), "largura": w, "altura": h, "formato": formato, "fps": fps,
        "tem_audio": tem_audio, "cortes": cortes, "plano_medio_s": round(dur / planos, 2),
        "paleta": paleta, "audio": audio, "fala": fala, "folhas": ["folha_gancho.jpg", *folhas],
    }
    with open(os.path.join(pasta, "medidas.json"), "w", encoding="utf-8") as f:
        json.dump(medidas, f, ensure_ascii=False, indent=2)
    print("MEDIDO:", os.path.join(pasta, "medidas.json"))
    print("Agora abra com a ferramenta Read: folha_gancho.jpg, as folha_NN.jpg, os quadro_N.jpg e paleta.png")


if __name__ == "__main__":
    main()
