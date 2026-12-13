import {
    BASE_GIFT_CAP,
    BASE_GIFT_INTERVAL,
    BASE_GIFT_PACK,
    DAILY_PACK,
    SHELF_INTERVAL,
    SHELF_OFFERS,
    SHELF_PACKS,
    SHELF_WEIGHTS,
    SHOP_PACK_PRICE
} from '../data/gacha-config.ts';
import { dayKey } from './gacha-date.ts';
import { recordBaseSupply, recordDailyClaim, recordShelfClaim } from './gacha-stats.ts';
import type { GachaSave, PackKey, TimersState } from './gacha-types.ts';

/** 把毫秒格式化成「X 分 Y 秒」，用于倒计时 */
export function formatDuration(ms: number): string {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return minutes > 0 ? `${minutes} 分 ${String(seconds).padStart(2, '0')} 秒` : `${seconds} 秒`;
}

/** 把举孝廉计时推进到最近的整周期，保留不足一个周期的余量 */
export function advanceBaseClock(timers: TimersState, now: number): TimersState {
    if (timers.baseAt > now) return timers;
    const elapsed = Math.floor((now - timers.baseAt) / BASE_GIFT_INTERVAL);
    if (elapsed <= 0) return timers;
    return { ...timers, baseAt: timers.baseAt + elapsed * BASE_GIFT_INTERVAL };
}

export interface BaseSupplyState {
    held: number;
    cap: number;
    pending: number;
    /** 距离下一次累积完成还有多少毫秒；已满时为 0 */
    nextIn: number;
    full: boolean;
}

/** 举孝廉的可领取数量；达到上限后计时暂停，不会继续累积 */
export function baseSupplyState(save: GachaSave, now: number): BaseSupplyState {
    const held = save.packs[BASE_GIFT_PACK] ?? 0;
    const cap = BASE_GIFT_CAP;
    const full = held >= cap;
    if (full) return { held, cap, pending: 0, nextIn: 0, full };

    // 基准晚于当前时间说明本地时钟被回拨：按当前时间起算，避免倒计时被拉成一天以上
    const anchor = Math.min(save.timers.baseAt, now);
    const elapsed = Math.floor((now - anchor) / BASE_GIFT_INTERVAL);
    const pending = Math.min(cap - held, Math.max(0, elapsed));
    const remainder = (now - anchor) % BASE_GIFT_INTERVAL;
    return { held, cap, pending, nextIn: BASE_GIFT_INTERVAL - remainder, full };
}

/**
 * 举孝廉计时基准只由本函数与 claimBaseSupply 改动：
 * 满仓时把基准钳到当前时间，满仓期间不累积、也不留下不足一周期的余量，腾出空位后从这一刻重新计时；
 * 未满仓时基准保持不动，已累积的待领取照常保留。
 */
export function settleBaseSupply(save: GachaSave, now: number): GachaSave {
    const held = save.packs[BASE_GIFT_PACK] ?? 0;
    if (held < BASE_GIFT_CAP) return save;
    // 基准晚于当前时间说明本地时钟被回拨，不跟着往回钳
    if (save.timers.baseAt >= now) return save;
    return { ...save, timers: { ...save.timers, baseAt: now } };
}

export function claimBaseSupply(save: GachaSave, now: number): GachaSave {
    const state = baseSupplyState(save, now);
    if (state.pending <= 0) return save;
    const advanced = advanceBaseClock(save.timers, now);
    return recordBaseSupply(
        {
            ...save,
            packs: { ...save.packs, [BASE_GIFT_PACK]: state.held + state.pending },
            timers: { ...save.timers, baseAt: advanced.baseAt }
        },
        state.pending
    );
}

export interface ShelfState {
    slot: number;
    offers: PackKey[];
    claimed: boolean[];
    /** 距离下次刷新还有多少毫秒 */
    refreshIn: number;
}

