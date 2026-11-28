import { createRoot } from "react-dom/client";
import InterfaceLicao from "./InterfaceLicao.jsx";

// Monta a interface React da lição por cima do canvas do Phaser. Os dois conversam só pelo canal de eventos.
export function montarInterface(elemento, jogo) {
  createRoot(elemento).render(<InterfaceLicao jogo={jogo} />);
}
