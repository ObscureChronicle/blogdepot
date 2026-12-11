import { expect, test } from '@playwright/test';

test('gacha page opens packs, levels up, opens chests, shows trophies/stats, favorites cards, and keeps the save after reload', async ({ page }) => {
    // 开包、开宝箱、收藏都可能因经验或奖杯经验升级，弹窗出现与否取决于随机抽卡结果；
    // 由 Playwright 在弹窗挡住后续操作时自动点「继续」，不在固定步骤后检查
    await page.addLocatorHandler(page.locator('.gacha-levelup'), async (dialog) => {
        await dialog.getByRole('button', { name: '继续' }).click();
    });

    const skipReveal = async () => {
        const skip = page.getByRole('button', { name: '跳过动画' });
        try {
            await expect(skip).toBeVisible({ timeout: 1000 });
            await skip.click();
        } catch {
            // 动画已结束
        }
    };

    await page.goto('/gacha/');
    await expect(page.getByRole('heading', { level: 1, name: '求贤令', exact: true })).toBeVisible();
    await expect(page.locator('.gacha-header__stats')).toContainText('卡池 633');
    await expect(page.locator('.gacha-header__stats')).toContainText('霸府等级 1');
    await expect(page.locator('.gacha-level__bar')).toBeVisible();

    await page.locator('[data-pack="base:1"]').getByRole('button', { name: '开启' }).click();
    await expect(page.getByRole('heading', { name: '本次结果' })).toBeVisible();
    await expect(page.locator('.gacha-result__item')).toHaveCount(1);
    await expect(page.locator('.gacha-header__stats')).toContainText('已收集 1');

    await page.getByRole('button', { name: '宝箱' }).click();
    await expect(page.getByRole('heading', { name: '升级宝箱', exact: false })).toBeVisible();
    await page.getByRole('button', { name: '领取每日十连' }).click();
    await expect(page.getByRole('button', { name: '领取每日十连' })).toHaveText('今日已领取');

    await page.getByRole('button', { name: '抽卡' }).click();
    await page.locator('[data-pack="base:10"]').getByRole('button', { name: '开启' }).click();
    await expect(page.locator('.gacha-result__item')).toHaveCount(10);
    await skipReveal();
    await expect(page.locator('.gacha-level__lv')).not.toHaveText('霸府等级 1');

    await page.getByRole('button', { name: '宝箱' }).click();
    await page.getByRole('button', { name: '开启一个' }).click();
    await expect(page.locator('.gacha-toast')).toContainText('宝箱开出');

    await page.getByRole('button', { name: '抽卡' }).click();

    await page.getByRole('button', { name: '规则说明' }).click();
    await expect(page.locator('.gacha-help')).toContainText('基础概率');
    await page.locator('.gacha-help').getByRole('button', { name: '关闭' }).click();

    await page.getByRole('button', { name: '图鉴' }).click();
    await page.locator('.gacha-favorite').first().click();
    await expect(page.locator('.gacha-favorite[aria-pressed="true"]')).toHaveCount(1);
    await page.getByLabel('只看收藏').check();
    await expect(page.locator('.gacha-binder-item')).toHaveCount(1);

    await page.getByRole('button', { name: '奖杯' }).click();
    await expect(page.getByRole('heading', { name: '奖杯', level: 2 })).toBeVisible();
    await expect(page.locator('.gacha-trophy-grid')).toBeVisible();

    await page.getByRole('button', { name: '记录' }).click();
    await expect(page.getByRole('heading', { name: '抽卡记录' })).toBeVisible();
    await expect(page.locator('.gacha-history li').first()).toBeVisible();

    await page.reload();
    await expect(page.locator('.gacha-header__stats')).toContainText('已收集', { timeout: 10_000 });
    await expect(page.locator('.gacha-header__stats')).not.toContainText('已收集 0');
    await expect(page.locator('.gacha-level__lv')).not.toHaveText('霸府等级 1');
});
