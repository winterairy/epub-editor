// 새 책 만들기(design.md 2.1, 2.5, 2.6, 3.4). 고른 위치 바로 아래에 EPUB 3 구조의 프로젝트 폴더를 만든다.

import { FsError, type LocationPort } from "./fs-port";
import { openProject, type OpenedProject } from "./project";
import { fail, type Result } from "../shared/ipc";
import { checkComponent, folderNameFromTitle, relativeHref } from "../shared/paths";
import { emptyProjectFile, PROJECT_FILE_PATH, writeProjectFile } from "../shared/project-file";
import { encodeText } from "../shared/text-codec";
import { escapeXml } from "../shared/xml-scan";

export const NEW_BOOK = {
  opfPath: "OEBPS/content.opf",
  navPath: "OEBPS/nav.xhtml",
  bodyPath: "OEBPS/text/chapter-001.xhtml",
  stylePath: "OEBPS/styles/style.css",
  defaultTitle: "새로운 책",
  defaultLanguage: "ko",
} as const;

/** 새 본문 파일의 틀(2.6). stylesheets는 그 본문 파일 기준의 href. */
export function bodyDocument({ epubVersion, title, language, stylesheets, bodyInner, eol = "\n" }: {
  epubVersion: "2" | "3";
  title: string;
  language: string;
  stylesheets: string[];
  bodyInner: string;
  eol?: "\n" | "\r\n";
}): string {
  const lang = escapeXml(language);
  const lines = epubVersion === "3"
    ? ['<?xml version="1.0" encoding="utf-8"?>', "<!DOCTYPE html>",
       `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}" xml:lang="${lang}">`]
    : ['<?xml version="1.0" encoding="utf-8"?>',
       '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">',
       `<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${lang}">`];
  return [
    ...lines,
    "<head>",
    `<title>${escapeXml(title)}</title>`,
    ...stylesheets.map((href) => `<link rel="stylesheet" type="text/css" href="${escapeXml(href)}"/>`),
    "</head>",
    "<body>",
    bodyInner,
    "</body>",
    "</html>",
    "",
  ].join(eol);
}

/** 새 책 폴더에 들어갈 파일들(경로 → 글). */
export function newBookFiles({ title, identifier, modified, createdBy }: {
  title: string;
  identifier: string;
  modified: string;
  createdBy: string;
}): Record<string, string> {
  const { opfPath, navPath, bodyPath, stylePath, defaultLanguage: language } = NEW_BOOK;
  const href = (to: string) => relativeHref(opfPath, to);
  const opf = [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="${language}">`,
    '  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">',
    `    <dc:identifier id="book-id">urn:uuid:${identifier}</dc:identifier>`,
    `    <dc:title>${escapeXml(title)}</dc:title>`,
    `    <dc:language>${language}</dc:language>`,
    `    <meta property="dcterms:modified">${modified}</meta>`,
    "  </metadata>",
    "  <manifest>",
    `    <item id="nav" href="${href(navPath)}" media-type="application/xhtml+xml" properties="nav"/>`,
    `    <item id="chapter-001" href="${href(bodyPath)}" media-type="application/xhtml+xml"/>`,
    `    <item id="style" href="${href(stylePath)}" media-type="text/css"/>`,
    "  </manifest>",
    "  <spine>",
    '    <itemref idref="chapter-001"/>',
    "  </spine>",
    "</package>",
    "",
  ].join("\n");
  const nav = bodyDocument({
    epubVersion: "3", title, language, stylesheets: [],
    bodyInner: [
      '<nav epub:type="toc" id="toc">',
      "<h1>목차</h1>",
      "<ol>",
      `<li><a href="${escapeXml(relativeHref(navPath, bodyPath))}">${escapeXml(title)}</a></li>`,
      "</ol>",
      "</nav>",
    ].join("\n"),
  });
  const body = bodyDocument({
    epubVersion: "3", title, language, stylesheets: [relativeHref(bodyPath, stylePath)],
    bodyInner: `<h1>${escapeXml(title)}</h1>\n<p></p>`,
  });
  const projectFile = emptyProjectFile({ kind: "new" }, createdBy);
  projectFile.displayNames = { [bodyPath]: "1장", [stylePath]: "스타일" };
  return {
    mimetype: "application/epub+zip",
    "META-INF/container.xml": [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">',
      "  <rootfiles>",
      `    <rootfile full-path="${opfPath}" media-type="application/oebps-package+xml"/>`,
      "  </rootfiles>",
      "</container>",
      "",
    ].join("\n"),
    [opfPath]: opf,
    [navPath]: nav,
    [bodyPath]: body,
    [stylePath]: "body {\n  font-family: serif;\n  line-height: 1.8;\n}\n\nh1 {\n  margin-bottom: 1.5em;\n}\n",
    [PROJECT_FILE_PATH]: writeProjectFile(projectFile),
  };
}

/** 새 책 폴더의 이름. folderName을 주지 않으면 제목에서 만든다. */
export function newBookFolderName(title: string, folderName?: string): string {
  return folderName?.trim() ? folderName : folderNameFromTitle(title.trim() || NEW_BOOK.defaultTitle);
}

/**
 * 새 책을 만든다(project:create의 core 부분). 제목이 비면 "새로운 책". folderName을 주지 않으면 제목에서 만든다.
 * 같은 이름의 폴더가 있으면 아무것도 만들지 않고 FOLDER_EXISTS(path에 그 이름만, 4.2).
 */
export async function createProject(location: LocationPort, request: {
  title: string;
  folderName?: string;
  createdBy: string;
  now?: Date;
  identifier?: string;
}): Promise<Result<OpenedProject>> {
  const title = request.title.trim() || NEW_BOOK.defaultTitle;
  const folderName = newBookFolderName(request.title, request.folderName);
  const problem = checkComponent(folderName);
  if (problem) return fail(problem.code, { path: folderName, detail: problem.detail });
  const files = newBookFiles({
    title,
    identifier: request.identifier ?? crypto.randomUUID(),
    modified: (request.now ?? new Date()).toISOString().replace(/\.\d{3}Z$/, "Z"),
    createdBy: request.createdBy,
  });
  try {
    const fs = await location.createFolder(folderName, async (fs) => {
      for (const [path, text] of Object.entries(files)) await fs.writeNew(path, encodeText(text));
    });
    return await openProject(fs);
  } catch (error) {
    if (error instanceof FsError) return { ok: false, error: error.code === "FOLDER_EXISTS" ? { code: "FOLDER_EXISTS", path: folderName } : error.toAppError() };
    throw error;
  }
}
