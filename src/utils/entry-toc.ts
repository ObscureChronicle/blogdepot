// 词条页章节目录：由页面上的 h2、h3（及带 data-toc-title 的元素）生成目录树与锚点 id。
// 只做纯数据处理，读写 DOM 在 EntryToc.astro 的脚本里。

export type TocHeading = {
    text: string;
    /** group：版本标题（本传 / 联动 / 星命诀）；section：普通章节标题 */
    kind: 'group' | 'section';
    /** 标题上已有的 id，有就沿用 */
    id?: string;
    /** 标题级别：2 = h2（默认），3 = h3，4 = h4 */
    level?: 2 | 3 | 4;
};

export type TocEntry = {
    id: string;
    text: string;
    children: TocEntry[];
};

export type Toc = {
    items: TocEntry[];
    /** 与输入一一对应的 id，供脚本写回标题元素 */
    ids: string[];
};

// 字母、数字（含汉字）以外的字符一律换成「-」，避免 URL 片段里出现空格、冒号等
const toSlug = (text: string) =>
    text
        .trim()
        .replace(/[^\p{L}\p{N}_-]+/gu, '-')
        .replace(/^-+|-+$/g, '') || 'section';

/**
 * 把按页面顺序排列的标题整理成目录。
 * 版本标题之后的章节都归到该版本下面，id 加版本前缀（如「星命诀-说明」），
 * 这样不同版本里同名的小节也有各自的锚点；仍然重名时追加 -2、-3。
 * 三级条目（level 3）不参与上面的版本分组，一律挂在前面最近的 h2 条目下；
 * 四级条目（level 4）挂在最近的 h3 条目下，否则回退到最近的 h2。前面没有对应标题时放在最外层。
 */
export function buildToc(headings: TocHeading[]): Toc {
    const used = new Set<string>();
    const unique = (base: string) => {
        let id = base;
        for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
        used.add(id);
        return id;
    };

    // 先登记已有 id，生成的 id 不能和它们撞车
    for (const heading of headings) if (heading.id) used.add(heading.id);

    const items: TocEntry[] = [];
    const ids: string[] = [];
    let group: TocEntry | null = null;
    let lastH2: TocEntry | null = null;
    let lastH3: TocEntry | null = null;

    for (const heading of headings) {
        const text = heading.text.replace(/\s+/g, ' ').trim();

        if (heading.level === 4) {
            const parent = lastH3 ?? lastH2;
            const id = heading.id ?? unique((parent ? `${parent.id}-` : '') + toSlug(text));
            const entry: TocEntry = { id, text, children: [] };
            ids.push(id);
            (parent ? parent.children : items).push(entry);
            continue;
        }

        if (heading.level === 3) {
            const id = heading.id ?? unique((lastH2 ? `${toSlug(lastH2.text)}-` : '') + toSlug(text));
            const entry: TocEntry = { id, text, children: [] };
            ids.push(id);
            (lastH2 ? lastH2.children : items).push(entry);
            lastH3 = entry;
            continue;
        }

        lastH3 = null;
        const prefix = heading.kind === 'section' && group ? `${toSlug(group.text)}-` : '';
        const id = heading.id ?? unique(prefix + toSlug(text));
        const entry: TocEntry = { id, text, children: [] };
        ids.push(id);
        lastH2 = entry;

        if (heading.kind === 'group') {
            group = entry;
            items.push(entry);
        } else if (group) {
            group.children.push(entry);
        } else {
            items.push(entry);
        }
    }

    return { items, ids };
}
