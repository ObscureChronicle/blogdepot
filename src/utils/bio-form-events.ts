// 人物页本传形态切换的页面事件：能力区（React island）与军略成长的路线按钮（普通 <script>）靠它联动。
// 两边分属 React 与 Astro 脚本，用 document 上的 CustomEvent 通信，detail 都是 { index: 形态下标 }。

/** 能力区的形态按钮被用户切换后发出 */
export const FORM_CHANGE_EVENT = 'bio-form:change';
/** 请求能力区切换到某个形态（如点了路线按钮） */
export const FORM_SELECT_EVENT = 'bio-form:select';

export type FormEventDetail = { index: number };
