import { XMarkIcon } from "@heroicons/react/24/outline";
import { IconButton } from "../IconButton";
import type { Activity } from "../workbench/ActivityBar";
import { Resizer } from "../workbench/Resizer";

const titles: Record<Activity, string> = {
  explorer: "책 탐색기",
  search: "전체 검색",
  media: "미디어",
  templates: "템플릿",
};

// 사이드바의 틀: 제목 줄, 접기 버튼, 내용, 너비 조절 막대.
// 활동별 내용은 children으로 받는다(조각 5에서 활동별 패널로 나뉜다).
export function Sidebar({ activity, width, minWidth, maxWidth, onClose, onResize, children }: {
  activity: Activity;
  width: number;
  minWidth: number;
  maxWidth: number;
  onClose: () => void;
  onResize: (width: number) => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <aside className="sidebar" style={{ width }}>
        <div className="sidebar-heading">
          <span>{titles[activity]}</span>
          <IconButton label="사이드바 접기" onClick={onClose}>
            <XMarkIcon aria-hidden="true" />
          </IconButton>
        </div>
        {children}
      </aside>
      <Resizer
        className="sidebar-resizer"
        label="사이드바 너비"
        orientation="vertical"
        value={width}
        min={minWidth}
        max={maxWidth}
        onResize={onResize}
      />
    </>
  );
}
