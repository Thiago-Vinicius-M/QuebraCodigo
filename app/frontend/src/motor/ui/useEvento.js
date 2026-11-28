import { useEffect, useRef } from "react";
import { eventos } from "../eventos.js";

// Assina um evento do canal do motor enquanto o componente existe (sempre com o tratador mais recente).
export function useEvento(nome, tratar) {
  const ref = useRef(tratar);
  ref.current = tratar;
  useEffect(() => {
    const f = (dados) => ref.current(dados);
    eventos.on(nome, f);
    return () => eventos.off(nome, f);
  }, [nome]);
}
