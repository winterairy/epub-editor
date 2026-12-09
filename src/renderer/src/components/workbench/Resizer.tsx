// 사이드바·하단 패널의 크기 조절 막대. 끌기와 방향키로 크기를 바꾸고, 바뀐 크기는 받은 콜백에 넘긴다.
// vertical: 세로 막대(너비 조절). 오른쪽으로 끌거나 →를 누르면 커진다.
// horizontal: 가로 막대(높이 조절). 위로 끌거나 ↑를 누르면 커진다.
const STEP = 20;

export function Resizer({ className, label, orientation, value, min, max, onResize }: {
  className: string;
  label: string;
  orientation: "vertical" | "horizontal";
  value: number;
  min: number;
  max: number;
  onResize: (size: number) => void;
}) {
  const vertical = orientation === "vertical";
  const clamp = (size: number) => Math.min(max, Math.max(min, size));
  function startDrag(event: React.PointerEvent) {
    const element = event.currentTarget as HTMLElement;
    element.setPointerCapture(event.pointerId);
    const start = vertical ? event.clientX : event.clientY;
    const initial = value;
    const move = (next: PointerEvent) =>
      onResize(clamp(initial + (vertical ? next.clientX - start : start - next.clientY)));
    const stop = () => {
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", stop);
      element.removeEventListener("pointercancel", stop);
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", stop);
    element.addEventListener("pointercancel", stop);
  }
  const [grow, shrink] = vertical ? ["ArrowRight", "ArrowLeft"] : ["ArrowUp", "ArrowDown"];
  return (
    <div
      className={className}
      role="separator"
      aria-label={label}
      aria-orientation={orientation}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      onPointerDown={startDrag}
      onKeyDown={(event) => {
        if (event.key === grow || event.key === shrink) {
          event.preventDefault();
          onResize(clamp(value + (event.key === grow ? STEP : -STEP)));
        }
      }}
    />
  );
}
