// src/components/createfuture/TopBar.tsx
import { useRef } from 'react';

interface TopBarProps {
    dirty: boolean;
    hasPosts: boolean;
    copyState: 'idle' | 'copied' | 'failed';
    onSave: () => void;
    onCopy: () => void;
    onOpenList: () => void;
    onExport: () => void;
    onImport: (file: File) => void;
}

export default function TopBar({
                                   dirty,
                                   hasPosts,
                                   copyState,
                                   onSave,
                                   onCopy,
                                   onOpenList,
                                   onExport,
                                   onImport,
                               }: TopBarProps) {
    const fileRef = useRef<HTMLInputElement>(null);

    return (
        <header className="cms-topbar">
            <button
                type="button"
                className="cms-btn cms-menu-btn"
                onClick={onOpenList}
                aria-label="打开文章列表"
            >
                ☰
            </button>

            <span className="cms-topbar-title">离线 CMS</span>

            <button
                type="button"
                className={`cms-btn cms-btn-primary cms-btn-save${dirty ? ' cms-dirty' : ''}`}
                onClick={onSave}
                disabled={!hasPosts}
            >
                {dirty ? '保存 *' : '保存'}
            </button>

            <button type="button" className="cms-btn" onClick={onCopy} disabled={!hasPosts}>
                {copyState === 'copied' ? '已复制' : copyState === 'failed' ? '复制失败' : '复制'}
            </button>

            <span className="cms-topbar-spacer" />

            <button
                type="button"
                className="cms-btn cms-desktop-only"
                onClick={onExport}
                disabled={!hasPosts}
            >
                导出
            </button>
            <button
                type="button"
                className="cms-btn cms-desktop-only"
                onClick={() => fileRef.current?.click()}
            >
                导入
            </button>
            <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImport(f);
                    e.target.value = '';
                }}
            />
        </header>
    );
}