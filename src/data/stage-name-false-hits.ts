// 关卡正文人名自动链接的误判名单（src/utils/stage-content.ts 的 linkCharacters）。
// 中文没有词边界，人名会出现在别的词里（「无法正面」里的「法正」）。每条写一段含人名的上下文，
// 正文里落在这段文字内的人名不加链接；上下文尽量写短，但要短到不会误伤真正的人名。
// 新增关卡后运行 `node scripts/review-stage-character-links.ts` 列出所有加了链接的人名与上下文，人工核对。
export const STAGE_NAME_FALSE_HITS: readonly string[] = [
    // 「法正」：无法正面
    '无法正',
    // 「陈到」：这里指刘备身边的同名特殊护卫，不是人物陈到
    '「陈到」保护'
];
