import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../lib/fontes.css";
import HomePage from "./HomePage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <HomePage />
  </StrictMode>
);
