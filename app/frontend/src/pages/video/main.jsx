import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../lib/fontes.css";
import "./video.css";
import VideoAulaPage from "./VideoAulaPage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <VideoAulaPage />
  </StrictMode>
);
