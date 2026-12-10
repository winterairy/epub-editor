// 휴지통 복원 자리(design.md 5.5). 읽기 순서를 휴지통 항목까지 포함한 목록 하나로 기억한다.
// 지운 페이지는 목록에서 빼지 않고 자리표("t:<휴지통 id>")로 남긴다(숨김 표시 방식). 그래서 여러 페이지를
// 지운 뒤 어떤 순서로 복원해도 원래 순서로 돌아온다. 책에 있는 페이지는 "p:<프로젝트 기준 경로>"로 적는다.
// 실제 순서의 원본은 언제나 OPF spine이다. 이 목록은 자리표가 어디에 끼어 있었는지만 알려 준다.

export type OrderToken = `p:${string}` | `t:${string}`;

export const liveToken = (path: string): OrderToken => `p:${path}`;
export const trashToken = (id: string): OrderToken => `t:${id}`;

/**
 * 저장된 목록을 지금 spine과 휴지통에 맞춘다.
 * - 책에 있는 페이지의 순서는 spine을 따른다(다른 프로그램이 OPF 순서를 바꿨어도).
 * - 자리표는 저장된 목록에서 바로 앞에 있던, 지금도 spine에 있는 페이지 뒤에 둔다. 그런 페이지가 없으면 맨 앞.
 * - 영구 삭제된 휴지통 항목과 spine에서 사라진 페이지는 뺀다. 목록에 없던 휴지통 항목(이 방식 전의 항목)은 넣지 않는다.
 */
export function mergeOrder(stored: readonly string[] | undefined, spinePaths: readonly string[], trashIds: ReadonlySet<string>): OrderToken[] {
  const live = new Set(spinePaths);
  const front: OrderToken[] = [];
  const after = new Map<string, OrderToken[]>();
  let anchor: string | null = null;
  const seen = new Set<string>();
  for (const token of stored ?? []) {
    if (token.startsWith("p:")) {
      const path = token.slice(2);
      if (live.has(path)) anchor = path;
    } else if (token.startsWith("t:")) {
      const id = token.slice(2);
      if (!trashIds.has(id) || seen.has(id)) continue;
      seen.add(id);
      const ghost = trashToken(id);
      if (anchor === null) front.push(ghost);
      else after.set(anchor, [...(after.get(anchor) ?? []), ghost]);
    }
  }
  const result: OrderToken[] = [...front];
  for (const path of spinePaths) result.push(liveToken(path), ...(after.get(path) ?? []));
  return result;
}

/** 목록에서 한 토큰을 다른 토큰으로 바꾼다(지울 때 p → t, 복원할 때 t → p). */
export function replaceToken(order: readonly OrderToken[], from: OrderToken, to: OrderToken): OrderToken[] {
  return order.map((token) => token === from ? to : token);
}

/**
 * 휴지통 항목을 넣을 자리. 목록에서 앞쪽으로 가장 가까운 책의 페이지 뒤, 없으면 뒤쪽으로 가장 가까운 페이지 앞.
 * 목록에 자리표가 없으면 null(예전 방식인 afterIdref·index로 넣는다). 책에 페이지가 하나도 없으면 { end: true }.
 */
export function restorePlace(order: readonly OrderToken[], id: string): { afterPath: string } | { beforePath: string } | { end: true } | null {
  const at = order.indexOf(trashToken(id));
  if (at < 0) return null;
  for (let index = at - 1; index >= 0; index--) if (order[index].startsWith("p:")) return { afterPath: order[index].slice(2) };
  for (let index = at + 1; index < order.length; index++) if (order[index].startsWith("p:")) return { beforePath: order[index].slice(2) };
  return { end: true };
}

/** project.json에 쓸 값. 자리표가 하나도 없으면 필드를 두지 않는다(휴지통이 빈 책의 project.json을 깔끔하게). */
export function storedOrder(order: readonly OrderToken[]): string[] | undefined {
  return order.some((token) => token.startsWith("t:")) ? [...order] : undefined;
}
