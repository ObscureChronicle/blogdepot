import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface GachaModalProps {
    /** 对话框的无障碍名称 */
    label: string;
    /** 追加在 .gacha-modal__panel 上的类名，如 gacha-help、gacha-levelup */
    className?: string;
    onClose: () => void;
    children: ReactNode;
}

// 弹窗可能叠加（如卡牌详情上弹出升级提示）：Esc 只关最上层，滚动锁在最后一个弹窗关闭时才解除
const openModals: symbol[] = [];
let savedOverflow = '';

/** 抽卡页弹窗的公共外壳：遮罩点击与 Esc 关闭、锁定页面滚动、关闭后把焦点还给打开前的元素 */
export default function GachaModal({ label, className, onClose, children }: GachaModalProps) {
    // 在渲染阶段记下打开前的焦点：子元素的 autoFocus 会在 effect 之前抢走焦点
    const [previousFocus] = useState(() => document.activeElement);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const id = Symbol('gacha-modal');
        if (openModals.length === 0) {
            savedOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
        }
        openModals.push(id);

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || openModals[openModals.length - 1] !== id) return;
            onCloseRef.current();
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            openModals.splice(openModals.indexOf(id), 1);
            if (openModals.length === 0) document.body.style.overflow = savedOverflow;
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
        };
    }, [previousFocus]);

    return (
        <div
            className="gacha-modal"
            role="presentation"
            onMouseDown={(event) => {
                // 只响应直接按在遮罩上的点击，避免在面板内拖选文字后松手在遮罩上时误关；
                // 阻止默认的聚焦行为，否则弹窗卸载后浏览器会把焦点移到 body，覆盖掉归还给触发按钮的焦点
                if (event.target !== event.currentTarget) return;
                event.preventDefault();
                onClose();
            }}
        >
            <div className={['gacha-modal__panel', className].filter(Boolean).join(' ')} role="dialog" aria-modal="true" aria-label={label}>
                {children}
            </div>
        </div>
    );
}
