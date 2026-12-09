import { useEffect, useState } from 'react';

/** 按固定间隔返回当前时间戳；只在需要倒计时的组件里使用，避免整棵抽卡组件树跟着时钟重渲染 */
export function useNow(intervalMs = 1000): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
        return () => window.clearInterval(timer);
    }, [intervalMs]);

    return now;
}
