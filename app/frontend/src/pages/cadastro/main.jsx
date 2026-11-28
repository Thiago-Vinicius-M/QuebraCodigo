import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../lib/fontes.css";
import CadastroPage from "./CadastroPage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CadastroPage />
  </StrictMode>
);
