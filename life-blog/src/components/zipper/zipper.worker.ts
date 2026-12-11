/// <reference lib="webworker" />
import type { WorkerRequest, WorkerResponse } from './types';
import { computeSize } from './utils';

const ctx = self as unknown as DedicatedWorkerGlobalScope;

async function handle(req: WorkerRequest): Promise<WorkerResponse> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(req.file, { imageOrientation: 'from-image' });
    } catch {
        bitmap = await createImageBitmap(req.file);
    }

    try {
        const { width, height } = computeSize(bitmap.width, bitmap.height, req.maxDimension);
        const canvas = new OffscreenCanvas(width, height);
        const c2d = canvas.getContext('2d');
        if (!c2d) throw new Error('无法创建绘图上下文');

        c2d.imageSmoothingEnabled = true;
        c2d.imageSmoothingQuality = 'high';
        c2d.drawImage(bitmap, 0, 0, width, height);

        const blob = await canvas.convertToBlob({ type: 'image/webp', quality: req.quality });
        if (blob.type !== 'image/webp') throw new Error('当前浏览器不支持 WebP 编码');

        return { id: req.id, ok: true, blob, width, height };
    } finally {
        bitmap.close();
    }
}

ctx.onmessage = async (event: MessageEvent<WorkerRequest>) => {
    const req = event.data;
    try {
        ctx.postMessage(await handle(req));
    } catch (error) {
        ctx.postMessage({
            id: req.id,
            ok: false,
            error: error instanceof Error ? error.message : '压缩失败',
        } as WorkerResponse);
    }
};