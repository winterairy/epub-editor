import { test, expect, chromium } from "@playwright/test";

test("새로고침 후에도 삭제 상태와 휴지통 원고를 보존하고 복원한다", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: '본문 편집' }).fill('다시 실행해도 남아야 하는 원고');
  await page.getByRole('button', { name: '1장.xhtml', exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await expect(page.getByRole('button', { name: '1장.xhtml 복원', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: '1장.xhtml', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '1장.xhtml 복원', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '본문 편집' })).toContainText('다시 실행해도 남아야 하는 원고');
  await expect(page.getByRole('status', { name: '로컬 보관 상태' })).toHaveText('로컬 보관 완료');
  await page.reload();
  await expect(page.getByRole('textbox', { name: '본문 편집' })).toContainText('다시 실행해도 남아야 하는 원고');
  await expect(page.getByRole('button', { name: '1장.xhtml 복원', exact: true })).toHaveCount(0);
});

test("브라우저 프로세스를 종료하고 같은 프로필로 재실행해도 휴지통을 복원한다", async ({}, info) => {
  const profile = info.outputPath('browser-profile');
  const options = { executablePath: process.env.CHROMIUM_PATH, headless: true };
  let context = await chromium.launchPersistentContext(profile, options);
  try {
    let page = context.pages()[0];
    await page.goto('http://127.0.0.1:5173/');
    await page.getByRole('textbox', { name: '본문 편집' }).fill('프로세스 재실행 후 복원할 원고');
    await page.getByRole('button', { name: '1장.xhtml', exact: true }).click({ button: 'right' });
    await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
    await expect(page.getByRole('button', { name: '1장.xhtml 복원', exact: true })).toBeVisible();
    await context.close();
    context = await chromium.launchPersistentContext(profile, options);
    page = context.pages()[0];
    await page.goto('http://127.0.0.1:5173/');
    await expect(page.getByRole('button', { name: '1장.xhtml', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '1장.xhtml 복원', exact: true }).click();
    await expect(page.getByRole('textbox', { name: '본문 편집' })).toContainText('프로세스 재실행 후 복원할 원고');
  } finally { await context.close(); }
});

test("새 책을 만들어도 기존 휴지통을 지우지 않는다", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: '본문 편집' }).fill('이전 책의 원고');
  await page.getByRole('button', { name: '1장.xhtml', exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await page.getByRole('menuitem', { name: '파일', exact: true }).click();
  await page.getByRole('menuitem', { name: '새 책…', exact: true }).click();
  await page.getByLabel('책 제목', { exact: true }).fill('새로운 프로젝트');
  await page.getByRole('button', { name: '책 만들기 (데모)' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '지우고 새 책 만들기' }).click();
  await expect(page.getByRole('button', { name: '1장.xhtml 복원', exact: true })).toBeVisible();
  await expect(page.locator('.trash-bin')).toContainText('이야기의 시작');
  await expect(page.getByRole('status', { name: '로컬 보관 상태' })).toHaveText('로컬 보관 완료');
  await page.reload();
  await expect(page.locator('.book-title')).toContainText('새로운 프로젝트');
  await page.getByRole('button', { name: '1장.xhtml 복원', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '본문 편집' })).toContainText('이전 책의 원고');
  await expect(page.locator('.page-explorer .tree-file')).toHaveCount(2);
});

test("보관 실패 시 삭제를 완료하지 않고 원고를 유지한다", async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args: Parameters<IDBDatabase['transaction']>) {
      if (args[1] === 'readwrite') throw new DOMException('Test quota failure', 'QuotaExceededError');
      return original.apply(this, args);
    };
  });
  await page.getByRole('button', { name: '1장.xhtml', exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('로컬 보관에 실패');
  await expect(page.getByRole('button', { name: '1장.xhtml', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '본문 편집' })).toContainText('새로운 책');
  await expect(page.getByRole('button', { name: '1장.xhtml 복원', exact: true })).toHaveCount(0);
});

test("영구 삭제를 확인한 항목은 재실행해도 휴지통과 원본에 다시 나타나지 않는다", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '1장.xhtml', exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await page.getByRole('button', { name: '휴지통 비우기', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '취소', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: '휴지통 비우기', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '영구 삭제', exact: true }).click();
  await expect(page.getByText('휴지통이 비어 있습니다.', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: '1장.xhtml 복원', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '1장.xhtml', exact: true })).toHaveCount(0);
});

test("손상된 브라우저 보관 데이터도 자동 초기화하지 않는다", async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('epub-studio-local', 1);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('workspace', 'readwrite');
        transaction.objectStore('workspace').put({ version: 999 }, 'current');
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      };
      request.onerror = () => reject(request.error);
    });
  });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('기존 보관 데이터는 초기화하지 않았습니다');
  await expect(page.locator('.studio')).toHaveCount(0);
});
