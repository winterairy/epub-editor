// 본문·CSS 파일의 바이트와 글 사이의 변환(design.md 2.6).
// UTF-8(BOM 유무 기억)과 BOM 있는 UTF-16만 글로 해석한다. 해석할 수 없으면 null("편집하지 않는 파일").

import { MAX_TEXT_BYTES } from "./limits";

export type TextEncoding = "utf-8" | "utf-16le" | "utf-16be";
export type DecodedText = { text: string; encoding: TextEncoding; bom: boolean; eol: "\n" | "\r\n" };

export function decodeText(bytes: Uint8Array): DecodedText | null {
  if (bytes.length > MAX_TEXT_BYTES) return null;
  let encoding: TextEncoding = "utf-8";
  let bom = false;
  let offset = 0;
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    bom = true;
    offset = 3;
  } else if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    encoding = "utf-16le";
    bom = true;
    offset = 2;
  } else if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    encoding = "utf-16be";
    bom = true;
    offset = 2;
  }
  let text: string;
  try {
    text = new TextDecoder(encoding, { fatal: true, ignoreBOM: true }).decode(bytes.subarray(offset));
  } catch {
    return null;
  }
  const crlf = text.match(/\r\n/g)?.length ?? 0;
  const lf = (text.match(/\n/g)?.length ?? 0) - crlf;
  return { text, encoding, bom, eol: crlf > lf ? "\r\n" : "\n" };
}

export function encodeText(text: string, encoding: TextEncoding = "utf-8", bom = false): Uint8Array {
  if (encoding === "utf-8") {
    const body = new TextEncoder().encode(text);
    if (!bom) return body;
    const out = new Uint8Array(body.length + 3);
    out.set([0xef, 0xbb, 0xbf]);
    out.set(body, 3);
    return out;
  }
  const out = new Uint8Array(text.length * 2 + 2);
  const view = new DataView(out.buffer);
  const little = encoding === "utf-16le";
  view.setUint16(0, 0xfeff, little);
  for (let i = 0; i < text.length; i++) view.setUint16(2 + i * 2, text.charCodeAt(i), little);
  return out;
}

/** 바이트의 SHA-256(16진수). Node 22와 브라우저 모두에 있는 Web Crypto를 쓴다. */
export async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
