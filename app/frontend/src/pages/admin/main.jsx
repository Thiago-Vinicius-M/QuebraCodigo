import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../lib/fontes.css";
import "./admin.css";
import AdminPage from "./AdminPage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AdminPage />
  </StrictMode>
);
