import { useCallback, useEffect, useRef } from 'react';
import { WorkerPool } from './pool';
import { compressOnMainThread } from './fallback';
import type { CompressOptions, CompressResult } from './types';

export function useImageCompressor() {
    const poolRef = useRef<WorkerPool | null>(null);

    useEffect(() => {
        const canUseWorker =
            typeof Worker !== 'undefined' &&
            typeof OffscreenCanvas !== 'undefined' &&
            typeof createImageBitmap !== 'undefined';

        if (canUseWorker) {
            try {
                const size = Math.min(4, Math.max(2, navigator.hardwareConcurrency ?? 2));
                poolRef.current = new WorkerPool(size);
            } catch {
                poolRef.current = null;
            }
        }

        return () => {
            poolRef.current?.destroy();
            poolRef.current = null;
        };
    }, []);

    const compress = useCallback(
        async (id: string, file: File, options: CompressOptions): Promise<CompressResult> => {
            const pool = poolRef.current;

            if (pool) {
                try {
                    const response = await pool.run({
                        id,
                        file,
                        maxDimension: options.maxDimension,
                        quality: options.quality,
                    });
                    if (!response.ok) throw new Error(response.error);
                    return { blob: response.blob, width: response.width, height: response.height };
                } catch {
                    // Worker 链路异常，降级到主线程并禁用池，避免反复失败
                    if (poolRef.current === pool) {
                        poolRef.current = null;
                        pool.destroy();
                    }
                    return compressOnMainThread(file, options);
                }
            }

            return compressOnMainThread(file, options);
        },
        [],
    );

    return { compress };
}