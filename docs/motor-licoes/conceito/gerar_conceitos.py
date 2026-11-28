"""Concept art dos 3 atos de "O Computador Não Adivinha Nada".

Monta as cenas com os assets reais do motor (tiles e objetos da oficina, Byte e protagonista), aplica a direção
de luz pretendida para o jogo (ambiente escuro, luzes ciano, bloom, partículas) e desenha por cima a interface
proposta (terminal do ombro, diálogos e anotações).

Rodar da raiz do repositório:  python docs/motor-licoes/conceito/gerar_conceitos.py
Requer Pillow e NumPy. Escreve só nesta pasta (ato1.png, ato2.png, ato3.png).
"""
import heapq
import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]
ASSETS = RAIZ / "app/frontend/src/motor/assets"
T = 32

# ---------------------------------------------------------------- assets
TILES = Image.open(ASSETS / "oficina/tilesheet/oficina_tilesheet.png").convert("RGBA")
OBJ = {p.stem.split("_", 1)[1]: Image.open(p).convert("RGBA") for p in (ASSETS / "oficina/png").glob("*/*.png")}
BYTE = Image.open(ASSETS / "byte/spritesheet/byte_spritesheet.png").convert("RGBA")
PROTA = Image.open(ASSETS / "protagonista/spritesheet/protagonista_spritesheet.png").convert("RGBA")
MAPA = json.loads((ASSETS / "mapas/laboratorio/oficina.tmj").read_text(encoding="utf-8"))
CAMADA = {c["name"]: c for c in MAPA["layers"]}
CHAO = CAMADA["chao"]["data"]
PAREDES = CAMADA["paredes"]["data"]
MW, MH = MAPA["width"], MAPA["height"]

GID_OBJ = {}
COLIDE = {}
for ts in MAPA["tilesets"]:
    for t in ts.get("tiles", []):
        if "image" not in t:
            continue
        nome = Path(t["image"]).stem.split("_", 1)[1]
        GID_OBJ[ts["firstgid"] + t["id"]] = nome
        props = {p["name"]: p["value"] for p in t.get("properties", [])}
        COLIDE[nome] = props.get("colide", True)


