import { test, expect, chromium, type Page } from "@playwright/test";
import { createBook, deleteItem, save } from "./helpers";

// 브라우저 UI 모드의 프로젝트 흐름(design.md 8절의 ②). 가상 폴더는 IndexedDB `epub-studio-web`에 있다.

const recentDialog = async (page: Page) => {
  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "최근 프로젝트…", exact: true }).click();
  return page.getByRole("dialog", { name: "최근 프로젝트" });
};

test("처음 실행하면 샘플 책 없이 시작 화면을 보이고, 책이 없을 때의 명령은 아무것도 만들지 않는다 (AC-01-30~32)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const start = page.getByRole("main", { name: "시작 화면" });
  for (const name of ["새 책 만들기", "프로젝트 열기", "EPUB 열기"]) await expect(start.getByRole("button", { name, exact: true })).toBeVisible();
  await expect(start).toContainText("최근에 연 책이 없습니다");
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toHaveCount(0);
  await expect(page.locator(".titlebar")).not.toContainText("UI PROTOTYPE");
  await page.keyboard.press("Control+s");
  for (const command of [/^저장/, /^EPUB\/PDF 내보내기/]) {
    await page.getByRole("menuitem", { name: "파일", exact: true }).click();
    await page.getByRole("menuitem", { name: command }).click();
  }
  await page.getByRole("menuitem", { name: "책", exact: true }).click();
  await page.getByRole("menuitem", { name: "메타데이터·표지·목차", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const folders = await page.evaluate(() => new Promise<string[]>((resolve) => {
    const request = indexedDB.open("epub-studio-web");
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("files")) return resolve([]);
      const all = db.transaction("files").objectStore("files").getAllKeys();
      all.onsuccess = () => resolve([...new Set((all.result as string[][]).map((key) => key[0]))].filter((root) => root !== ".user-data"));
    };
  }));
  expect(folders).toEqual([]);
  expect(errors).toEqual([]);
});

test("만든 책이 최근 목록 맨 위에 오고, 다시 켜면 마지막 책이 열린다 (AC-01-27, 28, 33)", async ({ page }) => {
  await createBook(page, "첫 책");
  await createBook(page, "둘째 책");
  let dialog = await recentDialog(page);
  await expect(dialog.getByRole("button", { name: /열기/ })).toHaveText([/둘째 책/, /첫 책/]);
  await expect(dialog).toContainText("브라우저 저장소/첫 책");
  await dialog.getByRole("button", { name: /^첫 책 열기/ }).click();
  await expect(page.locator(".book-title")).toContainText("첫 책");
  dialog = await recentDialog(page);
  await expect(dialog.getByRole("button", { name: /열기/ })).toHaveText([/첫 책/, /둘째 책/]);
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator(".book-title")).toContainText("첫 책");
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("첫 책");
});

test("프로젝트 열기는 가상 폴더 목록에서 고르고, 취소하면 아무것도 바뀌지 않는다 (AC-01-07)", async ({ page }) => {
  await createBook(page, "가상 책");
  await createBook(page, "다른 책");
  const open = async () => {
    await page.getByRole("menuitem", { name: "파일", exact: true }).click();
    await page.getByRole("menuitem", { name: "프로젝트 열기…", exact: true }).click();
    return page.getByRole("alertdialog", { name: "프로젝트 폴더 열기" });
  };
  let picker = await open();
  await expect(picker).toContainText("브라우저 개발 모드");
  await picker.getByRole("button", { name: "취소", exact: true }).click();
  await expect(page.locator(".book-title")).toContainText("다른 책");
  picker = await open();
  await picker.getByRole("button", { name: "가상 책", exact: true }).click();
  await expect(page.locator(".book-title")).toContainText("가상 책");
});

test("저장하지 않은 편집은 새로고침 뒤 복구를 묻고, 버리기는 한 번 더 확인한다 (AC-01-34, 35, 56)", async ({ page }) => {
  await createBook(page, "복구 책");
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("복구해야 할 편집");
  // 입력이 멈춘 뒤 1초 안에 복구본을 보관한다.
  await page.waitForTimeout(1500);
  await page.reload();
  const question = page.getByRole("alertdialog");
  await expect(question).toContainText("복구할까요");
  await question.getByRole("button", { name: "복구", exact: true }).click();
  await expect(editor).toContainText("복구해야 할 편집");
  await expect(page.locator(".statusbar")).toContainText("● 저장하지 않은 변경");
  await page.reload();
  await question.getByRole("button", { name: "버리기", exact: true }).click();
  await expect(question).toContainText("복구본을 버릴까요");
  await question.getByRole("button", { name: "취소", exact: true }).click();
  await expect(question).toContainText("복구할까요");
  await question.getByRole("button", { name: "버리기", exact: true }).click();
  await question.getByRole("button", { name: "복구본 버리기", exact: true }).click();
  await expect(editor).toContainText("복구 책");
  await expect(editor).not.toContainText("복구해야 할 편집");
  await expect(page.locator(".statusbar")).toContainText("✓ 저장됨");
  await page.reload();
  await expect(editor).toContainText("복구 책");
  await expect(question).toHaveCount(0);
  // 저장에 성공하면 복구본을 지운다.
  await editor.fill("저장한 편집");
  await page.waitForTimeout(1500);
  await save(page);
  await page.reload();
  await expect(editor).toContainText("저장한 편집");
  await expect(question).toHaveCount(0);
});

