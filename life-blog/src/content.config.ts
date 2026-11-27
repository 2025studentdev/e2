import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 标签预处理：兼容 Hexo 格式（字符串/数组/单标签），默认填充"生活"
const processTags = (val: unknown) => {
    if (!val) return ['生活'];

    // Hexo 常见：逗号分隔字符串
    if (typeof val === 'string') {
        const arr = val.split(',').map(s => s.trim()).filter(Boolean);
        return arr.length > 0 ? arr : ['生活'];
    }

    // 数组格式（Astro 标准或 Hexo 数组）
    if (Array.isArray(val)) {
        const cleaned = [...new Set(
            val.map(String).map(s => s.trim()).filter(Boolean)
        )];
        return cleaned.length > 0 ? cleaned : ['生活'];
    }

    return ['生活'];
};

const blog = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
    schema: z.object({
        title: z.string(),
        description: z.string().optional(),

        // 日期字段：Hexo 使用 date，Astro 使用 pubDate
        // 先定义为 optional，在 transform 中统一处理
        pubDate: z.coerce.date().optional(),
        date: z.coerce.date().optional(), // Hexo 兼容字段

        updatedDate: z.coerce.date().optional(),
        updated: z.coerce.date().optional(), // Hexo 兼容字段

        // 标签：使用 z.preprocess 处理格式转换和默认值
        tags: z.preprocess(processTags, z.array(z.string())),
        tag: z.string().optional(), // Hexo 单标签兼容

        draft: z.boolean().default(false),
        heroImage: z.string().optional(),
    }).transform((data) => {
        // 跨字段处理：优先使用 Astro 字段，缺失时使用 Hexo 字段
        const finalPubDate = data.pubDate ?? data.date ?? new Date();
        const finalUpdated = data.updatedDate ?? data.updated;

        // 处理 Hexo 单标签（tag 字段）
        let finalTags = data.tags;
        if (data.tag && finalTags.length === 1 && finalTags[0] === '生活') {
            const singleTag = data.tag.trim();
            if (singleTag) finalTags = [singleTag];
        }

        // 返回清理后的数据，删除 Hexo 兼容字段，确保类型干净
        return {
            title: data.title,
            description: data.description,
            pubDate: finalPubDate,
            updatedDate: finalUpdated,
            tags: finalTags,
            draft: data.draft,
            heroImage: data.heroImage,
        };
    }),
});

export const collections = { blog };