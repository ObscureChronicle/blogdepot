import { expect, test } from '@playwright/test';

test('gacha page opens packs, claims supplies, and keeps the save after reload', async ({ page }) => {
    await page.goto('/gacha/');
    await expect(page.getByRole('heading', { name: '人物抽卡' })).toBeVisible();
    await expect(page.locator('.gacha-header__stats')).toContainText('卡池 633');

    await page.locator('[data-pack="base:1"]').getByRole('button', { name: '开启' }).click();
    await expect(page.getByRole('heading', { name: '本次结果' })).toBeVisible();
    await expect(page.locator('.gacha-result__item')).toHaveCount(1);
    await expect(page.locator('.gacha-header__stats')).toContainText('已收集 1');

    await page.getByRole('button', { name: '补给' }).click();
    await page.getByRole('button', { name: '领取每日十连' }).click();
    await expect(page.getByRole('button', { name: '领取每日十连' })).toHaveText('今日已领取');

    await page.getByRole('button', { name: '抽卡' }).click();
    await page.locator('[data-pack="base:10"]').getByRole('button', { name: '开启' }).click();
    await expect(page.locator('.gacha-result__item')).toHaveCount(10);

    await page.reload();
    await expect(page.locator('.gacha-header__stats')).toContainText('已收集', { timeout: 10_000 });
    await expect(page.locator('.gacha-header__stats')).not.toContainText('已收集 0');
});
