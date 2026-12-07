import { test, expect } from "@playwright/test";

test("삭제한 페이지의 편집 내용과 위치를 복원한다", async ({ page }) => {
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: '본문 편집' });
  await editor.fill('휴지통에서도 보존할 원고');
  for (const name of ['1장.xhtml', '2장.xhtml']) {
    await page.getByRole('button', { name, exact: true }).click({ button: 'right' });
    await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  }
  await page.getByRole('button', { name: '1장.xhtml 복원', exact: true }).click();
  await expect(editor).toContainText('휴지통에서도 보존할 원고');
  await page.getByRole('button', { name: '2장.xhtml 복원', exact: true }).click();
  await expect(page.locator('.page-explorer .tree-file').nth(0)).toHaveAccessibleName('1장.xhtml');
  await expect(page.locator('.page-explorer .tree-file').nth(1)).toHaveAccessibleName('2장.xhtml');
  await expect(page.getByText('휴지통이 비어 있습니다.', { exact: true })).toBeVisible();
});

test("휴지통 우클릭 메뉴의 영구 삭제는 선택한 항목에만 적용한다", async ({ page }) => {
  await page.goto('/');
  for (const name of ['1장.xhtml', '2장.xhtml']) {
    await page.getByRole('button', { name, exact: true }).click({ button: 'right' });
    await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  }
  const first = page.getByRole('group', { name: '휴지통: 1장.xhtml', exact: true });
  await first.focus();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: '영구 삭제', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toContainText('1장.xhtml');
  await page.getByRole('alertdialog').getByRole('button', { name: '취소', exact: true }).click();
  await expect(first).toBeVisible();
  await page.getByRole('button', { name: '1장.xhtml 영구 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '영구 삭제', exact: true }).click();
  await expect(first).toHaveCount(0);
  await expect(page.getByRole('button', { name: '2장.xhtml 복원', exact: true })).toBeVisible();
});

test("복원할 이름이 겹쳐도 새 항목과 기존 원고를 모두 보존한다", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: '본문 편집' }).fill('원래 페이지 내용');
  await page.getByRole('button', { name: '1장.xhtml', exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: '페이지 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await page.getByRole('button', { name: '항목 추가', exact: true }).click();
  await page.getByRole('menuitem', { name: '책 페이지', exact: true }).click();
  await page.getByRole('textbox', { name: '본문 편집' }).fill('같은 이름의 새 페이지');
  await page.getByRole('button', { name: '1장.xhtml 복원', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '본문 편집' })).toContainText('원래 페이지 내용');
  await page.getByRole('button', { name: '1장.xhtml', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '본문 편집' })).toContainText('같은 이름의 새 페이지');
  await expect(page.locator('.page-explorer .tree-file')).toHaveCount(3);
});

test("CSS를 복원하고 휴지통 비우기는 확인 후에만 실행한다", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '스타일.css', exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'CSS 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await page.getByRole('button', { name: '휴지통 비우기', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '취소', exact: true }).click();
  await page.getByRole('button', { name: '스타일.css 복원', exact: true }).click();
  await expect(page.getByRole('button', { name: '스타일.css', exact: true })).toBeVisible();
  await expect(page.locator('.monaco-editor')).toBeVisible();
  await page.getByRole('button', { name: '스타일.css', exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'CSS 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await page.getByRole('button', { name: '휴지통 비우기', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '영구 삭제', exact: true }).click();
  await expect(page.getByRole('button', { name: '스타일.css 복원', exact: true })).toHaveCount(0);
  await expect(page.getByText('휴지통이 비어 있습니다.', { exact: true })).toBeVisible();
});
