// Figurantes (cientistas e robôs de serviço) gerados por assets/figurantes/fonte/gerar-figurantes.mjs.
// Mesmo layout de quadros das folhas do Lito (32x48, 16 colunas) e do Byte (32x32, 20 colunas).
const arquivos = import.meta.glob("../assets/figurantes/png/*.png", { eager: true, query: "?url", import: "default" });

export const FOLHAS_FIGURANTES = Object.entries(arquivos).map(([caminho, url]) => {
  const nome = caminho.split("/").pop().replace(/\.png$/, "");
  const robo = nome.startsWith("robo");
  return { chave: `fig-${nome}`, url, l: 32, a: robo ? 32 : 48, colunas: robo ? 20 : 16, robo };
});

// Animações de um figurante: parado/andando (pessoa) ou parado/rodando (robô) por direção.
export function animarFigurante(cena, chave, robo) {
  const colunas = robo ? 20 : 16;
  const linhas = { baixo: 0, cima: 1, lado: 2 };
  for (const [dir, lin] of Object.entries(linhas)) {
    for (const [estado, col, taxa] of robo ? [["parado", 0, 4], ["andando", 4, 12]] : [["parado", 0, 4], ["andando", 4, 9], ["digitando", 8, 8]]) {
      const key = `${chave}-${estado}-${dir}`;
      if (cena.anims.exists(key)) continue;
      cena.anims.create({ key, frames: [0, 1, 2, 3].map((i) => ({ key: chave, frame: lin * colunas + col + i })), frameRate: taxa, repeat: -1 });
    }
  }
}

// Coloca um figurante; com `ate`, ele patrulha de ida e volta entre os dois pontos.
export function criarFigurante(cena, { folha, x, y, dir = "baixo", estado = "parado", ate = null, velocidade = 40 }) {
  const info = FOLHAS_FIGURANTES.find((f) => f.chave === `fig-${folha}`);
  animarFigurante(cena, info.chave, info.robo);
  // x, y = pés (pessoa) ou centro (robô); a profundidade segue a mesma regra dos atores.
  const sprite = cena.add.sprite(x, info.robo ? y : y - 20, info.chave);
  const atualizar = () => sprite.setDepth(info.robo ? sprite.y + 11 : sprite.y + 26);
  sprite.setData("nome", folha);
  sprite.play(`${info.chave}-${estado}-${dir}`);
  atualizar();
  if (ate) {
    const dx = ate.x - x, dy = ate.y - y;
    const d = Math.abs(dx) > Math.abs(dy) ? "lado" : dy > 0 ? "baixo" : "cima";
    const voltar = d === "lado" ? "lado" : d === "baixo" ? "cima" : "baixo";
    sprite.play(`${info.chave}-andando-${d}`).setFlipX(dx < 0);
    cena.tweens.add({
      targets: sprite,
      x: ate.x,
      y: info.robo ? ate.y : ate.y - 20,
      duration: (Math.hypot(dx, dy) / velocidade) * 1000,
      yoyo: true,
      repeat: -1,
      hold: 1200,
      repeatDelay: 1200,
      onUpdate: atualizar,
      onYoyo: () => sprite.play(`${info.chave}-andando-${voltar}`).setFlipX(dx > 0),
      onRepeat: () => sprite.play(`${info.chave}-andando-${d}`).setFlipX(dx < 0),
    });
  }
  return sprite;
}
