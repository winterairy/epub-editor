import { z } from "zod";

const docSchema = z.object({
  id: z.string().min(1).max(200), name: z.string().min(1).max(512),
  text: z.string(), kind: z.enum(["html", "css", "text", "image"]), saved: z.string(),
});
const trashSchema = docSchema.extend({
  originBookId: z.string().min(1), originTitle: z.string(), originalOrder: z.array(z.string()),
});
export const workspaceSchema = z.object({
  version: z.literal(1), bookId: z.string().min(1),
  book: z.object({ title: z.string(), author: z.string(), language: z.string() }),
  docs: z.array(docSchema), trash: z.array(trashSchema), order: z.array(z.string()), structureDirty: z.boolean(),
}).refine((state) => {
  const ids = [...state.docs, ...state.trash].map((doc) => doc.id);
  return new Set(ids).size === ids.length && new Set(state.order).size === state.order.length
    && state.docs.every((doc) => state.order.includes(doc.id))
    && state.trash.every((doc) => doc.originBookId !== state.bookId || state.order.includes(doc.id))
    && [...state.docs, ...state.trash].every((doc) => doc.kind !== "image" || /^data:image\/(png|jpeg|gif|webp|avif|bmp);base64,/.test(doc.text));
}, "Invalid workspace data");

export type Workspace = z.infer<typeof workspaceSchema>;
export type TrashDoc = z.infer<typeof trashSchema>;
