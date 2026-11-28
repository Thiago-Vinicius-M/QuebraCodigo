import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../lib/fontes.css";
import ResetPasswordPage from "./ResetPasswordPage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ResetPasswordPage />
  </StrictMode>
);
