import "./ui/styles.css";
import { App } from "./core/App";

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement | null;
const uiRoot = document.getElementById("ui-root") as HTMLElement | null;

if (canvas && uiRoot) {
  new App(canvas, uiRoot);
}
