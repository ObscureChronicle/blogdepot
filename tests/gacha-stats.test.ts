import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    effectiveStreak,
    recordBaseSupply,
    recordChestOpen,
    recordDailyClaim,
    recordExchange,
    recordPack,
    recordShelfClaim
} from '../src/utils/gacha-stats.ts';
import { emptySave } from '../src/utils/gacha-storage.ts';
import type { DrawOutcome, GachaCard, Rarity } from '../src/utils/gacha-types.ts';

function card(rarity: Rarity, id: string = rarity): GachaCard {
    return { id, kind: 'character', rarity, name: rarity, href: `/${id}/`, sortKey: id };
}

function outcome(rarity: Rarity, duplicate = false, jadeGained = 0): DrawOutcome {
    return { card: card(rarity), duplicate, jadeGained };
}

function at(day: number, hour = 12): number {
    return new Date(2026, 0, day, hour, 0, 0).getTime();
}

test('recordPack: 包裹、稀有度、历史与玉璧统计', () => {
    const save = emptySave(0);
    const next = recordPack(save, 'base:3', [outcome('N'), outcome('N'), outcome('N')], at(1));
    assert.equal(next.stats.packsOpened, 1);
    assert.equal(next.stats.packCounts['base:3'], 1);
    assert.equal(next.stats.rarityPulls.N, 3);
    assert.equal(next.history[0]?.cardId, 'N');
    assert.equal(next.history.length, 3);
    assert.equal(next.stats.lastPackDay, '2026-01-01');
    assert.equal(next.stats.streak, 1);
});

test('recordPack: 三连、双黄与连续 R+', () => {
    const save = emptySave(0);
    const ten = recordPack(save, 'base:3', [outcome('SR'), outcome('SR'), outcome('N')], at(1));
    assert.equal(ten.stats.tenPulls, 1);
    assert.equal(ten.stats.twin, 1);
    assert.equal(ten.stats.hot, 1);
    assert.equal(ten.stats.hotMax, 1);
    assert.equal(ten.stats.rarityPulls.SR, 2);
    assert.equal(ten.history.length, 3);

    const reset = recordPack(ten, 'base:3', [outcome('N')], at(1));
    assert.equal(reset.stats.hot, 0);
    assert.equal(reset.stats.hotMax, 1);

    const rare = recordPack(reset, 'gold:1', [outcome('SSR')], at(1));
    assert.equal(rare.stats.hot, 1);
    assert.equal(rare.stats.goldPacks, 1);
    assert.equal(rare.stats.hotMax, 1);
});

test('recordPack: 稀有包、时段与连续开包天数', () => {
    const save = emptySave(0);
    const night = recordPack(save, 'rare:3', [outcome('R')], at(1, 2));
    assert.equal(night.stats.rarePacks, 1);
    assert.equal(night.stats.nightPacks, 1);
    assert.equal(night.stats.dawnPacks, 0);

    const dawn = recordPack(night, 'base:3', [outcome('N')], at(1, 6));
    assert.equal(dawn.stats.dawnPacks, 1);
    assert.equal(dawn.stats.streak, 1);

    const nextDay = recordPack(dawn, 'base:3', [outcome('N')], at(2, 12));
    assert.equal(nextDay.stats.streak, 2);

    const gap = recordPack(nextDay, 'base:3', [outcome('N')], at(4, 12));
    assert.equal(gap.stats.streak, 1);
});

test('effectiveStreak: 最后开包不是今天或昨天时视为中断', () => {
    const now = new Date(2026, 0, 10, 12, 0, 0).getTime();
    const stats = (lastPackDay: string, streak: number) => ({ ...emptySave(now).stats, lastPackDay, streak });
    assert.equal(effectiveStreak(stats('2026-01-10', 3), now), 3);
    assert.equal(effectiveStreak(stats('2026-01-09', 3), now), 3);
    assert.equal(effectiveStreak(stats('2026-01-08', 3), now), 0);
    assert.equal(effectiveStreak(stats('', 0), now), 0);
});

test('recordPack: 抽卡记录只保留最近 100 条', () => {
    let save = emptySave(0);
    for (let index = 0; index < 110; index += 1) {
        save = recordPack(save, 'gold:1', [outcome('N', false, 1)], at(1));
    }
    assert.equal(save.history.length, 100);
    assert.equal(save.stats.jadeEarned, 110);
    assert.equal(save.stats.packsOpened, 110);
});

test('领取、清议、兑换计数', () => {
    let save = emptySave(0);
    save = recordBaseSupply(save, 3);
    save = recordChestOpen(save, 2);
    save = recordShelfClaim(save);
    save = recordDailyClaim(save);
    save = recordExchange(save);
    assert.equal(save.stats.giftPacks, 3);
    assert.equal(save.stats.chestsOpened, 2);
    assert.equal(save.stats.shelfClaims, 1);
    assert.equal(save.stats.dailyClaims, 1);
    assert.equal(save.stats.exchanges, 1);
    assert.equal(recordBaseSupply(save, 0), save);
    assert.equal(recordChestOpen(save, 0), save);
});
