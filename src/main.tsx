import { createRoot } from "react-dom/client";
import "@fontsource-variable/fredoka/index.css";
import "@fontsource-variable/nunito/index.css";
import "./ui/style.css";
import { App } from "./ui/App";

createRoot(document.getElementById("root")!).render(<App />);
