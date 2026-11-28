import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../lib/fontes.css";
import LoginPage from "./LoginPage.jsx";
import "./LoginPage.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LoginPage />
  </StrictMode>
);