test("휴지통은 책마다 따로이고, 저장 안 함으로 떠나도 휴지통 조작은 남는다 (AC-01-36, 38, 39, 47)", async ({ page }) => {
  await createBook(page, "A 책");
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.fill("A의 원고");
  await page.getByRole("button", { name: "스타일", exact: true }).click();
  await deleteItem(page, "스타일", "CSS");
  await page.getByRole("button", { name: "1장", exact: true }).click();
  await page.waitForTimeout(1500);
  // 미저장 편집이 남아 있으므로 묻는다. 저장 안 함.
  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "새 책…", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "저장 안 함", exact: true }).click();
  await page.getByLabel("책 제목", { exact: true }).fill("B 책");
  await page.getByRole("button", { name: "책 만들기", exact: true }).click();
  await expect(page.locator(".book-title")).toContainText("B 책");
  await expect(page.getByText("휴지통이 비어 있습니다.", { exact: true })).toBeVisible();
  // B를 열 때 A의 복구본이 제안되지 않는다.
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  const dialog = await recentDialog(page);
  await dialog.getByRole("button", { name: /^A 책 열기/ }).click();
  await expect(page.locator(".book-title")).toContainText("A 책");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(editor).not.toContainText("A의 원고");
  await expect(page.getByRole("button", { name: "스타일", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "스타일 복원", exact: true }).click();
  await expect(page.getByRole("button", { name: "스타일", exact: true })).toBeVisible();
});

test("휴지통 이동이 저장소에 반영되지 않으면 화면에 반영하지 않고 이유를 알린다 (AC-01-41)", async ({ page }) => {
  await createBook(page);
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args: Parameters<IDBDatabase["transaction"]>) {
      if (args[1] === "readwrite") throw new DOMException("Test quota failure", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await deleteItem(page, "1장").catch(() => undefined);
  await expect(page.locator(".statusbar")).toContainText("휴지통으로 옮기지 못했습니다");
  await expect(page.getByRole("button", { name: "1장", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "1장 복원", exact: true })).toHaveCount(0);
});

test("영구 삭제를 확인한 항목은 새로고침해도 휴지통과 원본에 다시 나타나지 않는다", async ({ page }) => {
  await createBook(page);
  await deleteItem(page, "1장");
  await page.getByRole("button", { name: "휴지통 비우기", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "취소", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "휴지통 비우기", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "영구 삭제", exact: true }).click();
  await expect(page.getByText("휴지통이 비어 있습니다.", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator(".book-title")).toContainText("이야기의 시작");
  await expect(page.getByRole("button", { name: "1장 복원", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "1장", exact: true })).toHaveCount(0);
});

test("프로토타입의 보관 데이터(epub-studio-local)는 읽지도 바꾸지도 않는다 (AC-01-42, 45)", async ({ page }) => {
  await page.goto("/");
  const stored = { version: 1, docs: [{ id: "t", name: "메모.txt", kind: "text", text: "남길 글", saved: "" }], trash: [] };
  await page.evaluate(async (value) => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("epub-studio-local", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("workspace");
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction("workspace", "readwrite");
        transaction.objectStore("workspace").put(value, "current");
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onabort = () => reject(transaction.error);
      };
    });
  }, stored);
  await createBook(page);
  await deleteItem(page, "1장");
  await page.reload();
  const after = await page.evaluate(() => new Promise<unknown>((resolve) => {
    const request = indexedDB.open("epub-studio-local", 1);
    request.onsuccess = () => {
      const get = request.result.transaction("workspace").objectStore("workspace").get("current");
      get.onsuccess = () => resolve(get.result);
    };
  }));
  expect(after).toEqual(stored);
});