def tile(i):
    return TILES.crop(((i % 8) * T, (i // 8) * T, (i % 8) * T + T, (i // 8) * T + T))


def quadro_byte(col, lin, espelhar=False):
    q = BYTE.crop((col * 32, lin * 32, col * 32 + 32, lin * 32 + 32))
    return q.transpose(Image.FLIP_LEFT_RIGHT) if espelhar else q


def quadro_prota(col, lin, espelhar=False):
    q = PROTA.crop((col * 32, lin * 48, col * 32 + 32, lin * 48 + 48))
    return q.transpose(Image.FLIP_LEFT_RIGHT) if espelhar else q


def fonte(nome, tamanho):
    try:
        return ImageFont.truetype(f"C:/Windows/Fonts/{nome}", tamanho)
    except OSError:
        return ImageFont.load_default()


F_COD = lambda t: fonte("consola.ttf", t)
F_CODB = lambda t: fonte("consolab.ttf", t)
F_TIT = lambda t: fonte("seguibl.ttf", t)
F_UI = lambda t: fonte("seguisb.ttf", t)
F_TXT = lambda t: fonte("segoeui.ttf", t)

CIANO = (48, 248, 248)
CIANO_M = (16, 176, 232)
ROXO = (130, 86, 228)
ROXO_C = (178, 140, 255)
LARANJA = (232, 160, 72)
VERMELHO = (255, 90, 106)
AMARELO = (255, 226, 122)
BRANCO = (236, 244, 255)
CINZA = (120, 146, 180)
FUNDO_UI = (6, 12, 30)


# ---------------------------------------------------------------- montagem de cenas (resolução lógica)
class Cena:
    """Imagem lógica + lista de sprites ordenados pela base (mesma regra de profundidade do motor)."""

    def __init__(self, largura, altura):
        self.img = Image.new("RGBA", (largura, altura), (4, 10, 24, 255))
        self.sprites = []  # (profundidade, imagem, x, y)
        self.luzes = []  # (x, y, raio, cor, força) em px lógicos
        self.faiscas = []  # (x, y, intensidade)

    def objeto(self, nome, x, base):
        im = OBJ[nome]
        prof = -1 if not COLIDE.get(nome, True) else base
        self.sprites.append((prof, im, x, base - im.height))

    def byte(self, cx, cy, col, lin, espelhar=False, prof=None):
        self.sprites.append((prof if prof is not None else cy + 11, quadro_byte(col, lin, espelhar), cx - 16, cy - 16))

    def prota(self, pes_x, pes_y, col, lin, espelhar=False):
        self.sprites.append((pes_y + 6, quadro_prota(col, lin, espelhar), pes_x - 16, pes_y - 44))

    def extra(self, im, x, y, prof):
        self.sprites.append((prof, im, x, y))

    def compor(self):
        for _, im, x, y in sorted(self.sprites, key=lambda s: s[0]):
            self.img.alpha_composite(im, (int(x), int(y)))
        return self.img


def sala(cols, lins):
    """Sala retangular no mesmo padrão da oficina: parede de topo, borda, fachada de 2 tiles e piso em placas."""
    cena = Cena(cols * T, lins * T)
    for r in range(lins):
        for c in range(cols):
            if r in (0, lins - 1) or c in (0, cols - 1):
                tid = 25 if (r + c) % 6 == 0 else 26 if (r * 7 + c) % 11 == 0 else 24
            elif r == 1:
                tid = 32 if c == 1 else 33 if c == cols - 2 else 27
            elif r == lins - 2:
                tid = 34 if c == 1 else 35 if c == cols - 2 else (38 if c % 9 == 0 else 28)
            elif c == 1:
                tid = 36 if r % 7 == 0 else 29
            elif c == cols - 2:
                tid = 37 if r % 7 == 0 else 30
            elif r == 2:
                tid = 41 if c % 7 == 4 else 42 if c % 9 == 1 else 40
            elif r == 3:
                tid = 49 if c % 7 == 4 else 50 if c % 9 == 1 else 48
            else:
                tid = CHAO[(4 + (r - 4) % 24) * MW + 2 + (c - 2) % 36] - 1
            if tid >= 0:
                cena.img.alpha_composite(tile(tid), (c * T, r * T))
    return cena


def oficina_inteira():
    cena = Cena(MW * T, MH * T)
    for camada in (CHAO, PAREDES):
        for i, gid in enumerate(camada):
            if gid:
                cena.img.alpha_composite(tile(gid - 1), ((i % MW) * T, (i // MW) * T))
    for o in CAMADA["objetos"]["objects"]:
        cena.objeto(GID_OBJ[o["gid"]], round(o["x"]), round(o["y"]))
    return cena


def grade(img, alfa=18):
    """Linhas finas dos blocos sobre o piso: o cenário inteiro é dividido em blocos de 32 px."""
    camada = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(camada)
    for x in range(0, img.width, T):
        d.line([(x, 0), (x, img.height)], fill=(*CIANO, alfa))
    for y in range(0, img.height, T):
        d.line([(0, y), (img.width, y)], fill=(*CIANO, alfa))
    img.alpha_composite(camada)


# ---------------------------------------------------------------- luz e pós-processamento (alta resolução)
def luzes_do_mapa(cena, objetos):
    """Fontes de luz padrão de cada tipo de objeto (lâmpadas, telas, pilares)."""
    for nome, x, base in objetos:
        im = OBJ[nome]
        cx, cy = x + im.width / 2, base - im.height / 2
        if nome.startswith("luminariaParede") and "desligada" not in nome:
            cena.luzes.append((cx, cy + 10, 150, CIANO_M, 0.55))
        elif nome == "pilarLuz":
            cena.luzes.append((cx, cy, 110, CIANO, 0.5))
        elif nome == "painelLuz":
            cena.luzes.append((cx, cy, 110, CIANO, 0.45))
        elif nome in ("mesaTerminal", "terminalPedestal"):
            cena.luzes.append((cx, cy - 10, 90, CIANO_M, 0.4))
        elif nome == "maquinaGerador":
            cena.luzes.append((cx - 30, cy, 170, (40, 110, 255), 0.6))
        elif nome == "plataformaMontagem":
            cena.luzes.append((cx, cy - 6, 150, CIANO, 0.45))
        elif nome == "estacaoRecarga":
            cena.luzes.append((cx, cy, 110, CIANO, 0.35))
        elif nome == "porta":
            cena.luzes.append((cx, base - 70, 120, CIANO, 0.4))


def renderizar(cena, escala, ambiente=0.55, recorte=None, seed=7):
    """Amplia em pixel art (vizinho mais próximo) e aplica luz ambiente, luzes, bloom, faíscas e vinheta."""
    base_l = cena.compor()
    if recorte:
        base_l = base_l.crop(recorte)
        ox, oy = recorte[0], recorte[1]
    else:
        ox = oy = 0
    W, H = base_l.width * escala, base_l.height * escala
    base_img = base_l.resize((W, H), Image.NEAREST).convert("RGB")
    base = np.asarray(base_img).astype(np.float32) / 255

    luz = np.zeros((H, W, 3), np.float32)
    for (x, y, raio, cor, forca) in cena.luzes:
        cx, cy, r = (x - ox) * escala, (y - oy) * escala, raio * escala
        x0, x1 = max(0, int(cx - r)), min(W, int(cx + r))
        y0, y1 = max(0, int(cy - r)), min(H, int(cy + r))
        if x0 >= x1 or y0 >= y1:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        f = np.clip(1 - np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r, 0, 1) ** 2 * forca
        luz[y0:y1, x0:x1] += f[..., None] * (np.array(cor, np.float32) / 255)

    # Vinheta: bordas mais escuras puxam o olho para o centro da ação.
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    vinheta = np.clip(1.15 - 0.45 * d ** 1.6, 0.35, 1)[..., None]

    # Pixels emissivos (telas, LEDs ciano, faíscas do sprite) continuam acesos no escuro.
    lum = base.max(axis=2)
    sat = lum - base.min(axis=2)
    emissivo = np.clip((lum - 0.62) / 0.3, 0, 1) * np.clip(sat / 0.35, 0.2, 1)
    tingido = np.array([0.82, 0.86, 1.0], np.float32)
    saida = base * tingido * ambiente * vinheta + base * luz * 1.25 + luz * 0.12
    saida = np.maximum(saida, base * emissivo[..., None])

    # Faíscas: pontos quentes com rastro, que também entram no bloom.
    fa = Image.new("RGB", (W, H))
    df = ImageDraw.Draw(fa)
    rnd = random.Random(seed)
    for (x, y, intensidade) in cena.faiscas:
        cx, cy = (x - ox) * escala, (y - oy) * escala
        for _ in range(int(10 * intensidade)):
            a = rnd.uniform(0, 2 * math.pi)
            dist = rnd.uniform(4, 26) * escala / 3
            px, py = cx + math.cos(a) * dist, cy + math.sin(a) * dist - rnd.uniform(0, 8)
            tam = escala if rnd.random() < 0.7 else escala * 2
            cor = AMARELO if rnd.random() < 0.6 else (255, 255, 255) if rnd.random() < 0.5 else CIANO
            df.line([(px, py), (px - math.cos(a) * tam * 1.5, py - math.sin(a) * tam * 1.5)], fill=tuple(c // 2 for c in cor), width=max(1, escala // 2))
            df.rectangle([px, py, px + tam - 1, py + tam - 1], fill=cor)
    fa_np = np.asarray(fa).astype(np.float32) / 255
    saida = np.maximum(saida, fa_np)

    brilho = np.clip(saida, 0, 1) * np.clip((saida.max(axis=2, keepdims=True) - 0.5) / 0.5, 0, 1)
    b_img = Image.fromarray((np.clip(brilho, 0, 1) * 255).astype(np.uint8))
    bloom = (np.asarray(b_img.filter(ImageFilter.GaussianBlur(3 * escala))).astype(np.float32) * 0.7
             + np.asarray(b_img.filter(ImageFilter.GaussianBlur(10 * escala))).astype(np.float32) * 0.6) / 255
    saida = 1 - (1 - np.clip(saida, 0, 1)) * (1 - np.clip(bloom, 0, 1))  # mistura "tela"
    return Image.fromarray((np.clip(saida, 0, 1) * 255).astype(np.uint8)).convert("RGBA")


def poeira(img, n, seed, area=None):
    """Partículas de poeira luminosa flutuando (pós-processo barato que dá vida ao ar)."""
    rnd = random.Random(seed)
    camada = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(camada)
    x0, y0, x1, y1 = area or (0, 0, img.width, img.height)
    for _ in range(n):
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        r = rnd.choice([2, 2, 3, 4])
        a = rnd.randint(40, 150)
        d.ellipse([x - r * 2, y - r * 2, x + r * 2, y + r * 2], fill=(*CIANO, a // 6))
        d.rectangle([x, y, x + r - 1, y + r - 1], fill=(*CIANO, a))
    img.alpha_composite(camada)


# ---------------------------------------------------------------- interface (alta resolução, sem pós-processo)
def translucido(img, desenhar):
    """ImageDraw substitui o alfa em vez de misturar: desenhos semitransparentes vão numa camada à parte."""
    camada = Image.new("RGBA", img.size, (0, 0, 0, 0))
    desenhar(ImageDraw.Draw(camada))
    img.alpha_composite(camada)


def prancha(cena_img, x, y, borda=CIANO):
    """Fundo 1920x1080 com grade discreta e a cena emoldurada na posição dada."""
    img = Image.new("RGBA", (1920, 1080), (3, 7, 18, 255))

    def grade_fundo(d):
        for yy in range(0, 1080, 32):
            d.line([(0, yy), (1920, yy)], fill=(*CIANO, 8))
        for xx in range(0, 1920, 32):
            d.line([(xx, 0), (xx, 1080)], fill=(*CIANO, 8))

    translucido(img, grade_fundo)
    brilho_ui(img, lambda d: d.rectangle([x - 2, y - 2, x + cena_img.width + 1, y + cena_img.height + 1], outline=(*borda, 255), width=2), raio=16, forca=0.8)
    img.alpha_composite(cena_img, (x, y))
    return img


def brilho_ui(img, desenhar, raio=14, forca=1.0):
    """Desenha um elemento e um halo borrado dele por baixo (neon)."""
    halo = Image.new("RGBA", img.size, (0, 0, 0, 0))
    desenhar(ImageDraw.Draw(halo))
    halo = halo.filter(ImageFilter.GaussianBlur(raio))
    if forca != 1:
        a = np.asarray(halo).astype(np.float32)
        a[..., 3] = np.clip(a[..., 3] * forca, 0, 255)
        halo = Image.fromarray(a.astype(np.uint8))
    img.alpha_composite(halo)
    nitido = Image.new("RGBA", img.size, (0, 0, 0, 0))
    desenhar(ImageDraw.Draw(nitido))
    img.alpha_composite(nitido)


def painel(img, caixa, borda=CIANO, fundo=(*FUNDO_UI, 250), raio=14, titulo=None):
    brilho_ui(img, lambda d: d.rounded_rectangle(caixa, raio, outline=(*borda, 255), width=3), raio=12)
    translucido(img, lambda d: d.rounded_rectangle(caixa, raio, fill=fundo))

    # Linhas de varredura discretas, como nas telas do cenário (camada própria: não podem furar o fundo).
    def varredura(d):
        for y in range(caixa[1] + 6, caixa[3] - 4, 4):
            d.line([(caixa[0] + 6, y), (caixa[2] - 6, y)], fill=(*CIANO, 7))

    translucido(img, varredura)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(caixa, raio, outline=(*borda, 255), width=3)
    if titulo:
        f = F_CODB(20)
        x0, y0, x1, _ = caixa
        translucido(img, lambda dd: dd.rectangle([x0 + 3, y0 + 3, x1 - 3, y0 + 38], fill=(*borda, 40)))
        d = ImageDraw.Draw(img)
        d.text((x0 + 18, y0 + 9), titulo, font=f, fill=(*borda, 255))
        for i, cor in enumerate([(255, 90, 106), AMARELO, CIANO]):
            cx = x1 - 26 - i * 20
            d.ellipse([cx - 5, y0 + 15, cx + 5, y0 + 25], fill=(*cor, 220))


PALAVRAS = {"robo": CIANO, "braco": CIANO, "navegacao": CIANO}


def linha_codigo(d, x, y, texto, f, cor_base=BRANCO):
    """Realce simples: objeto em ciano, método em branco, números em laranja, nomes em roxo, comentário em cinza."""
    if texto.startswith("//") or texto.startswith("#"):
        d.text((x, y), texto, font=f, fill=CINZA)
        return
    i = 0
    while i < len(texto):
        ch = texto[i]
        if ch.isdigit():
            j = i
            while j < len(texto) and texto[j].isdigit():
                j += 1
            pedaco, cor = texto[i:j], LARANJA
        elif ch.isalpha():
            j = i
            while j < len(texto) and (texto[j].isalnum() or texto[j] in "_ãçéêíóõú"):
                j += 1
            pedaco = texto[i:j]
            antes = texto[i - 1] if i else ""
            cor = PALAVRAS.get(pedaco, ROXO_C if antes == "(" else cor_base)
        elif texto.startswith("//", i):
            pedaco, cor = texto[i:], CINZA
            j = len(texto)
        else:
            j = i + 1
            pedaco, cor = ch, (150, 170, 200) if ch in "().," else cor_base
        d.text((x, y), pedaco, font=f, fill=cor)
        x += d.textlength(pedaco, font=f)
        i = j


def dialogo(img, caixa, nome, fala, cor_nome=CIANO, retrato=None):
    painel(img, caixa, borda=cor_nome, raio=16)
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = caixa
    tx = x0 + 28
    if retrato is not None:
        lado = y1 - y0 - 36
        r = retrato.resize((lado, int(lado * retrato.height / retrato.width)), Image.NEAREST)
        quadro = (x0 + 18, y0 + 18, x0 + 18 + lado, y1 - 18)
        d.rounded_rectangle(quadro, 10, fill=(14, 26, 54, 255), outline=(*cor_nome, 160), width=2)
        img.alpha_composite(r.crop((0, 0, lado, lado - 4)), (quadro[0], quadro[1] + 2))
        tx = quadro[2] + 22
    f_nome = F_UI(26)
    largura_nome = d.textlength(nome, font=f_nome)
    d.rounded_rectangle([tx - 10, y0 - 20, tx + largura_nome + 14, y0 + 16], 9, fill=(*cor_nome, 255))
    d.text((tx, y0 - 18), nome, font=f_nome, fill=FUNDO_UI)
    f = F_TXT(28)
    linhas, atual = [], ""
    for palavra in fala.split():
        teste = (atual + " " + palavra).strip()
        if d.textlength(teste, font=f) > x1 - tx - 30:
            linhas.append(atual)
            atual = palavra
        else:
            atual = teste
    linhas.append(atual)
    for i, l in enumerate(linhas):
        d.text((tx, y0 + 30 + i * 38), l, font=f, fill=BRANCO)
    d.polygon([(x1 - 34, y1 - 26), (x1 - 20, y1 - 26), (x1 - 27, y1 - 17)], fill=(*cor_nome, 255))


def titulo(img, ato, nome, conceito):
    d = ImageDraw.Draw(img)
    camada = Image.new("RGBA", img.size, (0, 0, 0, 0))
    dc = ImageDraw.Draw(camada)
    for i in range(140):
        dc.line([(0, i), (img.width, i)], fill=(2, 6, 18, int(190 * (1 - i / 140) ** 1.5)))
    img.alpha_composite(camada)
    brilho_ui(img, lambda dd: dd.text((48, 26), ato, font=F_TIT(30), fill=(*CIANO, 255)), raio=8)
    d.text((48, 62), nome, font=F_TIT(44), fill=BRANCO)
    f = F_UI(20)
    largura = d.textlength(conceito, font=f)
    translucido(img, lambda dd: dd.rounded_rectangle([img.width - largura - 78, 30, img.width - 40, 66], 18, outline=(*ROXO_C, 200), width=2, fill=(30, 16, 70, 160)))
    d = ImageDraw.Draw(img)
    d.text((img.width - largura - 59, 35), conceito, font=f, fill=ROXO_C)


def anotacao(img, numero, alvo, rotulo, pos, cor=AMARELO):
    """Marcador numerado com linha até o ponto da cena (estilo prancha de concept art)."""
    d = ImageDraw.Draw(img)
    d.line([alvo, pos], fill=(*cor, 255), width=3)
    d.ellipse([alvo[0] - 6, alvo[1] - 6, alvo[0] + 6, alvo[1] + 6], outline=(*cor, 255), width=3)
    f = F_UI(22)
    largura = d.textlength(rotulo, font=f)
    x, y = pos
    translucido(img, lambda dd: dd.rounded_rectangle([x - 20, y - 20, x + largura + 40, y + 20], 20, fill=(*FUNDO_UI, 235), outline=(*cor, 255), width=2))
    d = ImageDraw.Draw(img)
    d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=(*cor, 255))
    d.text((x, y), str(numero), font=F_TIT(20), fill=FUNDO_UI, anchor="mm")
    d.text((x + 24, y - 13), rotulo, font=f, fill=BRANCO)


def bloco_numerado(img, x, y, lado, n, cor=CIANO, tracejado=False, alfa=70):
    def desenhar(d):
        d.rectangle([x + 4, y + 4, x + lado - 4, y + lado - 4], outline=(*cor, 255), width=4)

    camada = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(camada).rectangle([x + 4, y + 4, x + lado - 4, y + lado - 4], fill=(*cor, alfa))
    img.alpha_composite(camada)
    if tracejado:
        d = ImageDraw.Draw(img)
        for i in range(0, lado - 8, 14):
            for a, b in (((x + 4 + i, y + 4), (x + 4 + min(i + 7, lado - 8), y + 4)),
                         ((x + 4 + i, y + lado - 4), (x + 4 + min(i + 7, lado - 8), y + lado - 4)),
                         ((x + 4, y + 4 + i), (x + 4, y + 4 + min(i + 7, lado - 8))),
                         ((x + lado - 4, y + 4 + i), (x + lado - 4, y + 4 + min(i + 7, lado - 8)))):
                d.line([a, b], fill=(*cor, 255), width=4)
    else:
        brilho_ui(img, desenhar, raio=10)
    if n is not None:
        brilho_ui(img, lambda d: d.text((x + lado / 2, y + lado / 2), str(n), font=F_TIT(int(lado * 0.42)), fill=(*BRANCO, 255), anchor="mm"), raio=6)


# ---------------------------------------------------------------- pixel art extra (props da história)
def px_art(linhas, cores):
    im = Image.new("RGBA", (len(linhas[0]), len(linhas)))
    for y, l in enumerate(linhas):
        for x, ch in enumerate(l):
            if ch in cores:
                im.putpixel((x, y), cores[ch])
    return im


CORES_PROPS = {
    "k": (8, 16, 40, 255), "o": (232, 176, 64, 255), "O": (255, 224, 122, 255), "d": (150, 100, 30, 255),
    "c": (48, 248, 248, 255), "C": (208, 255, 255, 255), "m": (16, 88, 136, 255), "g": (110, 136, 170, 255),
    "G": (190, 208, 230, 255), "r": (210, 60, 70, 255), "R": (255, 120, 120, 255), "y": (216, 160, 40, 255),
    "b": (26, 100, 200, 255), "B": (90, 160, 255, 255), "p": (96, 56, 196, 255), "w": (240, 248, 255, 255),
}
PEN_DRIVE = px_art([
    "kkkkkkkkk.",
    "kpppppwGGk",
    "kpccpppGGk",
    "kpppppwGGk",
    "kkkkkkkkk.",
], CORES_PROPS)
CHAVE_PORTA = px_art([
    ".kkk.......",
    "kOook......",
    "ko.okkkkkkk",
    "kOooooooooo",
    "kkkk.kdk.dk",
    "....k.k..k.",
], CORES_PROPS)
CHAVE_FENDA = px_art([
    "krrrkgggggk.",
    "kRrrkGGGGGGk",
    "krrrkgggggk.",
], CORES_PROPS)
CHAVE_INGLESA = px_art([
    "kk........kk",
    "kgk......kGk",
    "kGgkkkkkkgGk",
    ".kGGGGGGGGk.",
    "..kkkkkkkk..",
], CORES_PROPS)
CHAVE_GERAL = px_art([
    "kkkkkkkkkkkk",
    "kyykyykyykyk",
    "kgggggggggk.",
    "kgkkkkkkkgk.",
    "kgkrrk.kkgk.",
    "kgkRrkkwkgk.",
    "kgkrrkkkkgk.",
    "kgkkkkkkkgk.",
    "kgggggggggk.",
    "kkkkkkkkkkk.",
], CORES_PROPS)
CONECTORES = [px_art(["kkkkk", f"k{c}{c}{c}k", f"k{c}C{c}k", "kgggk", ".kgk."], CORES_PROPS) for c in "brO"]


# ---------------------------------------------------------------- figurantes (troca de paleta, só para a prancha)
def trocar_cores(im, mapa):
    a = np.asarray(im).copy()
    for de, para in mapa.items():
        de_rgb = tuple(int(de[i:i + 2], 16) for i in (1, 3, 5))
        para_rgb = tuple(int(para[i:i + 2], 16) for i in (1, 3, 5))
        m = (a[..., 0] == de_rgb[0]) & (a[..., 1] == de_rgb[1]) & (a[..., 2] == de_rgb[2]) & (a[..., 3] > 0)
        a[m, :3] = para_rgb
    return Image.fromarray(a)


# Jaleco branco no lugar do moletom; cabelo e pele variam por pessoa.
JALECO = {"#a27cf4": "#ffffff", "#8256e4": "#eef3fa", "#6038c4": "#d4deec", "#40228c": "#9aa8c0"}
CABELOS = {
    "loiro": {"#6a4470": "#f0cc78", "#3c2446": "#c89a48", "#22122a": "#8a6428"},
    "grisalho": {"#6a4470": "#d8dce6", "#3c2446": "#a0a6b4", "#22122a": "#6a7080"},
    "preto": {"#6a4470": "#3a3440", "#3c2446": "#1c1820", "#22122a": "#0c0a10"},
    "ruivo": {"#6a4470": "#f08a50", "#3c2446": "#c05828", "#22122a": "#7a3418"},
}
PELES = {
    "clara": {"#d4925f": "#f4cca8", "#b47048": "#e0a882", "#864c2e": "#b47a58"},
    "media": {},
    "escura": {"#d4925f": "#8a5434", "#b47048": "#6a3c24", "#864c2e": "#4a2814"},
}
ROBOS = {
    "laranja": {"#ffffff": "#fff2d8", "#eaf4ff": "#ffd79a", "#bcd0e6": "#f0a040", "#8ea8c6": "#c47422", "#5e7898": "#844a14",
                "#1a64c8": "#3a3a48", "#3a8ae8": "#5a5a6a"},
    "verde": {"#ffffff": "#effff0", "#eaf4ff": "#c8f4cc", "#bcd0e6": "#6cc878", "#8ea8c6": "#3a9450", "#5e7898": "#22603a",
              "#1a64c8": "#145028", "#3a8ae8": "#2a7a40"},
}


def cientista(col, lin, cabelo, pele, espelhar=False):
    return trocar_cores(trocar_cores(trocar_cores(quadro_prota(col, lin, espelhar), JALECO), CABELOS[cabelo]), PELES[pele])


def robo_oficina(col, lin, cor, espelhar=False):
    return trocar_cores(quadro_byte(col, lin, espelhar), ROBOS[cor])


# ---------------------------------------------------------------- ATO 1
def ato1():
    S = 3
    cena = sala(20, 12)
    objetos = [
        ("porta", 256, 128), ("pilarLuz", 224, 128), ("pilarLuz", 352, 128),
        ("luminariaParede", 128, 96), ("luminariaParede", 480, 96),
        ("prateleira", 432, 160), ("extintor", 392, 160), ("planta", 64, 176),
        ("painelLuz", 64, 288), ("armarioDuplo", 96, 192),
        ("estacaoRecarga", 304, 272),
        ("caixaGrande", 496, 320), ("caixaAzul", 464, 320), ("caixaLaranja", 528, 256),
        ("terminalPedestal_desligado", 544, 224),
    ]
    for o in objetos:
        cena.objeto(*o)
    luzes_do_mapa(cena, objetos)
    grade(cena.img)

    # Byte danificado na estação (perfil, olhando para os 4 blocos), protagonista digitando ao lado.
    cena.byte(336, 240, 17, 2)
    cena.prota(256, 252, 9, 2)
    cena.luzes.append((330, 236, 70, CIANO, 0.25))
    cena.luzes.append((292, 214, 60, CIANO, 0.5))  # tela do terminal iluminando o rosto
    cena.faiscas.append((326, 252, 1.6))
    cena.faiscas.append((330, 250, 1.0))

    img = renderizar(cena, S, ambiente=0.5, recorte=(0, 12, 640, 372))
    poeira(img, 70, 3)
    oy = 12 * S

    # Os 4 blocos que o comando completo vai percorrer.
    for i in range(4):
        x, y = (11 + i) * T * S, 7 * T * S - oy
        bloco_numerado(img, x, y, T * S, i + 1, tracejado=True, alfa=35)
    d = ImageDraw.Draw(img)

    # "?" sobre a cabeça do Byte.
    brilho_ui(img, lambda dd: dd.text((336 * S + 6, (240 - 34) * S - oy), "?", font=F_TIT(84), fill=(*AMARELO, 255), anchor="mm"), raio=10)

    # Terminal aberto a partir do ombro do Byte.
    caixa = (560, 140, 1170, 430)
    ombro = (330 * S, (236) * S - oy)
    brilho_ui(img, lambda dd: dd.line([ombro, (caixa[0] + 60, caixa[3])], fill=(*CIANO, 200), width=3), raio=6)
    painel(img, caixa, titulo="TERMINAL DE EMERGÊNCIA · BYTE")
    d = ImageDraw.Draw(img)
    f = F_COD(30)
    linha_codigo(d, caixa[0] + 26, caixa[1] + 62, "> robo.andar()", f)
    d.text((caixa[0] + 26, caixa[1] + 108), "  ! andar quanto? faltou a distância", font=F_COD(26), fill=VERMELHO)
    linha_codigo(d, caixa[0] + 26, caixa[1] + 160, "> robo.andar(4)", f)
    d.rectangle([caixa[0] + 290, caixa[1] + 164, caixa[0] + 306, caixa[1] + 194], fill=CIANO)
    d.text((caixa[0] + 26, caixa[1] + 220), "// 4 = quantos blocos a roda deve girar", font=F_COD(24), fill=CINZA)

    titulo(img, "ATO 1 · COMANDOS E PARÂMETROS", "O robô que não sabe quanto andar", "Concept art · Quebra-Código")
    dialogo(img, (150, 900, 1770, 1040), "BYTE",
            "Eu SEI que são 4 blocos! Mas a roda não sabe... ela não lê pensamentos. Ainda bem, aliás.",
            retrato=quadro_byte(17, 0).crop((4, 0, 30, 26)))
    anotacao(img, 1, (330 * S - 10, 254 * S - oy), "Cabo partido: processador → roda", (1240, 560))
    anotacao(img, 2, (12 * T * S + 48, 7 * T * S - oy + 48), "Grade de blocos: o parâmetro vira distância visível", (1240, 650), cor=CIANO)
    anotacao(img, 3, (256 * S, 222 * S - oy), "A tela do ombro ilumina quem digita", (90, 560), cor=ROXO_C)
    return img


# ---------------------------------------------------------------- ATO 2
def bloqueados_mapa(objetos):
    livre = [[True] * MW for _ in range(MH)]
    for i, gid in enumerate(PAREDES):
        if gid:
            livre[i // MW][i % MW] = False
    for nome, x, base in objetos:
        if not COLIDE.get(nome, True):
            continue
        im = OBJ[nome]
        x0, x1 = x, x + im.width - 1
        y0, y1 = base - im.height * 0.75, base - 1
        for r in range(int(y0 // T), int(y1 // T) + 1):
            for c in range(int(x0 // T), int(x1 // T) + 1):
                if 0 <= r < MH and 0 <= c < MW:
                    livre[r][c] = False
    return livre


# Proposta para o mapa do ato 2: duas barreiras de caixas e bancadas no meio da oficina (hoje o centro é aberto),
# para a rota precisar desviar. A estação de recarga sai: no ato 2 o Byte já deixou a sala do ato 1.
OBSTACULOS_ATO2 = [
    ("caixaGrande", 128, 768), ("caixaGrande", 192, 768), ("caixaGrande", 256, 768), ("caixaGrande", 320, 768),
    ("caixaAzul", 384, 768),
    ("caixaGrande", 384, 608), ("caixaGrande", 448, 608), ("bancadaPecas", 512, 608), ("caixaLaranja", 608, 608),
    ("caixaAzul", 640, 608), ("gaveteiroVermelho", 672, 608), ("caixaGrande", 704, 608), ("mesaCentro", 768, 608),
    ("caixaGrande", 832, 608), ("caixaGrande", 896, 608), ("caixaGrande", 960, 608),
]


def a_estrela(livre, inicio, fim):
    """Caminho em blocos (4 direções). Curvas custam um pouco mais: rota limpa, com poucas viradas."""
    aberto = [(0, 0, inicio, None)]
    veio, custo = {}, {(inicio, None): 0}
    while aberto:
        _, g, atual, dirc = heapq.heappop(aberto)
        if (atual, dirc) in veio and veio[(atual, dirc)][2]:
            continue
        if atual == fim:
            caminho, chave = [atual], (atual, dirc)
            while veio.get(chave, (None,))[0] is not None:
                ant = veio[chave]
                caminho.append(ant[0])
                chave = (ant[0], ant[1])
            return caminho[::-1]
        for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            c, r = atual[0] + dc, atual[1] + dr
            if not (0 <= r < MH and 0 <= c < MW and livre[r][c]):
                continue
            ng = g + 1 + (0.6 if dirc and dirc != (dc, dr) else 0)
            chave = ((c, r), (dc, dr))
            if ng < custo.get(chave, 1e9):
                custo[chave] = ng
                veio[chave] = (atual, dirc, False)
                h = abs(c - fim[0]) + abs(r - fim[1])
                heapq.heappush(aberto, (ng + h, ng, (c, r), (dc, dr)))
    return []


def codigo_da_rota(caminho, frente=(0, -1)):
    """Converte a rota em comandos que o pen drive 'gera': um andar(1) por bloco e virar() em cada curva.
    Devolve pares (linha, passo da rota em que ela executa), para sincronizar terminal e mapa."""
    linhas, d = [], frente
    nomes = {(1, 0): "leste", (-1, 0): "oeste", (0, 1): "sul", (0, -1): "norte"}
    for i, (a, b) in enumerate(zip(caminho, caminho[1:])):
        nd = (b[0] - a[0], b[1] - a[1])
        if nd != d:
            giro = d[0] * nd[1] - d[1] * nd[0]
            linhas.append((f"robo.virar({'direita' if giro > 0 else 'esquerda' if giro < 0 else 'tras'})", i))
            d = nd
        linhas.append((f"robo.andar(1)  // bloco {b[0]},{b[1]} {nomes[nd]}", i + 1))
        if len(linhas) % 7 == 3:
            linhas.append(("sensor.verificar(frente)", i + 1))
    return linhas


def ato2():
    """Momento da execução: o Byte já está no meio da rota, o terminal fica na lateral e acende a linha atual."""
    cena = oficina_inteira()
    cena.sprites = [s for s in cena.sprites if s[1] is not OBJ["estacaoRecarga"]]
    objetos = [(GID_OBJ[o["gid"]], round(o["x"]), round(o["y"])) for o in CAMADA["objetos"]["objects"] if GID_OBJ[o["gid"]] != "estacaoRecarga"]
    for o in OBSTACULOS_ATO2:
        cena.objeto(*o)
    objetos += OBSTACULOS_ATO2
    luzes_do_mapa(cena, objetos)
    grade(cena.img, alfa=22)

    livre = bloqueados_mapa(objetos)
    inicio, fim = (5, 26), (20, 11)
    caminho = a_estrela(livre, inicio, fim)
    linhas = codigo_da_rota(caminho)
    centro = lambda p: (p[0] * T + 16, p[1] * T + 16)

    # Passo atual da execução (pouco depois da metade) e a linha do terminal correspondente.
    passo = int(len(caminho) * 0.56)
    linha_atual = max(i for i, (_, k) in enumerate(linhas) if k <= passo)
    bx, by = centro(caminho[passo])
    dx = caminho[passo][0] - caminho[passo - 1][0]
    dy = caminho[passo][1] - caminho[passo - 1][1]
    if dx:
        cena.byte(bx, by, 5, 2, espelhar=dx < 0)  # rodando de lado
        lx, ly = centro(caminho[passo - 2])
        cena.prota(lx, ly + 10, 5, 2, espelhar=dx < 0)  # Lito andando atrás
    else:
        cena.byte(bx, by, 5, 1 if dy < 0 else 0)
        lx, ly = centro(caminho[passo - 2])
        cena.prota(lx, ly + 10, 5, 1 if dy < 0 else 0)

    # Vida na oficina: cientistas de jaleco nas estações e robôs de serviço circulando.
    figurantes = [
        (cientista(9, 1, "grisalho", "clara"), 304, 226),       # de costas, digitando na mesa de terminal
        (cientista(8, 1, "preto", "escura"), 168, 482),         # na bancada de ferramentas
        (cientista(5, 2, "ruivo", "clara", True), 1000, 486),   # andando perto do gerador
        (cientista(1, 0, "loiro", "media"), 1150, 546),         # parado na bancada de peças
        (cientista(9, 1, "preto", "media"), 626, 830),          # no pedestal de baixo
    ]
    for im, px_, py_ in figurantes:
        cena.extra(im, px_ - 16, py_ - 44, py_ + 6)
    robos = [
        (robo_oficina(5, 2, "laranja"), 900, 420, (-1, 0)),
        (robo_oficina(4, 0, "verde"), 690, 880, (0, 1)),
        (robo_oficina(6, 2, "laranja", True), 820, 236, (1, 0)),
        (robo_oficina(9, 0, "verde"), 1100, 690, (0, 0)),
    ]
    for im, rx, ry, _ in robos:
        cena.extra(im, rx - 16, ry - 16, ry + 11)
        cena.luzes.append((rx, ry, 40, CIANO_M, 0.25))

    for (cc, rr) in caminho[:passo + 1:3]:
        cena.luzes.append((cc * T + 16, rr * T + 16, 46, CIANO, 0.35))
    cena.luzes.append((fim[0] * T + 16, fim[1] * T, 140, CIANO, 0.7))
    cena.luzes.append((bx, by, 80, CIANO, 0.55))

    mapa = renderizar(cena, 1, ambiente=0.42, seed=11)
    mapa_limpo = mapa.copy()  # para o close-up, sem as marcações da rota

    # Rota: blocos já percorridos acesos (roxo → ciano), bloco atual em destaque, o resto só tracejado.
    def blocos(d):
        for i, (cc, rr) in enumerate(caminho):
            x0, y0 = cc * T + 3, rr * T + 3
            if i < passo:
                t = i / max(1, passo)
                cor = tuple(int(ROXO[k] * (1 - t) + CIANO[k] * t) for k in range(3))
                d.rectangle([x0, y0, x0 + T - 7, y0 + T - 7], fill=(*cor, 70), outline=(*cor, 220), width=2)
            elif i > passo:
                for k in range(0, T - 7, 6):
                    d.line([(x0 + k, y0), (x0 + min(k + 3, T - 7), y0)], fill=(*CIANO, 110))
                    d.line([(x0 + k, y0 + T - 7), (x0 + min(k + 3, T - 7), y0 + T - 7)], fill=(*CIANO, 110))

    translucido(mapa, blocos)
    feitos = [centro(p) for p in caminho[:passo + 1]]
    brilho_ui(mapa, lambda d: d.line(feitos, fill=(*CIANO, 255), width=4, joint="curve"), raio=8)
    brilho_ui(mapa, lambda d: d.line(feitos, fill=(255, 255, 255, 255), width=1, joint="curve"), raio=3)
    cx, cy = centro(caminho[passo])
    brilho_ui(mapa, lambda d: d.rectangle([cx - 15, cy - 15, cx + 14, cy + 14], outline=(255, 255, 255, 255), width=2), raio=8)

    # Rastro de partículas de luz atrás do Byte.
    rnd = random.Random(4)
    for i in range(max(0, passo - 6), passo):
        x, y = centro(caminho[i])
        for _ in range(4):
            px_, py_ = x + rnd.uniform(-10, 10), y + rnd.uniform(-10, 10)
            a = int(255 * (i - passo + 7) / 7)
            brilho_ui(mapa, lambda d, px_=px_, py_=py_, a=a: d.rectangle([px_, py_, px_ + 1, py_ + 1], fill=(*CIANO, a)), raio=3)

    # Trilhas curtas dos robôs de serviço (para onde estão indo).
    for _, rx, ry, (vx, vy) in robos:
        if vx or vy:
            translucido(mapa, lambda d, rx=rx, ry=ry, vx=vx, vy=vy: [d.rectangle([rx - vx * k * 8 - 1, ry - vy * k * 8 + 8, rx - vx * k * 8, ry - vy * k * 8 + 9], fill=(*CIANO_M, 180 - k * 40)) for k in range(1, 4)])

    fx, fy = centro(fim)
    for r_, a in ((26, 255), (40, 140), (56, 70)):
        brilho_ui(mapa, lambda dd, r_=r_, a=a: dd.ellipse([fx - r_, fy - r_ * 0.6, fx + r_, fy + r_ * 0.6], outline=(*CIANO, a), width=3), raio=6)
    poeira(mapa, 160, 5)

    # Prancha: mapa visível o tempo todo; o terminal fica encaixado na lateral direita.
    k = 0.94
    MX, MY = 36, 134
    mapa_r = mapa.resize((int(1280 * k), int(960 * k)), Image.LANCZOS)
    img = prancha(mapa_r, MX, MY)
    m2t = lambda x, y: (MX + x * k, MY + y * k)

    titulo(img, "ATO 2 · ABSTRAÇÃO E SEQUÊNCIA", "O robô que não conhece o caminho", "Concept art · Quebra-Código")
    translucido(img, lambda dd: dd.rounded_rectangle([MX + 16, MY + 16, MX + 300, MY + 56], 18, fill=(*FUNDO_UI, 220), outline=(*CIANO, 255), width=2))
    d = ImageDraw.Draw(img)
    d.text((MX + 34, MY + 23), "ZOOM 0,5×  câmera afastada", font=F_UI(20), fill=CIANO)

    caixa = (1290, MY, 1884, 1046)
    painel(img, caixa, titulo="TERMINAL · EXECUTANDO")
    d = ImageDraw.Draw(img)
    x0 = caixa[0] + 24
    y = caixa[1] + 54
    brilho_ui(img, lambda dd: linha_codigo(dd, x0, y, "robo.irPara(maquinaDeReparos)", F_CODB(29)), raio=6)
    d = ImageDraw.Draw(img)
    y += 44
    d.text((x0, y), f"// pen drive: {len(linhas)} linhas geradas", font=F_COD(20), fill=CINZA)
    y += 36
    # Barra de progresso da execução.
    prog = (linha_atual + 1) / len(linhas)
    largura_barra = caixa[2] - 24 - x0
    d.rounded_rectangle([x0, y, x0 + largura_barra, y + 12], 6, fill=(20, 34, 64))
    brilho_ui(img, lambda dd: dd.rounded_rectangle([x0, y, x0 + int(largura_barra * prog), y + 12], 6, fill=(*CIANO, 255)), raio=6)
    d = ImageDraw.Draw(img)
    d.text((x0, y + 18), f"linha {linha_atual + 1} de {len(linhas)}", font=F_UI(19), fill=CIANO)
    y += 54

    # Janela do código em torno da linha atual: executadas apagadas, atual acesa, próximas normais.
    primeira = max(0, linha_atual - 9)
    for i in range(primeira, len(linhas)):
        if y > caixa[3] - 110:
            break
        texto = linhas[i][0]
        camada = Image.new("RGBA", img.size, (0, 0, 0, 0))
        dc = ImageDraw.Draw(camada)
        if i == linha_atual:
            brilho_ui(img, lambda dd, y=y: dd.rounded_rectangle([x0 - 10, y - 5, caixa[2] - 14, y + 27], 6, fill=(*CIANO, 255)), raio=10, forca=0.7)
            dd = ImageDraw.Draw(img)
            dd.text((x0, y), f"{i + 1:>3}", font=F_CODB(19), fill=FUNDO_UI)
            dd.text((x0 + 48, y), "> " + texto.split("  //")[0], font=F_CODB(19), fill=FUNDO_UI)
            dd.text((caixa[2] - 26, y + 1), "executando", font=F_UI(17), fill=FUNDO_UI, anchor="ra")
        else:
            dc.text((x0, y), f"{i + 1:>3}", font=F_COD(19), fill=(*CINZA, 255))
            if i < linha_atual:
                dc.text((x0 + 48, y), "· " + texto, font=F_COD(19), fill=(70, 96, 130, 255))
            else:
                linha_codigo(dc, x0 + 48, y, "  " + texto, F_COD(19))
            a = np.asarray(camada).astype(np.float32)
            if i > linha_atual:
                a[..., 3] *= max(0.25, 1 - (i - linha_atual) / 22)
            img.alpha_composite(Image.fromarray(a.astype(np.uint8)))
        y += 26
    translucido(img, lambda dd: dd.rounded_rectangle([x0 - 6, caixa[3] - 92, caixa[2] - 18, caixa[3] - 18], 12, fill=(*CIANO, 30), outline=(*CIANO, 200), width=2))
    d = ImageDraw.Draw(img)
    d.text((x0 + 10, caixa[3] - 84), "1 linha escrita por você", font=F_UI(22), fill=BRANCO)
    d.text((x0 + 10, caixa[3] - 54), f"{len(linhas)} linhas executadas pelo Byte", font=F_UI(22), fill=CIANO)

    # Linha de luz ligando a linha acesa do terminal ao bloco atual no mapa.
    alvo = m2t(cx, cy)
    y_atual = caixa[1] + 54 + 44 + 36 + 54 + (linha_atual - primeira) * 26 + 11
    brilho_ui(img, lambda dd: dd.line([(caixa[0] - 4, y_atual), (alvo[0] + 18, alvo[1])], fill=(*CIANO, 200), width=2), raio=6, forca=0.6)

    # Balões curtos dos figurantes.
    def balao(ponta, texto, cor, acima=70, dx=-30):
        f = F_UI(22)
        largura = ImageDraw.Draw(img).textlength(texto, font=f) + 36
        x, yb = ponta
        cb = [x + dx, yb - acima, x + dx + largura, yb - acima + 44]
        translucido(img, lambda dd: (dd.rounded_rectangle(cb, 20, fill=(*FUNDO_UI, 245), outline=(*cor, 255), width=3),
                                     dd.polygon([(x - 6, cb[3]), (x + 12, cb[3]), (x, yb - 6)], fill=(*cor, 255))))
        ImageDraw.Draw(img).text((cb[0] + 18, cb[1] + 8), texto, font=f, fill=BRANCO)

    balao(m2t(304, 182), "O Byte andando de novo?!", BRANCO)
    balao(m2t(900, 400), "BIP? BIP-BIP!", LARANJA, dx=-90)
    balao(m2t(bx, by - 16), "Nem precisei contar um bloco!", CIANO, acima=74, dx=-200)

    # Close-up 3× do Byte e do Lito no ponto atual (no zoom afastado eles somem).
    mx_ = (bx + lx) // 2
    recorte = mapa_limpo.crop((mx_ - 48, by - 44, mx_ + 48, by + 28)).resize((96 * 3, 72 * 3), Image.NEAREST)
    ix, iy = 920, 800
    brilho_ui(img, lambda dd: dd.rectangle([ix - 3, iy - 3, ix + recorte.width + 2, iy + recorte.height + 2], outline=(*ROXO_C, 255), width=3), raio=12)
    img.alpha_composite(recorte, (ix, iy))
    translucido(img, lambda dd: dd.rounded_rectangle([ix, iy - 40, ix + 270, iy - 6], 10, fill=(*FUNDO_UI, 235)))
    ImageDraw.Draw(img).text((ix + 10, iy - 37), "close-up: Byte e Lito na rota", font=F_UI(20), fill=ROXO_C)

    anotacao(img, 1, m2t(fx, fy - 30), "Destino: a máquina de reparos", (m2t(fx, fy)[0] + 130, m2t(fx, fy)[1] - 120), cor=CIANO)
    anotacao(img, 2, m2t(*centro(caminho[passo - 8])), "Blocos acendem conforme as linhas executam", (90, 560), cor=ROXO_C)
    anotacao(img, 3, m2t(560, 584), "Proposta: barreiras no centro da oficina", (m2t(560, 584)[0] + 250, m2t(560, 584)[1] + 60), cor=AMARELO)
    anotacao(img, 4, m2t(1000, 470), "Figurantes: cientistas e robôs de serviço", (820, 290), cor=BRANCO)
    return img


# ---------------------------------------------------------------- ATO 3
def ato3():
    S = 2
    cena = sala(20, 12)
    objetos = [
        ("luminariaParede", 128, 96), ("luminariaParede", 448, 96),
        ("pilarLuz", 288, 128), ("pilarLuz", 352, 128),
        ("bancadaFerramentas", 64, 224), ("gaveteiroVermelho", 224, 224),
        ("plataformaMontagem", 224, 320),
        ("maquinaGerador", 416, 288),
        ("bancadaPecas", 80, 320), ("painelLuz", 544, 160),
        ("caixaAzul", 544, 320), ("extintor", 64, 288),
    ]
    for o in objetos:
        cena.objeto(*o)
    luzes_do_mapa(cena, objetos)
    grade(cena.img)

    # Byte no centro da plataforma (desenhado por cima dela), confuso; a garra do braço segura a chave errada.
    # Os props da história vão em 2× para ler bem na prancha.
    dobro = lambda im: im.resize((im.width * 2, im.height * 2), Image.NEAREST)
    cena.byte(320, 226, 13, 0, prof=500)
    cena.extra(dobro(CHAVE_PORTA), 326, 206, 501)
    cena.extra(dobro(CHAVE_FENDA), 70, 168, 230)
    cena.extra(dobro(CHAVE_INGLESA), 86, 186, 230)
    cena.extra(dobro(CHAVE_GERAL), 516, 66, 120)
    for i, con in enumerate(CONECTORES):
        cena.extra(dobro(con), 130 + i * 13, 270, 330)
    cena.prota(196, 300, 9, 2)
    cena.luzes.append((337, 212, 40, AMARELO, 0.6))
    cena.luzes.append((528, 80, 60, VERMELHO, 0.6))
    cena.luzes.append((220, 270, 60, CIANO, 0.4))
    cena.luzes.append((320, 226, 60, CIANO, 0.45))
    cena.faiscas.append((306, 242, 1.2))
    cena.faiscas.append((432, 236, 0.7))

    rec = (0, 12, 640, 372)
    cena_img = renderizar(cena, S, ambiente=0.5, recorte=rec, seed=21)
    poeira(cena_img, 50, 9)
    MX, MY = 36, 134
    img = prancha(cena_img, MX, MY)
    p = lambda x, y: (MX + x * S, MY + (y - rec[1]) * S)

    brilho_ui(img, lambda dd: dd.text(p(321, 226 - 34), "?", font=F_TIT(60), fill=(*AMARELO, 255), anchor="mm"), raio=10)
    kx, ky = p(346, 209)
    brilho_ui(img, lambda dd: (dd.line([(kx - 20, ky), (kx + 20, ky)], fill=(255, 255, 255, 255), width=3), dd.line([(kx, ky - 20), (kx, ky + 20)], fill=(255, 255, 255, 255), width=3)), raio=8)

    caixa = (1340, MY, 1884, 620)
    painel(img, caixa, titulo="SEQUÊNCIA DE REPARO")
    d = ImageDraw.Draw(img)
    passos = [
        ("braco.pegar(chave)", "qual chave?", VERMELHO),
        ("desligar(chaveGeral)", "", None),
        ("remover(pecaQuebrada)", "", None),
        ("encaixar(conectorAzul)", "", None),
        ("ligar(chaveGeral)", "", None),
    ]
    y = caixa[1] + 64
    for i, (cod, nota, cor) in enumerate(passos):
        if cor:
            translucido(img, lambda dd, y=y, cor=cor: dd.rounded_rectangle([caixa[0] + 14, y - 8, caixa[2] - 14, y + 64], 8, fill=(*cor, 45), outline=(*cor, 230), width=2))
            d = ImageDraw.Draw(img)
            d.text((caixa[0] + 78, y + 34), "x " + nota, font=F_COD(20), fill=cor)
        for k in range(3):
            d.line([(caixa[0] + 26, y + 8 + k * 7), (caixa[0] + 34, y + 8 + k * 7)], fill=(*CINZA, 200), width=2)
        d.text((caixa[0] + 46, y), f"{i + 1}", font=F_CODB(24), fill=CINZA)
        linha_codigo(d, caixa[0] + 78, y, cod, F_COD(26))
        y += 84 if cor else 62
    bx0, by0 = caixa[0] + 24, caixa[3] - 76
    brilho_ui(img, lambda dd: dd.rounded_rectangle([bx0, by0, bx0 + 210, by0 + 52], 12, fill=(*CIANO, 255)), raio=12)
    d = ImageDraw.Draw(img)
    d.text((bx0 + 105, by0 + 26), "EXECUTAR  >", font=F_TIT(22), fill=FUNDO_UI, anchor="mm")
    d.text((bx0 + 230, by0 + 4), "arraste para", font=F_UI(18), fill=AMARELO)
    d.text((bx0 + 230, by0 + 26), "mudar a ordem", font=F_UI(18), fill=AMARELO)

    titulo(img, "ATO 3 · PRECISÃO E AMBIGUIDADE", "O robô que não adivinha qual chave", "Concept art · Quebra-Código")
    dialogo(img, (36, 900, 1884, 1046), "BYTE",
            "Essa é a chave da PORTA! Eu falei chave GERAL... a de energia! Antes que eu vire pisca-pisca!",
            retrato=quadro_byte(13, 0).crop((4, 0, 30, 26)))
    # Rótulos na coluna da direita, abaixo do terminal, com linha até cada chave.
    anotacao(img, 1, p(82, 171), "Chave de fenda", (1370, 662))
    anotacao(img, 2, p(98, 190), "Chave inglesa", (1370, 710))
    anotacao(img, 3, p(337, 212), "Chave da porta: o que o braço entendeu", (1370, 758), cor=VERMELHO)
    anotacao(img, 4, p(528, 76), "Chave geral: o que o Byte quis dizer", (1370, 806), cor=CIANO)
    anotacao(img, 5, p(150, 275), "Conectores parecidos: diga qual", (1370, 854), cor=ROXO_C)
    return img


if __name__ == "__main__":
    for nome, gerar in (("ato1", ato1), ("ato2", ato2), ("ato3", ato3)):
        img = gerar().convert("RGB")
        img.save(AQUI / f"{nome}.png", optimize=True)
        print(nome, img.size)
