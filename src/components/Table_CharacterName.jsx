import { NAME_LANGS, normalizeOtherNames } from '../utils/character-names.ts';

const ROWS = [
    { key: 'name', label: '名/Name' },
    { key: 'namePronunciation', label: '拼音/注音/読み方/Wade–Giles' },
    { key: 'styledName', label: '字/Styled Name' },
    { key: 'styledNamePronunciation', label: '拼音/注音/読み方/Wade–Giles' }
];

export default function CharacterNameTable({ data }) {
    // other 可以是单个对象或数组，一个别称一行；四种语言都空的项不显示，一项都没有时整行不出现
    const others = normalizeOtherNames(data?.other);

    // 样式见 global.css 的 .wiki-table；多列表格在手机上放在自身容器里横向滚动。
    // 多个别称时「其它」表头用 rowSpan 合并，.merge-start / .merge-cont 让合并格与各行联动高亮
    return (
        <div className="mt-2 overflow-x-auto">
            <table className="wiki-table wiki-table--matrix wiki-table--hover not-prose">
                <thead>
                    <tr>
                        <th scope="col">类别/類別/Type</th>
                        <th scope="col">简化字</th>
                        <th scope="col">繁體字</th>
                        <th scope="col">日本語</th>
                        <th scope="col">English</th>
                    </tr>
                </thead>
                <tbody>
                    {ROWS.map(({ key, label }) => (
                        <tr key={key}>
                            <th scope="row">{label}</th>
                            {NAME_LANGS.map((lang) => (
                                <td key={lang}>{data?.[key]?.[lang] ?? ''}</td>
                            ))}
                        </tr>
                    ))}
                    {others.map((other, i) => (
                        <tr key={`other-${i}`} className={others.length > 1 ? (i === 0 ? 'merge-start' : 'merge-cont') : undefined}>
                            {i === 0 && (
                                <th scope="row" rowSpan={others.length > 1 ? others.length : undefined} className={others.length > 1 ? 'merge-cell' : undefined}>
                                    其它/Other
                                </th>
                            )}
                            {NAME_LANGS.map((lang) => (
                                <td key={lang}>
                                    {lang === 'simplified' && other.label ? <span className="jiazhu">{`〔${other.label}〕`}</span> : null}
                                    {other[lang] ?? ''}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
