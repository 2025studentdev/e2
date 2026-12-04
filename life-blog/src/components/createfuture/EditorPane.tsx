// src/components/createfuture/EditorPane.tsx
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Post } from './types';
import { localDateTime, normalizeTags } from './lib';

interface EditorPaneProps {
    draft: Post;
    onChange: (patch: Partial<Post>) => void;
}

export default function EditorPane({ draft, onChange }: EditorPaneProps) {
    const [tagInput, setTagInput] = useState('');

    function addTag() {
        const value = tagInput.trim();
        if (!value) return;
        onChange({ tags: normalizeTags([...draft.tags, value]) });
        setTagInput('');
    }

    function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTag();
        } else if (e.key === 'Backspace' && !tagInput && draft.tags.length > 0) {
            onChange({ tags: draft.tags.slice(0, -1) });
        }
    }

    return (
        <div className="cms-editor">
            <div className="cms-field">
                <label className="cms-label" htmlFor="cms-title">
                    标题 <span className="cms-req">*</span>
                </label>
                <input
                    id="cms-title"
                    className="cms-input"
                    value={draft.title}
                    onChange={(e) => onChange({ title: e.target.value })}
                    placeholder="文章标题"
                />
            </div>

            <div className="cms-field">
                <label className="cms-label" htmlFor="cms-desc">
                    描述
                </label>
                <input
                    id="cms-desc"
                    className="cms-input"
                    value={draft.description}
                    onChange={(e) => onChange({ description: e.target.value })}
                    placeholder="可选"
                />
            </div>

            <div className="cms-field">
                <label className="cms-label" htmlFor="cms-pubdate">
                    发布时间
                </label>
                <div className="cms-row">
                    <input
                        id="cms-pubdate"
                        className="cms-input cms-mono"
                        value={draft.pubDate}
                        onChange={(e) => onChange({ pubDate: e.target.value })}
                        placeholder="YYYY-MM-DDTHH:mm:ss"
                        spellCheck={false}
                    />
                    <button
                        type="button"
                        className="cms-btn cms-btn-sm"
                        onClick={() => onChange({ pubDate: localDateTime() })}
                    >
                        现在
                    </button>
                </div>
            </div>

            <div className="cms-field">
                <span className="cms-label">标签</span>
                <div className="cms-tags">
                    {draft.tags.map((tag) => (
                        <span key={tag} className="cms-tag">
              {tag}
                            <button
                                type="button"
                                className="cms-tag-del"
                                onClick={() => onChange({ tags: draft.tags.filter((t) => t !== tag) })}
                                aria-label={`删除标签 ${tag}`}
                            >
                ×
              </button>
            </span>
                    ))}
                    <input
                        className="cms-tag-input"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleTagKeyDown}
                        placeholder={draft.tags.length ? '' : '回车添加标签'}
                    />
                </div>
            </div>

            <div className="cms-field cms-field-body">
                <label className="cms-label" htmlFor="cms-body">
                    正文
                </label>
                <textarea
                    id="cms-body"
                    className="cms-textarea cms-mono"
                    value={draft.body}
                    onChange={(e) => onChange({ body: e.target.value })}
                    placeholder="Markdown 正文…"
                    spellCheck={false}
                />
            </div>
        </div>
    );
}