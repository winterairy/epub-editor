import type { ExtraAttrs } from "../../lib/xhtml/attrs";
import { ChoiceSelect } from "../ChoiceSelect";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

const NONE = "none";

// id·class·종류(epub:type) 칸. 링크 대화상자와 속성 달기 대화상자가 함께 쓴다.
export function ExtraFields({ prefix, value, onChange, types, idError }: {
  prefix: string;
  value: ExtraAttrs;
  onChange: (value: ExtraAttrs) => void;
  /** 종류 목록. 지금 값이 목록에 없으면(원문에 있던 다른 값) 그 값도 보여 주고 지킨다. */
  types: { value: string; label: string }[];
  idError: string | null;
}) {
  const options = [{ value: NONE, label: "없음" }, ...types];
  if (value.epubType && !types.some((type) => type.value === value.epubType)) options.push({ value: value.epubType, label: value.epubType });
  return (
    <>
      <Label htmlFor={`${prefix}-id`}>id</Label>
      <Input id={`${prefix}-id`} value={value.id} placeholder="예: n1" aria-invalid={idError ? true : undefined}
        aria-describedby={idError ? `${prefix}-id-error` : undefined}
        onChange={(event) => onChange({ ...value, id: event.target.value })} />
      {idError && <p id={`${prefix}-id-error`} className="link-error">{idError}</p>}
      <Label htmlFor={`${prefix}-class`}>class</Label>
      <Input id={`${prefix}-class`} value={value.className} placeholder="여러 개는 띄어 씀" onChange={(event) => onChange({ ...value, className: event.target.value })} />
      <Label htmlFor={`${prefix}-type`}>종류 (epub:type)</Label>
      <ChoiceSelect id={`${prefix}-type`} label="종류 (epub:type)" value={value.epubType || NONE} options={options}
        onValueChange={(next) => onChange({ ...value, epubType: next === NONE ? "" : next })} />
    </>
  );
}
