/** 本地日期键，用于每日重置与连续开包统计 */
export function dayKey(now: number): string {
    const date = new Date(now);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
