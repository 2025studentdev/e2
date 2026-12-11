import type { CompressOptions, CompressResult } from './types';
import { computeSize } from './utils';

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('图片解码失败'));
        img.src = url;
    });
}

export async function compressOnMainThread(
    file: File,
    options: CompressOptions,
): Promise<CompressResult> {
    const url = URL.createObjectURL(file);
    try {
        const img = await loadImage(url);
        const { width, height } = computeSize(img.naturalWidth, img.naturalHeight, options.maxDimension);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const c2d = canvas.getContext('2d');
        if (!c2d) throw new Error('无法创建绘图上下文');

        c2d.imageSmoothingEnabled = true;
        c2d.imageSmoothingQuality = 'high';
        c2d.drawImage(img, 0, 0, width, height);

        const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob(resolve, 'image/webp', options.quality);
        });

        if (!blob) throw new Error('图片编码失败');
        if (blob.type !== 'image/webp') throw new Error('当前浏览器不支持 WebP 编码');

        return { blob, width, height };
    } finally {
        URL.revokeObjectURL(url);
    }
}