import { mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { workspaceSchema, type Workspace } from "../shared/workspace";

export function createWorkspaceStore(directory: string) {
  const target = join(directory, "workspace-v1.json");
  let writes: Promise<void> = Promise.resolve();
  return {
    async load(): Promise<Workspace | undefined> {
      await writes;
      let text: string;
      try { text = await readFile(target, "utf8"); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw error;
      }
      return workspaceSchema.parse(JSON.parse(text));
    },
    save(value: unknown): Promise<void> {
      const snapshot = workspaceSchema.parse(value);
      const write = writes.then(async () => {
        await mkdir(directory, { recursive: true });
        const temporary = join(directory, `workspace-${randomUUID()}.tmp`);
        try {
          const file = await open(temporary, "wx", 0o600);
          try { await file.writeFile(JSON.stringify(snapshot), "utf8"); await file.sync(); }
          finally { await file.close(); }
          await rename(temporary, target);
        } catch (error) {
          await unlink(temporary).catch(() => {});
          throw error;
        }
      });
      writes = write.catch(() => {});
      return write;
    },
  };
}
