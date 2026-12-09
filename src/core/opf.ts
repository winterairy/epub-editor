// container.xml과 OPF 읽기(design.md 2.2, 3.1). 읽기만 한다. 쓰기(부분 수정)는 단위 6.

import { childOf, findAll, parseXml, type XmlElement } from "../shared/xml-scan";
import { resolveHref, checkRelPath } from "../shared/paths";

export const NS = {
  container: "urn:oasis:names:tc:opendocument:xmlns:container",
  opf: "http://www.idpf.org/2007/opf",
  dc: "http://purl.org/dc/elements/1.1/",
} as const;

export const CONTAINER_PATH = "META-INF/container.xml";
export const OPF_MEDIA_TYPE = "application/oebps-package+xml";

export type ContainerInfo = { opfPath: string; rootfileCount: number };

/** container.xml에서 OPF 위치를 읽는다. 첫 번째 OPF rootfile을 쓴다. 읽지 못하면 null. */
export function readContainer(xml: string): ContainerInfo | null {
  const parsed = parseXml(xml);
  if ("error" in parsed) return null;
  const rootfiles = findAll(parsed.root, NS.container, "rootfile")
    .filter((element) => (element.attrs.get("media-type") ?? OPF_MEDIA_TYPE) === OPF_MEDIA_TYPE);
  const first = rootfiles[0]?.attrs.get("full-path");
  if (!first) return null;
  // full-path는 container 기준이 아니라 폴더 뿌리 기준이다.
  const target = resolveHref("x", first);
  if (target.kind !== "path" || checkRelPath(target.path)) return null;
  return { opfPath: target.path, rootfileCount: rootfiles.length };
}

export type ManifestItem = {
  id: string;
  href: string;
  /** 프로젝트 기준 경로. 원격이거나 폴더 밖이거나 규칙에 맞지 않으면 null. */
  path: string | null;
  target: "path" | "remote" | "outside" | "invalid";
  mediaType: string;
  properties: string[];
  element: XmlElement;
};
export type SpineRef = { idref: string; linear: boolean; element: XmlElement };

export type OpfModel = {
  version: "2" | "3" | "unknown";
  title: string;
  author: string;
  language: string;
  identifier: string | null;
  manifest: ManifestItem[];
  spine: SpineRef[];
  /** spine@toc가 가리키는 manifest id(EPUB 2의 NCX). */
  tocId: string | null;
  /** `<meta name="cover" content="…">`가 가리키는 manifest id. */
  coverId: string | null;
  root: XmlElement;
};

/** OPF를 읽는다. 형식이 깨졌거나 package·manifest·spine이 없으면 null(OPF_UNREADABLE). */
export function readOpf(xml: string, opfPath: string): OpfModel | null {
  const parsed = parseXml(xml);
  if ("error" in parsed) return null;
  const root = parsed.root;
  if (root.localName !== "package" || root.namespace !== NS.opf) return null;
  const metadata = childOf(root, NS.opf, "metadata");
  const manifestElement = childOf(root, NS.opf, "manifest");
  const spineElement = childOf(root, NS.opf, "spine");
  if (!metadata || !manifestElement || !spineElement) return null;
  const firstText = (name: string) => findAll(metadata, NS.dc, name)[0]?.text().trim() ?? "";
  const uniqueId = root.attrs.get("unique-identifier");
  const identifier = findAll(metadata, NS.dc, "identifier").find((element) => element.attrs.get("id") === uniqueId)?.text().trim() ?? null;
  const version = root.attrs.get("version") ?? "";
  const manifest: ManifestItem[] = [];
  for (const element of manifestElement.children) {
    if (element.localName !== "item" || element.namespace !== NS.opf) continue;
    const id = element.attrs.get("id");
    const href = element.attrs.get("href");
    if (!id || !href) continue;
    const resolved = resolveHref(opfPath, href);
    const path = resolved.kind === "path" && !checkRelPath(resolved.path) ? resolved.path : null;
    manifest.push({
      id, href, path,
      target: resolved.kind === "path" && !path ? "invalid" : resolved.kind,
      mediaType: (element.attrs.get("media-type") ?? "").trim().toLowerCase(),
      properties: (element.attrs.get("properties") ?? "").split(/\s+/).filter(Boolean),
      element,
    });
  }
  const spine: SpineRef[] = spineElement.children
    .filter((element) => element.localName === "itemref" && element.namespace === NS.opf && element.attrs.get("idref"))
    .map((element) => ({ idref: element.attrs.get("idref")!, linear: element.attrs.get("linear") !== "no", element }));
  const coverMeta = findAll(metadata, NS.opf, "meta").find((element) => element.attrs.get("name") === "cover");
  return {
    version: version.startsWith("3") ? "3" : version.startsWith("2") ? "2" : "unknown",
    title: firstText("title"),
    author: firstText("creator"),
    language: firstText("language"),
    identifier,
    manifest,
    spine,
    tocId: spineElement.attrs.get("toc") ?? null,
    coverId: coverMeta?.attrs.get("content") ?? null,
    root,
  };
}
