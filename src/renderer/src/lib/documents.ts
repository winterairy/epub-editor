export type DocKind = "html" | "css" | "text" | "image";
export type Doc = { id: string; name: string; text: string; kind: DocKind; saved: string };

export function uniqueName(name: string, docs: Doc[], duplicate = false): string {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : "";
  const base = duplicate ? `${stem} 복사본` : stem;
  let candidate = `${base}${extension}`;
  for (let number = 2; docs.some((doc) => doc.name === candidate); number++)
    candidate = `${base}${duplicate ? " " : ""}${number}${extension}`;
  return candidate;
}