test("브라우저 프로세스를 종료하고 같은 프로필로 재실행해도 마지막 책과 휴지통이 남는다", async ({}, info) => {
  const profile = info.outputPath("browser-profile");
  const options = { executablePath: process.env.CHROMIUM_PATH, headless: true };
  let context = await chromium.launchPersistentContext(profile, options);
  try {
    let page = context.pages()[0];
    await createBook(page);
    await page.getByRole("textbox", { name: "본문 편집" }).fill("프로세스 재실행 후 복원할 원고");
    await deleteItem(page, "1장");
    await context.close();
    context = await chromium.launchPersistentContext(profile, options);
    page = context.pages()[0];
    await page.goto("http://127.0.0.1:5173/");
    await expect(page.getByRole("button", { name: "1장", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "1장 복원", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "본문 편집" })).toContainText("프로세스 재실행 후 복원할 원고");
  } finally { await context.close(); }
});

test("폴더가 없어진 최근 항목은 이유를 알리고 지울지 묻는다. 열려 있던 책은 그대로다 (AC-01-29)", async ({ page }) => {
  await createBook(page, "사라질 책");
  await createBook(page, "남는 책");
  // 다른 프로그램이 폴더를 지운 것처럼 가상 폴더의 파일을 모두 지운다. BrowserStore는 시작할 때 읽으므로 새로고침한다.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("epub-studio-web");
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("files", "readwrite");
      const store = transaction.objectStore("files");
      const keys = store.getAllKeys();
      keys.onsuccess = () => { for (const key of keys.result as string[][]) if (key[0] === "사라질 책") store.delete(key); };
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }));
  await page.reload();
  await expect(page.locator(".book-title")).toContainText("남는 책");
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.click();
  await page.keyboard.type("열어 둔 편집");

  let dialog = await recentDialog(page);
  await dialog.getByRole("button", { name: /^사라질 책 열기/ }).click();
  let prompt = page.getByRole("alertdialog", { name: "책 폴더를 찾을 수 없습니다" });
  await expect(prompt).toContainText("브라우저 저장소/사라질 책");
  await prompt.getByRole("button", { name: "목록에 두기", exact: true }).click();
  await expect(page.locator(".book-title")).toContainText("남는 책");
  await expect(editor).toContainText("열어 둔 편집");
  await expect(page.locator(".statusbar")).toContainText("저장하지 않은 변경");

  dialog = await recentDialog(page);
  await expect(dialog.getByRole("button", { name: /^사라질 책 열기/ })).toHaveCount(1);
  await dialog.getByRole("button", { name: /^사라질 책 열기/ }).click();
  prompt = page.getByRole("alertdialog", { name: "책 폴더를 찾을 수 없습니다" });
  await prompt.getByRole("button", { name: "목록에서 지우기", exact: true }).click();
  await expect(prompt).toHaveCount(0);
  dialog = await recentDialog(page);
  await expect(dialog.getByRole("button", { name: /열기/ })).toHaveText([/남는 책/]);
  await page.keyboard.press("Escape");
  await expect(editor).toContainText("열어 둔 편집");
});

test("복구본 보관이 실패하면 상태바에 표시하고, 편집과 저장은 계속된다 (AC-01-37)", async ({ page }) => {
  await createBook(page);
  // 사용자 데이터 폴더의 recovery/ 쓰기만 실패시킨다. 프로젝트 폴더 쓰기는 그대로 된다.
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore["put"]>) {
      const row = args[0] as { root?: string; path?: string };
      if (row.root === ".user-data" && row.path?.startsWith("recovery/")) throw new DOMException("Test quota failure", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  const editor = page.getByRole("textbox", { name: "본문 편집" });
  await editor.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("보관 실패 중에도 쓴 글");
  const recovery = page.getByRole("status", { name: "복구본 보관 상태" });
  await expect(recovery).toHaveText("복구본 보관 실패", { timeout: 10_000 });
  await page.keyboard.type(" 계속");
  await expect(editor).toContainText("보관 실패 중에도 쓴 글 계속");
  await save(page);
  await page.reload();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(editor).toContainText("보관 실패 중에도 쓴 글 계속");
});

test("파일 메뉴에서 이 프로젝트를 삭제하면 확인한 뒤 처음 화면으로 돌아가고 최근 목록에서 빠진다", async ({ page }) => {
  await createBook(page, "지울 책");
  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "이 프로젝트 삭제…", exact: true }).click();
  const confirm = page.getByRole("alertdialog", { name: "이 프로젝트를 삭제할까요?" });
  await expect(confirm).toContainText("지울 책");
  await confirm.getByRole("button", { name: "취소", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "본문 편집" })).toBeVisible();
  await page.getByRole("menuitem", { name: "파일", exact: true }).click();
  await page.getByRole("menuitem", { name: "이 프로젝트 삭제…", exact: true }).click();
  await confirm.getByRole("button", { name: "삭제", exact: true }).click();
  const start = page.getByRole("main", { name: "시작 화면" });
  await expect(start).toBeVisible();
  await expect(start).not.toContainText("지울 책");
  await expect(page.locator(".statusbar")).toContainText("프로젝트를 지웠습니다");
});
