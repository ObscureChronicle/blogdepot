import { useCallback, useState } from 'react';

// 页签切换会卸载视图组件；筛选条件放在模块级缓存里，切回来时仍然保留，刷新页面后重置
const cache = new Map<string, unknown>();

/** 跨页签保留的组件状态 */
export function useStickyState<T>(key: string, initial: T): [T, (next: T) => void] {
    const [value, setValue] = useState<T>(() => (cache.has(key) ? (cache.get(key) as T) : initial));
    const update = useCallback(
        (next: T) => {
            cache.set(key, next);
            setValue(next);
        },
        [key]
    );
    return [value, update];
}
