// src/components/createfuture/PreviewPane.tsx
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import css from 'highlight.js/lib/languages/css';
import xml from 'highlight.js/lib/languages/xml';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import markdown from 'highlight.js/lib/languages/markdown';
import yaml from 'highlight.js/lib/languages/yaml';

const languages = { javascript, typescript, css, xml, json, bash, markdown, yaml };

const aliases: Record<string, string[]> = {
    javascript: ['js', 'jsx'],
    typescript: ['ts', 'tsx'],
    xml: ['html', 'xhtml', 'svg'],
    bash: ['sh', 'shell'],
    markdown: ['md'],
    yaml: ['yml'],
};

// 按需注册到 hljs core
for (const [name, def] of Object.entries(languages)) {
    hljs.registerLanguage(name, def);
}

interface PreviewPaneProps {
    body: string;
}

export default function PreviewPane({ body }: PreviewPaneProps) {
    const [debounced, setDebounced] = useState(body);

    useEffect(() => {
        const t = window.setTimeout(() => setDebounced(body), 120);
        return () => window.clearTimeout(t);
    }, [body]);

    return (
        <article className="cms-preview">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[
                    [rehypeHighlight, { languages, aliases, subset: Object.keys(languages) }],
                ]}
            >
                {debounced}
            </ReactMarkdown>
        </article>
    );
}