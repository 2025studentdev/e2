import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ESM 里没有 __dirname，需手动构造
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 解析子命令与文章名
const [command, name] = process.argv.slice(2);

if (command !== 'create') {
    console.error(`未知命令: ${command || '(空)'}，用法: npm run e2blog create <文章名>`);
    process.exit(1);
}

if (!name) {
    console.error('请提供文章名称，例如: npm run e2blog create hello-world');
    process.exit(1);
}

const blogDir = path.join(__dirname, '../src/content/blog');
fs.mkdirSync(blogDir, { recursive: true });

const filePath = path.join(blogDir, `${name}.md`);

if (fs.existsSync(filePath)) {
    console.error(`文件已存在: ${filePath}`);
    process.exit(1);
}

// 生成当前时间，格式 2026-07-14T18:08:48
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const pubDate =
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

const content = `---
title: ""
description: ""
pubDate: ${pubDate}
tags: ["", ""]
---
`;

fs.writeFileSync(filePath, content, 'utf-8');
console.log(`已创建: ${filePath}`);