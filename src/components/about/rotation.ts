import type { StudioView } from "./view";

export function enableRotation(canvas: HTMLCanvasElement, view: StudioView, draw: () => void, signal: AbortSignal) {
  let drag: { id: number; startX: number; startY: number; yaw: number; horizontal: boolean } | undefined;
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "slider");
  canvas.setAttribute("aria-label", "زاویه چرخش لپ‌تاپ");
  canvas.setAttribute("aria-valuemin", "0");
  canvas.setAttribute("aria-valuemax", "359");

  function rotate(angle: number) {
    view.yaw = (angle % 360 + 360) % 360;
    const degrees = Math.round(view.yaw) % 360;
    canvas.setAttribute("aria-valuenow", String(degrees));
    canvas.setAttribute("aria-valuetext", `${degrees.toLocaleString("fa-IR")} درجه`);
    draw();
  }
  rotate(view.yaw);

  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) {
      drag = undefined;
      return;
    }
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, yaw: view.yaw, horizontal: false };
    canvas.setPointerCapture(event.pointerId);
  }, { signal });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== drag?.id) return;
    const distance = event.clientX - drag.startX;
    if (!drag.horizontal) {
      const vertical = Math.abs(event.clientY - drag.startY);
      if (Math.max(Math.abs(distance), vertical) < 6) return;
      if (vertical >= Math.abs(distance)) {
        drag = undefined;
        return;
      }
      drag.horizontal = true;
    }
    rotate(drag.yaw + distance * 360 / canvas.clientWidth);
  }, { signal });
  canvas.addEventListener("lostpointercapture", event => {
    if (event.pointerId === drag?.id) drag = undefined;
  }, { signal });
  canvas.addEventListener("keydown", event => {
    switch (event.key) {
      case "ArrowRight": case "ArrowUp": rotate(view.yaw + 15); break;
      case "ArrowLeft": case "ArrowDown": rotate(view.yaw - 15); break;
      case "Home": rotate(0); break;
      case "End": rotate(359); break;
      default: return;
    }
    event.preventDefault();
  }, { signal });
}
