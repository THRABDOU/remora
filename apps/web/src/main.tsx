import { createRoot } from "react-dom/client";
import "./tokens.css";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("Missing application root");

createRoot(root).render(<App />);

if (
	import.meta.env.PROD &&
	import.meta.env.MODE !== "desktop" &&
	"serviceWorker" in navigator &&
	(location.protocol === "https:" ||
		location.hostname === "127.0.0.1" ||
		location.hostname === "localhost")
) {
	void navigator.serviceWorker
		.register(new URL("./sw.js", document.baseURI))
		.catch((error) => console.warn("Offline shell unavailable", error));
}
