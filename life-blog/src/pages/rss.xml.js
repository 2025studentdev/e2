import rss from '@astrojs/rss';
import { getCollection, render } from 'astro:content';
// 1. 导入 AstroContainer
import { experimental_AstroContainer as AstroContainer } from 'astro/container';

const toTs = (d) => new Date(d).getTime();

export async function GET(context) {
    const posts = await getCollection('blog');

    const latestPosts = posts
        .sort((a, b) => toTs(b.data.pubDate) - toTs(a.data.pubDate))
        .slice(0, 10);

    // 2. 创建 Container 实例
    const container = await AstroContainer.create();

    const items = await Promise.all(
        latestPosts.map(async (post) => {
            // 3. 依旧通过 render() 获取 Content 组件
            const { Content } = await render(post);
            // 4. 使用 container 实例的 renderToString 方法
            const html = await container.renderToString(Content);

            return {
                title: post.data.title,
                description: post.data.description,
                pubDate: post.data.pubDate,
                link: `/blog/${post.id}/`,
                // 5. 此时 html 才是真正的 HTML 字符串
                content: html,
            };
        })
    );

    return rss({
        title: 'e2147dev',
        description: 'e2147dev — 极简技术博客。',
        site: context.site,
        items,
        customData: `<language>zh-cn</language>`,
    });
}