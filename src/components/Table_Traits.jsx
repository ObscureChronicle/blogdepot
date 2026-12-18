import { traitPresentation, traitStyleObject } from '../utils/trait-style';
import { sortTraits } from '../utils/trait-sort';

export default function FiveStringTable({ data = [], traitLevels = {} }) {
    // 先按地域 → 顶级 → 专属 → 一般 → 负面排序（同档保持原顺序），再过滤空值、最多取五个
    const tableData = sortTraits(
        data.filter(val => val !== undefined && val !== null && val !== ''),
        traitLevels
    ).slice(0, 5);

    // 行标题（可自定义）
    const TableTitle = '特质';
    const rowTitles = ['地域', '个人', '个人', '个人', '个人'];

    // 添加地域特质的链接
    const regionTraitLink = '/projects/trait/00_trait/#regional';
    const personalTraitLink = '/projects/trait/00_trait/#personal';

    // 特质颜色、发光与词条链接的判定统一在 trait-style（与服务端表格共用）；表格样式见 global.css 的 .wiki-table
    return (
        <div className="mt-2 w-full min-w-[280px] max-w-md">
            <table className="wiki-table wiki-table--hover not-prose">
                <tbody>
                    <tr>
                        <th scope="rowgroup" colSpan={2}>
                            {TableTitle}
                        </th>
                    </tr>
                    {tableData.map((value, index) => {
                        const presentation = traitPresentation(value, traitLevels);
                        // 地域特性按 trait-meta 的 region 判断，不依赖排在第几行
                        // 无配色时必须显式继承正文色：.wiki a 会盖掉文字颜色（global.css），否则普通特性会显示成链接色
                        const textStyle = traitStyleObject(presentation) ?? { color: 'inherit' };

                        return (
                            <tr key={index}>
                                <th scope="row" className="w-1/3">
                                    {/* 地域特性链到地域表，其余链到个人特性表 */}
                                    {presentation.regional ? (
                                        <a href={regionTraitLink}>
                                            {rowTitles[0]}
                                        </a>
                                    ) : (
                                        <a href={personalTraitLink}>
                                            {rowTitles[1]}
                                        </a>
                                    )}
                                </th>
                                <td className="font-medium">
                                    {presentation.href ? (
                                        <a href={presentation.href} className="hover:underline" style={textStyle}>
                                            {value}
                                        </a>
                                    ) : (
                                        <span style={textStyle}>{value}</span>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {/* 无数据提示 */}
            {tableData.length === 0 && (
                <div className="px-2 py-4 text-center italic opacity-60">
                    暂无特质数据
                </div>
            )}
        </div>
    );
}
