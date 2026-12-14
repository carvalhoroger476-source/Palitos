"""Funções comuns das vozes: separar palavras, casar tempos e gravar legendas.json."""
import json
import os
import re
import subprocess
import unicodedata


def palavras_do_texto(texto):
    texto = re.sub(r"\s+", " ", texto.replace("\n", " ")).strip()
    return [p for p in texto.split(" ") if p]


def normal(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if c.isalnum())


def duracao(arq):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", arq],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def estimar(palavras, dur, inicio=0.05):
    """Sem tempos da voz: reparte o tempo pelas letras, com pausa extra na pontuação."""
    pesos = []
    for p in palavras:
        w = len(normal(p)) + 2
        if re.search(r"[.!?…]$", p):
            w += 6
        elif re.search(r"[,;:]$", p):
            w += 3
        pesos.append(w)
    total = sum(pesos) or 1
    t, out = inicio, []
    escala = (dur - inicio - 0.1) / total
    for p, w in zip(palavras, pesos):
        d = w * escala
        fala = d * (0.75 if re.search(r"[.!?…,;:]$", p) else 0.95)
        out.append({"p": p, "i": round(t, 3), "f": round(t + fala, 3)})
        t += d
    return out


def casar(palavras, eventos):
    """palavras = texto original (com pontuação); eventos = [(texto, ini, fim)] vindos da voz.
    Devolve [{p, i, f}] com a pontuação original e os tempos da voz."""
    out, j = [], 0
    for p in palavras:
        alvo = normal(p)
        if not alvo:
            if out:
                out[-1]["p"] += " " + p
            continue
        ini = fim = None
        resto = alvo
        # junta um ou mais eventos até cobrir a palavra (ex.: "R$100" pode virar 2 eventos)
        k = j
        while k < len(eventos) and resto:
            e = normal(eventos[k][0])
            if not e:
                k += 1
                continue
            if resto.startswith(e) or e.startswith(resto):
                ini = eventos[k][1] if ini is None else ini
                fim = eventos[k][2]
                resto = resto[len(e):] if resto.startswith(e) else ""
                k += 1
            else:
                break
        if ini is None:
            # não casou: tenta achar adiante (até 3 eventos)
            for kk in range(j, min(j + 3, len(eventos))):
                if normal(eventos[kk][0]) == alvo:
                    ini, fim, k = eventos[kk][1], eventos[kk][2], kk + 1
                    break
        if ini is None:
            out.append({"p": p, "i": None, "f": None})
        else:
            out.append({"p": p, "i": round(ini, 3), "f": round(fim, 3)})
            j = k
    # preenche buracos por interpolação
    for n, w in enumerate(out):
        if w["i"] is None:
            ant = next((out[m]["f"] for m in range(n - 1, -1, -1) if out[m]["f"] is not None), 0.0)
            prox = next((out[m]["i"] for m in range(n + 1, len(out)) if out[m]["i"] is not None), ant + 0.4)
            w["i"], w["f"] = round(ant, 3), round(max(ant + 0.05, (ant + prox) / 2), 3)
    return out


def gravar(saida_audio, palavras, fonte):
    arq = os.path.join(os.path.dirname(os.path.abspath(saida_audio)), "legendas.json")
    with open(arq, "w", encoding="utf-8") as f:
        json.dump({"fonte": fonte, "duracao": round(duracao(saida_audio), 3), "palavras": palavras}, f, ensure_ascii=False, indent=1)
    return arq
