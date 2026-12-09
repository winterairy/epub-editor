import { useRef } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { IconButton } from "../IconButton";
import { Resizer } from "../workbench/Resizer";

export type Panel = "changes" | "validation" | "history";

const labels: Record<Panel, string> = {
  changes: "변경 내용",
  validation: "검증 결과",
  history: "내보내기 기록",
};

// 하단 패널: 높이 조절, 탭, 접기. 탭별 내용은 children으로 받는다.
export function BottomPanel({ panel, open, height, minHeight, maxHeight, changedCount,
  onOpen, onShow, onCollapse, onToggle, onResize, children }: {
  panel: Panel;
  open: boolean;
  height: number;
  minHeight: number;
  maxHeight: number;
  changedCount: number;
  // 그 탭으로 연다.
  onOpen: (panel: Panel) => void;
  // 키보드로 누름: 열린 그 탭이면 접고, 아니면 그 탭으로 연다.
  onShow: (panel: Panel) => void;
  onCollapse: () => void;
  onToggle: () => void;
  onResize: (height: number) => void;
  children: React.ReactNode;
}) {
  // 누르기 시작할 때 그 탭이 열려 있었는지. 클릭 처리 전에 Tabs가 값을 바꾸므로 먼저 적어 둔다.
  const clickWasOpen = useRef(false);
  return (
    <Tabs asChild value={panel} onValueChange={(value) => onOpen(value as Panel)}>
      <section className="bottom-panel" aria-label="하단 패널">
        {open && (
          <Resizer
            className="panel-resizer"
            label="하단 패널 높이"
            orientation="horizontal"
            value={height}
            min={minHeight}
            max={maxHeight}
            onResize={onResize}
          />
        )}
        <div className="panel-tabs">
          <TabsList aria-label="하단 패널 탭" variant="line" className="panel-tab-list">
            {(Object.keys(labels) as Panel[]).map((id) => (
              <TabsTrigger
                key={id}
                value={id}
                aria-expanded={panel === id && open}
                className={panel === id && open ? "selected" : ""}
                onPointerDown={() => { clickWasOpen.current = panel === id && open; }}
                onClick={() => {
                  if (clickWasOpen.current) onCollapse();
                  else onOpen(id);
                  clickWasOpen.current = false;
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onShow(id);
                  }
                }}
              >
                {labels[id]}
                {id === "changes" && <span className="count">{changedCount}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
          <IconButton
            className="panel-toggle"
            label={open ? "하단 패널 접기" : "하단 패널 펼치기"}
            onClick={onToggle}
          >
            {open ? <ChevronDownIcon aria-hidden="true" /> : <ChevronUpIcon aria-hidden="true" />}
          </IconButton>
        </div>
        {open && (
          <TabsContent value={panel} className="panel-content" style={{ height }}>
            {children}
          </TabsContent>
        )}
      </section>
    </Tabs>
  );
}
