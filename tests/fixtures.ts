import { strToU8, zipSync } from "fflate";
import type { Platform, PickedEpub } from "../src/core/backend";
import { createMemoryFs, createMemoryLocation, type MemoryDisk } from "../src/core/memory-fs";

// 여러 테스트가 함께 쓰는 시험 재료: 시험용 EPUB과 메모리 위의 가짜 플랫폼.

export type EpubFiles = Record<string, string | Uint8Array>;
/** OEBPS/content.opf를 가리키는 container.xml. */
export const CONTAINER = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;

/** 적은 순서대로 ZIP으로 묶는다. mimetype은 저장(압축 안 함)으로 둔다. */
export function zipEpub(files: EpubFiles): Uint8Array {
  const entries: Record<string, [Uint8Array, { level: 0 | 6 }]> = {};
  for (const [path, value] of Object.entries(files))
    entries[path] = [typeof value === "string" ? strToU8(value) : value, { level: path === "mimetype" ? 0 : 6 }];
  return zipSync(entries);
}

/** mimetype과 container.xml을 앞에 붙인 EPUB. files의 경로는 ZIP 안의 경로(OEBPS/...). */
export const makeEpub = (files: EpubFiles) => Buffer.from(zipEpub({ mimetype: "application/epub+zip", "META-INF/container.xml": CONTAINER, ...files }));

/**
 * 메모리 위의 플랫폼. disk의 키가 위치 아래 폴더 이름이다. 폴더·이미지·EPUB 선택 결과는 pick·images·pickEpub으로 정한다.
 * 휴지통으로 보내면 disk에서 지운다.
 */
export function memoryPlatform(disk: MemoryDisk = new Map(), userData = new Map()) {
  const location = createMemoryLocation(disk, "가상");
  let picked: string | null = "";
  let images: { name: string; bytes: Uint8Array }[] | null = null;
  let epub: PickedEpub | null = null;
  let reads = 0;
  const platform: Platform = {
    appVersion: "0.1.0",
    caseInsensitive: true,
    userData: createMemoryFs(userData, "사용자 데이터"),
    async openFolder(path) {
      const files = disk.get(path);
      return files ? { fs: createMemoryFs(files, `가상/${path}`), realPath: path } : null;
    },
    location: () => location,
    joinPath: (_parent, name) => name,
    displayPath: (path) => `가상/${path}`,
    pickFolder: async () => picked,
    pickImages: async () => images,
    pickEpub: async () => epub,
    trashFolder: async (path) => void disk.delete(path),
  };
  return {
    platform, disk, userData,
    pick: (path: string | null) => (picked = path),
    images: (value: typeof images) => (images = value),
    pickEpub: (bytes: Uint8Array, name = "옛 이야기.epub", size = bytes.length) =>
      (epub = { name, parent: "", size, read: async () => (reads++, bytes) }),
    reads: () => reads,
  };
}
