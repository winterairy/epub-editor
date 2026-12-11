// 이번 세션의 내보내기 데모 기록.
export function HistoryPanel({ history }: { history: string[] }) {
  return (
    <>
      <p className="muted">이번 세션의 내보내기 흐름 데모 기록</p>
      {history.length ? (
        history.map((entry, index) => (
          <div className="history-row" key={index}>
            ✓ {entry}
          </div>
        ))
      ) : (
        <p>아직 내보내기 기록이 없습니다.</p>
      )}
    </>
  );
}
