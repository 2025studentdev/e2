// src/components/createfuture/lib.ts
import type { Post } from './types';

export const STORAGE_KEY = 'astro-offline-cms:posts:v1';
export const MAX_POSTS = 5;
export const PUB_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

const pad = (n: number) => String(n).padStart(2, '0');

/** 本地时间 YYYY-MM-DDTHH:mm:ss，无时区后缀 */
export function localDateTime(d: Date = new Date()): string {
    return (
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
        `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    );
}

export function formatUpdated(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function makeId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        try {
            return crypto.randomUUID();
        } catch {
            /* fall through */
        }
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

/** 去空、trim、去重，保序 */
export function normalizeTags(tags: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of tags) {
        const t = raw.trim();
        if (!t || seen.has(t)) continue;
        seen.add(t);
        out.push(t);
    }
    return out;
}

function escapeYamlString(s: string): string {
    return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/** 生成与示例逐字符一致的 frontmatter + 正文 */
export function buildFrontmatter(
    post: Pick<Post, 'title' | 'description' | 'pubDate' | 'tags' | 'body'>
): string {
    const tags = post.tags.map((t) => `"${escapeYamlString(t)}"`).join(', ');
    return [
        '---',
        `title: "${escapeYamlString(post.title)}"`,
        `description: "${escapeYamlString(post.description)}"`,
        `pubDate: ${post.pubDate}`,
        `tags: [${tags}]`,
        '---',
        post.body.trim(),
    ].join('\n');
}

export function loadPosts(): Post[] {
    let raw: string | null;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    } catch {
        throw new Error('浏览器禁止访问 localStorage（可能处于隐私模式）');
    }
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error('数据结构不是数组');
        return parsed as Post[];
    } catch (e) {
        throw new Error('本地数据无法解析：' + (e as Error).message);
    }
}

export function savePosts(posts: Post[]): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch (e) {
        if (
            e instanceof DOMException &&
            (e.name === 'QuotaExceededError' ||
                e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
                e.code === 22)
        ) {
            throw new Error('存储空间不足，请删除部分文章后重试');
        }
        throw new Error('写入本地存储失败：' + (e as Error).message);
    }
}

/** 优先 Clipboard API，降级 execCommand */
export async function copyText(text: string): Promise<boolean> {
    if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof window !== 'undefined' &&
        window.isSecureContext
    ) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            /* fall through */
        }
    }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
}

export function downloadExport(posts: Post[]): void {
    const d = new Date();
    const name = `astro-offline-cms-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`;
    const blob = new Blob([JSON.stringify(posts, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function validateImport(raw: unknown): Post[] {
    if (!Array.isArray(raw)) throw new Error('文件内容必须是 Post 数组');
    if (raw.length > MAX_POSTS) throw new Error(`最多导入 ${MAX_POSTS} 篇文章`);
    const ids = new Set<string>();
    return raw.map((item, i) => {
        const where = `第 ${i + 1} 篇`;
        if (typeof item !== 'object' || item === null) throw new Error(`${where}不是对象`);
        const o = item as Record<string, unknown>;
        if (typeof o.id !== 'string' || !o.id) throw new Error(`${where} id 无效`);
        if (ids.has(o.id)) throw new Error(`${where} id 重复`);
        ids.add(o.id);
        if (typeof o.title !== 'string') throw new Error(`${where} title 无效`);
        if (typeof o.description !== 'string') throw new Error(`${where} description 无效`);
        if (typeof o.pubDate !== 'string' || !PUB_DATE_RE.test(o.pubDate))
            throw new Error(`${where} pubDate 格式无效`);
        if (!Array.isArray(o.tags) || !o.tags.every((t) => typeof t === 'string'))
            throw new Error(`${where} tags 无效`);
        if (typeof o.body !== 'string') throw new Error(`${where} body 无效`);
        if (typeof o.updatedAt !== 'string') throw new Error(`${where} updatedAt 无效`);
        return {
            id: o.id,
            title: o.title,
            description: o.description,
            pubDate: o.pubDate,
            tags: o.tags as string[],
            body: o.body,
            updatedAt: o.updatedAt,
        };
    });
}