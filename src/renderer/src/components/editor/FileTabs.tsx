import { CodeBracketIcon, DocumentTextIcon, PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { isDirtyDoc, type Doc } from "../../lib/documents";
import { TabsList, TabsTrigger } from "../ui/tabs";
import { IconButton } from "../IconButton";

// 열린 파일의 탭. 바깥의 Tabs(편집 영역 전체)가 활성 탭을 정한다.
export function FileTabs({ tabs, activeId, onClose }: {
  tabs: Doc[];
  activeId: string;
  onClose: (id: string) => void;
}) {
  return (
    <TabsList className="file-tabs" aria-label="파일 탭" variant="line">
      {tabs.map((doc) => (
        <div
          key={doc.id}
          className={`file-tab ${activeId === doc.id ? "selected" : ""}`}
        >
          <TabsTrigger value={doc.id}>
            {doc.kind === "image" ? <PhotoIcon aria-hidden="true" /> : doc.kind === "css" ? <CodeBracketIcon aria-hidden="true" /> : <DocumentTextIcon aria-hidden="true" />} {doc.name}
            {isDirtyDoc(doc) && " ●"}
          </TabsTrigger>
          <IconButton
            label={`${doc.name} 닫기`}
            onClick={() => onClose(doc.id)}
          >
            <XMarkIcon aria-hidden="true" />
          </IconButton>
        </div>
      ))}
    </TabsList>
  );
}
