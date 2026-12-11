import {
  Cog6ToothIcon, FolderIcon, MagnifyingGlassIcon, PhotoIcon, Squares2X2Icon,
} from "@heroicons/react/24/outline";
import { IconButton } from "../IconButton";

export type Activity = "explorer" | "search" | "media" | "templates";

// 사이드바에 보일 활동을 고르는 세로 막대. 고른 뒤의 처리는 받은 콜백이 한다.
export function ActivityBar({ activity, sidebarOpen, onSelect, onSettings }: {
  activity: Activity;
  sidebarOpen: boolean;
  onSelect: (activity: Activity) => void;
  onSettings: () => void;
}) {
  return (
    <nav className="activitybar" aria-label="활동 바">
      {(
        [
          ["explorer", FolderIcon, "책 탐색기"],
          ["search", MagnifyingGlassIcon, "전체 검색"],
          ["media", PhotoIcon, "미디어"],
          ["templates", Squares2X2Icon, "템플릿"],
        ] as const
      ).map(([id, Icon, label]) => (
        <IconButton
          key={id}
          className={activity === id && sidebarOpen ? "active" : ""}
          label={label}
          side="right"
          aria-pressed={activity === id && sidebarOpen}
          onClick={() => onSelect(id)}
        >
          <Icon className="size-6" aria-hidden="true" />
        </IconButton>
      ))}
      <IconButton
        className="settings-button"
        label="책 설정"
        side="right"
        onClick={onSettings}
      >
        <Cog6ToothIcon className="size-6" aria-hidden="true" />
      </IconButton>
    </nav>
  );
}
