/**
 * 人物「剧中别称」表（Table_CharacterName.jsx）的数据处理。
 *
 * nameTableData.other 可写成单个对象（旧写法）或对象数组，每一项是一个别称，表格里各占一行；
 * label 是可选的别称种类（小字、封号……），显示为简化字格里的夹注前缀。
 */

export const NAME_LANGS = ['simplified', 'traditional', 'japanese', 'english'] as const;
export type NameLang = (typeof NAME_LANGS)[number];

export type NameCell = Partial<Record<NameLang, string>>;
export type OtherName = NameCell & { label?: string };

/** other 一项允许的字段，供 check:content 拦截拼错的字段名 */
export const OTHER_NAME_KEYS: readonly string[] = [...NAME_LANGS, 'label'];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const hasText = (value: unknown) => typeof value === 'string' && value.trim() !== '';

/** 把 other 统一成数组，并去掉四种语言都为空的项（只写了 label 也算空） */
export function normalizeOtherNames(other: unknown): OtherName[] {
    const list = Array.isArray(other) ? other : other === undefined || other === null ? [] : [other];
    return list.filter((item): item is OtherName => isRecord(item) && NAME_LANGS.some((lang) => hasText(item[lang])));
}
