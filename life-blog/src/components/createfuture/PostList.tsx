// src/components/createfuture/PostList.tsx
import type { Post } from './types';
import { MAX_POSTS, formatUpdated } from './lib';

interface PostListProps {
    posts: Post[];
    currentId: string | null;
    onSelect: (id: string) => void;
    onCreate: () => void;
    onDelete: (id: string) => void;
}

export default function PostList({
                                     posts,
                                     currentId,
                                     onSelect,
                                     onCreate,
                                     onDelete,
                                 }: PostListProps) {
    const sorted = [...posts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const full = posts.length >= MAX_POSTS;

    return (
        <div className="cms-post-list">
            <div className="cms-post-list-head">
        <span>
          文章 {posts.length}/{MAX_POSTS}
        </span>
                <button
                    type="button"
                    className="cms-btn cms-btn-sm"
                    onClick={onCreate}
                    disabled={full}
                    title={full ? `最多 ${MAX_POSTS} 篇文章` : '新建文章'}
                >
                    新建
                </button>
            </div>

            {sorted.length === 0 ? (
                <p className="cms-post-empty">暂无文章</p>
            ) : (
                <ul className="cms-post-items">
                    {sorted.map((p) => (
                        <li
                            key={p.id}
                            className={`cms-post-item${p.id === currentId ? ' cms-active' : ''}`}
                        >
                            <button type="button" className="cms-post-link" onClick={() => onSelect(p.id)}>
                                <span className="cms-post-title">{p.title.trim() || '无标题'}</span>
                                <span className="cms-post-time">{formatUpdated(p.updatedAt)}</span>
                            </button>
                            <button
                                type="button"
                                className="cms-post-del"
                                onClick={() => onDelete(p.id)}
                                aria-label="删除文章"
                                title="删除"
                            >
                                ×
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}