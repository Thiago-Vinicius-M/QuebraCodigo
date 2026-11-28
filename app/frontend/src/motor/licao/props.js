// Texturas dos objetos pequenos da história (assets/props/png, gerados por assets/props/fonte/gerar-props.mjs).
const arquivos = import.meta.glob("../assets/props/png/*.png", { eager: true, query: "?url", import: "default" });

export const TEXTURAS_PROPS = {};
export const URLS_PROPS = {};
for (const [caminho, url] of Object.entries(arquivos)) {
  const nome = caminho.split("/").pop().replace(/\.png$/, "");
  TEXTURAS_PROPS[nome] = `prop-${nome}`;
  URLS_PROPS[`prop-${nome}`] = url;
}
