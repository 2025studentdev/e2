// src/components/createfuture/types.ts
export interface Post {
    id: string;
    title: string;
    description: string;
    pubDate: string; // 本地时间 YYYY-MM-DDTHH:mm:ss，无时区后缀
    tags: string[];
    body: string;
    updatedAt: string; // ISO
}