/** 当前货架；时间片变化后需要先调用 ensureShelf 生成新的货架 */
export function shelfState(save: GachaSave, now: number): ShelfState {
    const slot = Math.floor(now / SHELF_INTERVAL);
    const sameSlot = save.timers.shelfSlot === slot;
    const offers = sameSlot ? save.timers.shelf : [];
    return {
        slot,
        offers,
        claimed: offers.map((_, index) => sameSlot && save.timers.shelfClaimed.includes(index)),
        refreshIn: (slot + 1) * SHELF_INTERVAL - now
    };
}

/** 按权重抽取 3 个货架包裹，尽量不重复 */
export function rollShelf(rng: () => number = Math.random): PackKey[] {
    const available = [...SHELF_PACKS];
    const picks: PackKey[] = [];
    for (let i = 0; i < SHELF_OFFERS; i++) {
        const candidates = available.length > 0 ? available : SHELF_PACKS;
        const total = candidates.reduce((sum, key) => sum + SHELF_WEIGHTS[key], 0);
        let roll = rng() * total;
        let picked: PackKey = candidates[candidates.length - 1];
        for (const key of candidates) {
            roll -= SHELF_WEIGHTS[key];
            if (roll < 0) {
                picked = key;
                break;
            }
        }
        picks.push(picked);
        const index = available.indexOf(picked);
        if (index >= 0) available.splice(index, 1);
    }
    return picks;
}

/** 时间片变化时刷新货架 */
export function ensureShelf(save: GachaSave, now: number, rng: () => number = Math.random): GachaSave {
    const slot = Math.floor(now / SHELF_INTERVAL);
    if (save.timers.shelfSlot === slot) return save;
    return {
        ...save,
        timers: { ...save.timers, shelfSlot: slot, shelf: rollShelf(rng), shelfClaimed: [] }
    };
}

export function claimShelfOffer(save: GachaSave, index: number, now: number): GachaSave {
    const slot = Math.floor(now / SHELF_INTERVAL);
    if (save.timers.shelfSlot !== slot || save.timers.shelfClaimed.includes(index)) return save;
    const key = save.timers.shelf[index];
    if (!key) return save;
    return recordShelfClaim({
        ...save,
        packs: { ...save.packs, [key]: (save.packs[key] ?? 0) + 1 },
        timers: { ...save.timers, shelfClaimed: [...save.timers.shelfClaimed, index] }
    });
}

export interface DailyState {
    claimed: boolean;
    /** 距离次日零点还有多少毫秒；已领取时有效 */
    nextIn: number;
}

export function dailyState(save: GachaSave, now: number): DailyState {
    const claimed = save.timers.daily === dayKey(now) && save.timers.dailyClaimed;
    if (!claimed) return { claimed: false, nextIn: 0 };
    const tomorrow = new Date(now);
    tomorrow.setHours(24, 0, 0, 0);
    return { claimed: true, nextIn: tomorrow.getTime() - now };
}

export function claimDaily(save: GachaSave, now: number): GachaSave {
    if (dailyState(save, now).claimed) return save;
    return recordDailyClaim({
        ...save,
        packs: { ...save.packs, [DAILY_PACK]: (save.packs[DAILY_PACK] ?? 0) + 1 },
        timers: { ...save.timers, daily: dayKey(now), dailyClaimed: true }
    });
}

export type BuyPackResult = { ok: true; save: GachaSave } | { ok: false; reason: 'jade'; save: GachaSave };

/** 用玉璧购买一个中品（与每日领取的是同一种） */
export function buyPack(save: GachaSave): BuyPackResult {
    if (save.jade < SHOP_PACK_PRICE) return { ok: false, reason: 'jade', save };
    return {
        ok: true,
        save: {
            ...save,
            jade: save.jade - SHOP_PACK_PRICE,
            packs: { ...save.packs, [DAILY_PACK]: (save.packs[DAILY_PACK] ?? 0) + 1 }
        }
    };
}
