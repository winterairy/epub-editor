import { Button } from "../ui/button";

// 책 검증 데모. EPUBCheck는 실행하지 않는다.
export function ValidationPanel({ validated, onRun, onOpenSample }: {
  validated: boolean;
  onRun: () => void;
  onOpenSample: () => void;
}) {
  return (
    <>
      <div className="review-header">
        <div>
          <b>책 검증</b>
          <p>
            아래 항목은 화면 동작을 확인하기 위한 샘플입니다.
            EPUBCheck는 실행하지 않습니다.
          </p>
        </div>
        <Button variant="ghost" onClick={onRun}>
          검증 실행 (데모)
        </Button>
      </div>
      {validated ? (
        <Button variant="ghost"
          className="validation-row"
          onClick={onOpenSample}
        >
          ⓘ 1장.xhtml · 표지를 설정해 보세요.{" "}
          <span>샘플 안내</span>
        </Button>
      ) : (
        <p className="muted">
          검증을 실행하면 결과와 파일 위치를 표시합니다.
        </p>
      )}
    </>
  );
}
