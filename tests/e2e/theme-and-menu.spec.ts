import { expect, test } from '@playwright/test';
import { onlyOn } from './helpers';

test.describe('主题切换', () => {
    test('点击切换按钮会给 <html> 加/去 dark class', async ({ page }) => {
        await page.goto('/');
        const html = page.locator('html');
        const wasDark = (await html.getAttribute('class'))?.includes('dark') ?? false;

        await page.click('#theme-toggle');
        await expect(html).toHaveClass(wasDark ? /^((?!dark).)*$/ : /dark/);
    });

    test('切换后刷新页面，深色模式状态会保留（localStorage 持久化）', async ({ page }) => {
        await page.goto('/');
        const html = page.locator('html');
        const wasDark = (await html.getAttribute('class'))?.includes('dark') ?? false;

        await page.click('#theme-toggle');
        const isDarkAfterClick = (await html.getAttribute('class'))?.includes('dark') ?? false;
        expect(isDarkAfterClick).toBe(!wasDark);

        await page.reload();
        const isDarkAfterReload = (await page.locator('html').getAttribute('class'))?.includes('dark') ?? false;
        expect(isDarkAfterReload).toBe(isDarkAfterClick);
    });
});

test.describe('系统字体开关', () => {
    test('开启后刷新与站内换页都保留，且不再加载汇文字体', async ({ page }) => {
        await page.goto('/');
        const html = page.locator('html');
        const button = page.locator('[data-font-toggle]');
        await expect(button).toHaveAttribute('aria-pressed', 'false');

        await button.click();
        await expect(html).toHaveClass(/font-system/);
        await expect(button).toHaveAttribute('aria-pressed', 'true');

        await page.reload();
        await expect(html).toHaveClass(/font-system/);
        await page.evaluate(() => document.fonts.ready);
        const loadedHuiwen = await page.evaluate(() => [...document.fonts].filter((f) => f.family.includes('Huiwen') && f.status !== 'unloaded').length);
        expect(loadedHuiwen).toBe(0);

        await page.locator('#menu-items a[href="/blog/"]').evaluate((a: HTMLAnchorElement) => a.click());
        await page.waitForURL('**/blog/');
        await expect(html).toHaveClass(/font-system/);
        await expect(page.locator('[data-font-toggle]')).toHaveAttribute('aria-pressed', 'true');

        await page.locator('[data-font-toggle]').click();
        await expect(html).not.toHaveClass(/font-system/);
    });
});

test.describe('移动端导航菜单', () => {
    test('点击展开按钮会打开菜单，再点一次会关闭', async ({ page }) => {
        onlyOn('mobile', '菜单展开按钮 md:hidden，只在窄视口下可见');

        await page.goto('/');
        const toggle = page.locator('.menu-toggle');
        const menu = page.locator('.menu');

        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(menu).not.toHaveClass(/is-visible/);

        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(menu).toHaveClass(/is-visible/);

        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(menu).not.toHaveClass(/is-visible/);
    });
});

test.describe('导航断点', () => {
    // 回归：菜单曾在 ≤960px 隐藏、汉堡按钮却在 ≥768px 隐藏，768–960px 之间两者都看不到
    test.beforeEach(() => onlyOn('desktop', '只需在一个 project 下按不同视口宽度检查'));

    for (const width of [768, 860]) {
        test(`宽度 ${width}px：直接显示导航链接，不显示汉堡按钮`, async ({ page }) => {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/');
            await expect(page.locator('.menu-toggle')).toBeHidden();
            await expect(page.locator('#menu-items a').first()).toBeVisible();
        });
    }

    test('宽度 767px：显示汉堡按钮，菜单默认收起', async ({ page }) => {
        await page.setViewportSize({ width: 767, height: 800 });
        await page.goto('/');
        await expect(page.locator('.menu-toggle')).toBeVisible();
        await expect(page.locator('#menu-items a').first()).toBeHidden();
    });
});
