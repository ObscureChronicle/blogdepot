import { expect, test } from '@playwright/test';

test('gacha page loads, draws, and keeps the save after reload', async ({ page }) => {
    await page.goto('/gacha/');
    await expect(page.getByRole('heading', { name: '人物抽卡' })).toBeVisible();
    await expect(page.locator('.gacha-header__stats')).toContainText('卡池 633');

    await page.getByRole('button', { name: '单抽' }).click();
    await expect(page.getByRole('heading', { name: '本次结果' })).toBeVisible();
    await expect(page.locator('.gacha-result__item')).toHaveCount(1);
    await expect(page.locator('.gacha-header__stats')).toContainText('已收集 1');

    await page.getByRole('button', { name: '十连' }).click();
    await expect(page.locator('.gacha-result__item')).toHaveCount(10);

    await page.reload();
    await expect(page.locator('.gacha-header__stats')).toContainText('已收集', { timeout: 10_000 });
    await expect(page.locator('.gacha-header__stats')).not.toContainText('已收集 0');
});
