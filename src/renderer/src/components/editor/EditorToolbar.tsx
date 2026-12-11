import { ArrowDownTrayIcon, CodeBracketIcon, DocumentTextIcon, ViewColumnsIcon } from "@heroicons/react/24/outline";
import type { Doc } from "../../lib/documents";
import { Button } from "../ui/button";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";

const kindLabels = { html: "본문", css: "스타일", text: "파일", image: "이미지" } as const;

// 편집기 위의 줄: 경로, 편집 모드 전환, 미리보기, 내보내기.
export function EditorToolbar({ doc, mode, previewOpen, onMode, onPreview, onExport }: {
  doc: Doc;
  mode: "rich" | "code";
  previewOpen: boolean;
  onMode: (mode: "rich" | "code") => void;
  onPreview: () => void;
  onExport: () => void;
}) {
  return (
    <div className="editor-toolbar">
      <span className="breadcrumb">{kindLabels[doc.kind]} / {doc.name}</span>
      <ToggleGroup type="single" value={mode} onValueChange={(value) => {
        if (value === "rich" || value === "code") onMode(value);
      }} className="mode-switch" aria-label="편집 모드" size="sm">
        {doc.kind === "html" && (
          <>
            <ToggleGroupItem value="rich">
              <DocumentTextIcon aria-hidden="true" /> 일반 편집
            </ToggleGroupItem>
            <ToggleGroupItem value="code">
              <CodeBracketIcon aria-hidden="true" /> 코드 편집
            </ToggleGroupItem>
          </>
        )}
      </ToggleGroup>
      <Button variant="ghost" size="sm"
        aria-pressed={previewOpen}
        onClick={onPreview}
      >
        <ViewColumnsIcon aria-hidden="true" /> 미리보기
      </Button>
      <Button variant="ghost"
        className="primary small"
        onClick={onExport}
      >
        <ArrowDownTrayIcon aria-hidden="true" /> 내보내기
      </Button>
    </div>
  );
}
