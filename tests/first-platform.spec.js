const { test, expect } = require('@playwright/test');
const { once } = require('node:events');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { join } = require('node:path');

// Use Mesa on headless Linux to avoid slow SwiftShader compilation in Pixelcore.
test.use({
  viewport: { width: 640, height: 720 },
  launchOptions: {
    args: process.platform === 'linux'
      ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist']
      : [],
  },
});

const server = createServer((request, response) => {
  if (request.url !== '/') return response.writeHead(404).end();
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(readFileSync(join(__dirname, '..', 'index.html')));
});

test.beforeAll(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
});
test.afterAll(() => server.close());

test('첫 승강장에서 퓨즈를 모아 배전반 전원을 복구하고 탈출한다', async ({ page }) => {
  test.setTimeout(120_000);
  const fuses = page.locator('#fuses');
  const objective = page.locator('#objective');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => {
    if (request.resourceType() === 'script') {
      errors.push(`${request.url()} ${request.failure()?.errorText}`);
    }
  });

  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  expect(errors).toEqual([]);
  await expect(page.getByRole('status')).toContainText('Pixelcore WebGL2 준비 완료', { timeout: 30_000 });
  await expect(page.locator('#game')).toBeVisible();
  const start = page.getByRole('button', { name: '게임 시작' });
  await start.click();
  await expect(start).toBeHidden();
  await expect(fuses).toHaveText('0 / 3');
  await expect(objective).toHaveText('퓨즈 3개를 찾아 배전반으로');

  // Brief HUD states can change before Playwright's default polling backs off to 1s.
  const walking = { intervals: [100], timeout: 10_000 };
  const waitForFuses = count =>
    expect.poll(() => fuses.textContent(), walking).toBe(`${count} / 3`);

  // The panel has no proximity prompt. Tap E while walking until the HUD responds.
  async function usePanel(message) {
    await expect.poll(async () => {
      await page.keyboard.press('e');
      return objective.textContent();
    }, walking).toBe(message);
  }

  await page.keyboard.down('ArrowRight');
  await waitForFuses(1);
  await waitForFuses(2);
  await usePanel('배전반에 퓨즈가 더 필요해');
  await waitForFuses(3);
  await page.keyboard.up('ArrowRight');
  await expect(objective).toHaveText('퓨즈를 찾았어. 3 / 3');

  await page.keyboard.down('ArrowLeft');
  await usePanel('전원이 돌아왔어. 오른쪽 출구로 뛰어');
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.down('ArrowRight');
  await expect(page.getByRole('heading', { name: '출구는 열려 있었다' })).toBeVisible({ timeout: 15_000 });
  await page.keyboard.up('ArrowRight');
  await expect(objective).toHaveText('밖으로 나왔어');
  expect(errors).toEqual([]);
});
