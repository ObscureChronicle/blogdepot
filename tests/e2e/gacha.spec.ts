import { expect, test } from '@playwright/test';

test('求贤页招纳人才、升级、清议、查看里程与记录、标记心腹，并在刷新后保留存档', async ({ page }) => {
    // 招纳、清议、标记心腹都可能因经验或里程经验升级，弹窗出现与否取决于随机结果；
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

    const openPack = async (key: string) => {
        await page.locator(`[data-pack="${key}"]`).getByRole('button', { name: '招纳人才' }).click();
        await expect(page.getByRole('heading', { name: '本次结果' })).toBeVisible();
        await skipReveal();
    };

    await page.goto('/gacha/');
    await expect(page.getByRole('heading', { level: 1, name: '求贤', exact: true })).toBeVisible();
    await expect(page.locator('.gacha-header__stats')).toContainText('卡池 631');
    await expect(page.locator('.gacha-header__stats')).toContainText('霸府等级 1');
    await expect(page.locator('.gacha-level__bar')).toBeVisible();
    await expect(page.locator('.gacha-draw-head')).toContainText('累计招纳');

    await openPack('base:3');
    await expect(page.locator('.gacha-result__item')).toHaveCount(3);
    await expect(page.locator('.gacha-header__stats')).not.toContainText('已收集 0');

    // 初始送 10 个下品：再开三个，12 张卡的经验一定够升到 2 级
    await openPack('base:3');
    await openPack('base:3');
    await openPack('base:3');
    await expect(page.locator('.gacha-level__lv')).not.toHaveText('霸府等级 1');

    await page.getByRole('button', { name: '清议', exact: true }).click();
    await expect(page.getByRole('heading', { name: '清议', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '品中正', exact: true }).click();
    await expect(page.getByRole('button', { name: '中正已品评' })).toHaveText('中正已品评');

    await page.getByRole('button', { name: '求贤', exact: true }).click();
    await openPack('rare:3');
    await expect(page.locator('.gacha-result__item')).toHaveCount(3);

    await page.getByRole('button', { name: '清议', exact: true }).click();
    await page.getByRole('button', { name: '清议一次' }).click();
    await expect(page.locator('.gacha-toast')).toContainText('清议开出');

    await page.getByRole('button', { name: '求贤', exact: true }).click();

    await page.getByRole('button', { name: '规则说明' }).click();
    await expect(page.locator('.gacha-help')).toContainText('基础概率');
    await expect(page.locator('.gacha-help')).toContainText('上品');
    // 定档说明按新的胆识 + 冷静 / 特质分规则渲染
    await expect(page.locator('.gacha-help')).toContainText('定档规则');
    await expect(page.locator('.gacha-help')).toContainText('特质分');
    await expect(page.locator('.gacha-help')).toContainText('胆识 + 冷静 ≥ 16');
    await page.locator('.gacha-help').getByRole('button', { name: '关闭' }).click();

    await page.getByRole('button', { name: '图鉴', exact: true }).click();
    // 卡面特性按词条等级上色：顶级（1）与专属（2）都带等级标记
    await expect(page.locator('.gacha-trait[data-level="1"]').first()).toBeVisible();
    await expect(page.locator('.gacha-trait[data-level="2"]').first()).toBeVisible();
    await page.locator('.gacha-favorite').first().click();
    await expect(page.locator('.gacha-favorite[aria-pressed="true"]')).toHaveCount(1);
    await page.getByLabel('只看心腹').check();
    await expect(page.locator('.gacha-binder-item')).toHaveCount(1);
    await expect(page.locator('.gacha-binder-head')).toContainText('心腹');

    await page.getByRole('button', { name: '里程', exact: true }).click();
    await expect(page.getByRole('heading', { name: '里程', level: 2 })).toBeVisible();
    await expect(page.locator('.gacha-trophy-grid')).toBeVisible();
    // 稀有度轨道的等级字按稀有度上色
    await expect(page.locator('.gacha-trophy__rarity[data-rarity="UR"]')).toHaveText('奇');

    await page.getByRole('button', { name: '记录', exact: true }).click();
    await expect(page.getByRole('heading', { name: '记录', exact: true })).toBeVisible();
    await expect(page.locator('.gacha-history li').first()).toBeVisible();

    await page.reload();
    await expect(page.locator('.gacha-header__stats')).toContainText('已收集', { timeout: 10_000 });
    await expect(page.locator('.gacha-header__stats')).not.toContainText('已收集 0');
    await expect(page.locator('.gacha-level__lv')).not.toHaveText('霸府等级 1');
});
