// src/components/createfuture/CreateApp.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Post } from './types';
import {
    MAX_POSTS,
    PUB_DATE_RE,
    buildFrontmatter,
    copyText,
    downloadExport,
    loadPosts,
    localDateTime,
    makeId,
    savePosts,
    validateImport,
} from './lib';
import TopBar from './TopBar';
import PostList from './PostList';
import EditorPane from './EditorPane';

const PreviewPane = React.lazy(() => import('./PreviewPane'));

function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(() =>
        typeof window !== 'undefined' ? window.matchMedia(query).matches : false
    );
    useEffect(() => {
        const mq = window.matchMedia(query);
        const onChange = () => setMatches(mq.matches);
        onChange();
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, [query]);
    return matches;
}

interface BoundaryProps {
    body: string;
    children: React.ReactNode;
}

class PreviewErrorBoundary extends React.Component<BoundaryProps, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidUpdate(prev: BoundaryProps) {
        if (this.state.failed && prev.body !== this.props.body) {
            this.setState({ failed: false });
        }
    }

    render() {
        if (this.state.failed) {
            return <pre className="cms-preview-fallback">{this.props.body}</pre>;
        }
        return this.props.children;
    }
}

type CopyState = 'idle' | 'copied' | 'failed';

export default function CreateApp() {
    const [ready, setReady] = useState(false);
    const [initError, setInitError] = useState<string | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [draft, setDraft] = useState<Post | null>(null);
    const [dirty, setDirty] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [copyState, setCopyState] = useState<CopyState>('idle');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [tab, setTab] = useState<'edit' | 'preview'>('edit');

    const toastTimer = useRef<number | undefined>(undefined);
    const copyTimer = useRef<number | undefined>(undefined);

    const isDesktop = useMediaQuery('(min-width: 1100px)');

    // 初始化
    useEffect(() => {
        try {
            const loaded = loadPosts();
            const sorted = [...loaded].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
            setPosts(sorted);
            if (sorted.length > 0) {
                setCurrentId(sorted[0].id);
                setDraft(sorted[0]);
            }
        } catch (e) {
            setInitError((e as Error).message);
        } finally {
            setReady(true);
            document.getElementById('cms-placeholder')?.remove();
        }
    }, []);

    // dirty 时拦截刷新 / 关闭
    useEffect(() => {
        if (!dirty) return;
        const handler = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [dirty]);

    // toast 自动消失
    useEffect(() => {
        if (!toast) return;
        window.clearTimeout(toastTimer.current);
        toastTimer.current = window.setTimeout(() => setToast(null), 2200);
        return () => window.clearTimeout(toastTimer.current);
    }, [toast]);

    // 复制状态复位
    useEffect(() => {
        if (copyState === 'idle') return;
        window.clearTimeout(copyTimer.current);
        copyTimer.current = window.setTimeout(() => setCopyState('idle'), 1600);
        return () => window.clearTimeout(copyTimer.current);
    }, [copyState]);

    const showToast = useCallback((msg: string) => setToast(msg), []);

    const updateDraft = useCallback((patch: Partial<Post>) => {
        setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
        setDirty(true);
    }, []);

    const handleSelect = useCallback(
        (id: string) => {
            if (id === currentId) {
                setDrawerOpen(false);
                return;
            }
            if (dirty && !window.confirm('当前文章有未保存的修改，确定放弃？')) return;
            const target = posts.find((p) => p.id === id) ?? null;
            setCurrentId(id);
            setDraft(target);
            setDirty(false);
            setDrawerOpen(false);
        },
        [currentId, dirty, posts]
    );

    const handleCreate = useCallback(() => {
        if (posts.length >= MAX_POSTS) {
            showToast(`最多 ${MAX_POSTS} 篇文章`);
            return;
        }
        if (dirty && !window.confirm('当前文章有未保存的修改，确定放弃？')) return;

        const now = new Date();
        const post: Post = {
            id: makeId(),
            title: '',
            description: '',
            pubDate: localDateTime(now),
            tags: [],
            body: '',
            updatedAt: now.toISOString(),
        };
        const next = [...posts, post];
        try {
            savePosts(next);
        } catch (e) {
            showToast((e as Error).message);
            return;
        }
        setPosts(next);
        setCurrentId(post.id);
        setDraft(post);
        setDirty(false);
        setDrawerOpen(false);
        setTab('edit');
    }, [posts, dirty, showToast]);

    const handleDelete = useCallback(
        (id: string) => {
            if (!window.confirm('确定删除这篇文章？此操作不可撤销。')) return;
            const next = posts.filter((p) => p.id !== id);
            try {
                savePosts(next);
            } catch (e) {
                showToast((e as Error).message);
                return;
            }
            setPosts(next);
            if (currentId === id) {
                const sorted = [...next].sort((a, b) =>
                    b.updatedAt.localeCompare(a.updatedAt)
                );
                const first = sorted[0] ?? null;
                setCurrentId(first?.id ?? null);
                setDraft(first);
                setDirty(false);
            }
            showToast('已删除');
        },
        [posts, currentId, showToast]
    );

    const handleSave = useCallback(() => {
        if (!draft) return;
        if (!draft.title.trim()) {
            showToast('标题不能为空');
            return;
        }
        if (!PUB_DATE_RE.test(draft.pubDate)) {
            showToast('发布时间格式应为 YYYY-MM-DDTHH:mm:ss');
            return;
        }
        const updated: Post = { ...draft, updatedAt: new Date().toISOString() };
        const next = posts.map((p) => (p.id === updated.id ? updated : p));
        try {
            savePosts(next);
        } catch (e) {
            showToast((e as Error).message);
            return;
        }
        setPosts(next);
        setDraft(updated);
        setDirty(false);
        showToast('已保存');
    }, [draft, posts, showToast]);

    const handleCopy = useCallback(async () => {
        if (!draft) return;
        const text = buildFrontmatter(draft);
        const ok = await copyText(text);
        setCopyState(ok ? 'copied' : 'failed');
        if (!ok) showToast('复制失败，请手动选择文章内容复制');
    }, [draft, showToast]);

    const handleExport = useCallback(() => {
        if (posts.length === 0) {
            showToast('没有可导出的文章');
            return;
        }
        downloadExport(posts);
        showToast('已导出');
    }, [posts, showToast]);

    const handleImport = useCallback(
        async (file: File) => {
            let text: string;
            try {
                text = await file.text();
            } catch {
                showToast('读取文件失败');
                return;
            }

            let parsed: unknown;
            try {
                parsed = JSON.parse(text);
            } catch {
                showToast('JSON 解析失败');
                return;
            }

            let imported: Post[];
            try {
                imported = validateImport(parsed);
            } catch (e) {
                showToast('导入失败：' + (e as Error).message);
                return;
            }

            if (!window.confirm(`将用 ${imported.length} 篇文章覆盖当前数据，确定？`)) return;

            try {
                savePosts(imported);
            } catch (e) {
                showToast('导入失败：' + (e as Error).message);
                return;
            }

            const sorted = [...imported].sort((a, b) =>
                b.updatedAt.localeCompare(a.updatedAt)
            );
            setPosts(sorted);
            const first = sorted[0] ?? null;
            setCurrentId(first?.id ?? null);
            setDraft(first);
            setDirty(false);
            setDrawerOpen(false);
            showToast('导入成功');
        },
        [showToast]
    );

    if (!ready) {
        return (
            <div className="cms-root">
                <div className="cms-loading">加载中…</div>
            </div>
        );
    }

    if (initError) {
        return (
            <div className="cms-root">
                <div className="cms-error">
                    <h1>无法初始化离线 CMS</h1>
                    <p>{initError}</p>
                    <p className="cms-hint">
                        请检查浏览器是否禁用了本地存储（如隐私模式），或清除损坏的 localStorage 数据后刷新。
                    </p>
                </div>
            </div>
        );
    }

    const showEditor = isDesktop || tab === 'edit';
    const showPreview = isDesktop || tab === 'preview';

    return (
        <div className="cms-root">
            <TopBar
                dirty={dirty}
                hasPosts={!!draft}
                copyState={copyState}
                onSave={handleSave}
                onCopy={handleCopy}
                onOpenList={() => setDrawerOpen(true)}
                onExport={handleExport}
                onImport={handleImport}
            />

            <div className="cms-body">
                <aside className="cms-sidebar">
                    <PostList
                        posts={posts}
                        currentId={currentId}
                        onSelect={handleSelect}
                        onCreate={handleCreate}
                        onDelete={handleDelete}
                    />
                </aside>

                <main className="cms-main">
                    {!draft ? (
                        <div className="cms-empty">
                            <h2>还没有文章</h2>
                            <p>新建第一篇文章开始写作，最多 {MAX_POSTS} 篇。</p>
                            <button type="button" className="cms-btn cms-btn-primary" onClick={handleCreate}>
                                新建文章
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="cms-tabs" role="tablist">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === 'edit'}
                                    className={`cms-tab-btn${tab === 'edit' ? ' cms-active' : ''}`}
                                    onClick={() => setTab('edit')}
                                >
                                    编辑
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === 'preview'}
                                    className={`cms-tab-btn${tab === 'preview' ? ' cms-active' : ''}`}
                                    onClick={() => setTab('preview')}
                                >
                                    预览
                                </button>
                            </div>

                            <div className="cms-workspace">
                                {showEditor && (
                                    <section className="cms-editor-col">
                                        <EditorPane draft={draft} onChange={updateDraft} />
                                    </section>
                                )}
                                {showPreview && (
                                    <section className="cms-preview-col">
                                        <React.Suspense
                                            fallback={<div className="cms-preview-skeleton">预览加载中…</div>}
                                        >
                                            <PreviewErrorBoundary body={draft.body}>
                                                <PreviewPane body={draft.body} />
                                            </PreviewErrorBoundary>
                                        </React.Suspense>
                                    </section>
                                )}
                            </div>
                        </>
                    )}
                </main>
            </div>

            {drawerOpen && (
                <div className="cms-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
                    <div className="cms-drawer" onClick={(e) => e.stopPropagation()}>
                        <div className="cms-drawer-head">
                            <span>文章列表</span>
                            <button
                                type="button"
                                className="cms-btn cms-btn-sm"
                                onClick={() => setDrawerOpen(false)}
                            >
                                关闭
                            </button>
                        </div>
                        <PostList
                            posts={posts}
                            currentId={currentId}
                            onSelect={handleSelect}
                            onCreate={handleCreate}
                            onDelete={handleDelete}
                        />
                        <div className="cms-drawer-foot">
                            <button
                                type="button"
                                className="cms-btn"
                                onClick={handleExport}
                                disabled={posts.length === 0}
                            >
                                导出全部
                            </button>
                            <label className="cms-btn">
                                导入
                                <input
                                    type="file"
                                    accept="application/json,.json"
                                    hidden
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleImport(f);
                                        e.target.value = '';
                                    }}
                                />
                            </label>
                        </div>
                    </div>
                </div>
            )}

            {toast && <div className="cms-toast">{toast}</div>}
        </div>
    );
}