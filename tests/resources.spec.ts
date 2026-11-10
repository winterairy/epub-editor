import { test, expect } from "@playwright/test";

test("책 제목 옆에서 CSS와 텍스트 파일을 추가하고 종류별 메뉴로 관리한다", async ({ page }) => {
  await page.goto("/");
  const add = page.getByRole("button", { name: "항목 추가", exact: true });
  await expect(page.locator('.project-name').getByRole('button', { name: '항목 추가' })).toBeVisible();
  await add.click();
  await page.getByRole("menuitem", { name: "CSS", exact: true }).click();
  const css = page.getByRole("button", { name: "스타일2.css", exact: true });
  await expect(css).toBeVisible();
  await expect(page.locator('.monaco-editor')).toBeVisible();
  await css.click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: '다음에 페이지 추가' })).toHaveCount(0);
  await page.getByRole('menuitem', { name: 'CSS 복제', exact: true }).click();
  await expect(page.getByRole('button', { name: '스타일2 복사본.css', exact: true })).toBeVisible();
  await add.click();
  await page.getByRole('menuitem', { name: '텍스트 파일', exact: true }).click();
  const file = page.getByRole('button', { name: '파일.txt', exact: true });
  await expect(file).toBeVisible();
  await file.focus();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: '파일 삭제', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toContainText('파일.txt');
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await expect(file).toHaveCount(0);
  await page.getByRole('button', { name: '파일.txt 복원', exact: true }).click();
  await expect(file).toBeVisible();
  await page.locator('summary').filter({ hasText: /^스타일$/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'CSS 추가', exact: true }).click();
  await expect(page.getByRole('button', { name: '스타일3.css', exact: true })).toBeVisible();
});

test("이미지를 추가하고 이미지 전용 메뉴로 복제·삭제한다", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '항목 추가', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: '이미지…', exact: true }).click();
  await (await chooser).setFiles({
    name: 'cover.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=', 'base64'),
  });
  const image = page.getByRole('button', { name: 'cover.png', exact: true });
  await expect(image).toBeVisible();
  await expect(page.getByRole('img', { name: 'cover.png', exact: true })).toBeVisible();
  await image.click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: '페이지 복제', exact: true })).toHaveCount(0);
  await page.getByRole('menuitem', { name: '이미지 복제', exact: true }).click();
  const copy = page.getByRole('button', { name: 'cover 복사본.png', exact: true });
  await expect(copy).toBeVisible();
  await copy.click({ button: 'right' });
  await page.getByRole('menuitem', { name: '이미지 삭제', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '삭제', exact: true }).click();
  await expect(copy).toHaveCount(0);
  await expect(image).toBeVisible();
  await page.getByRole('button', { name: 'cover 복사본.png 복원', exact: true }).click();
  await expect(copy).toBeVisible();
  await expect(page.getByRole('img', { name: 'cover 복사본.png', exact: true })).toBeVisible();
});

test("지원하지 않는 이미지 형식은 추가하지 않고 안내한다", async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type=file]').setInputFiles({ name: 'not-image.html', mimeType: 'text/html', buffer: Buffer.from('<script>alert(1)</script>') });
  await expect(page.locator('.statusbar')).toContainText('이미지를 선택하세요');
  await expect(page.getByRole('button', { name: 'not-image.html', exact: true })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: /1장.xhtml/ })).toHaveAttribute('aria-selected', 'true');
});
