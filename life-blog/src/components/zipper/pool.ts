import type { WorkerRequest, WorkerResponse } from './types';

interface Pending {
    request: WorkerRequest;
    resolve: (response: WorkerResponse) => void;
    reject: (error: Error) => void;
}

function createWorker(): Worker {
    return new Worker(new URL('./zipper.worker.ts', import.meta.url), { type: 'module' });
}

export class WorkerPool {
    private workers: Worker[] = [];
    private idle: Worker[] = [];
    private queue: Pending[] = [];
    private destroyed = false;

    constructor(size: number) {
        const total = Math.max(1, Math.min(size, 4));
        for (let i = 0; i < total; i += 1) {
            const worker = createWorker();
            this.workers.push(worker);
            this.idle.push(worker);
        }
    }

    run(request: WorkerRequest): Promise<WorkerResponse> {
        return new Promise((resolve, reject) => {
            if (this.destroyed) {
                reject(new Error('Worker 已销毁'));
                return;
            }
            this.queue.push({ request, resolve, reject });
            this.drain();
        });
    }

    private drain() {
        while (this.idle.length > 0 && this.queue.length > 0) {
            const worker = this.idle.pop() as Worker;
            const job = this.queue.shift() as Pending;

            const release = () => {
                worker.onmessage = null;
                worker.onerror = null;
                if (!this.destroyed) {
                    this.idle.push(worker);
                    this.drain();
                }
            };

            worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
                release();
                job.resolve(event.data);
            };

            worker.onerror = (event) => {
                release();
                job.reject(new Error(event.message || 'Worker 执行出错'));
            };

            worker.postMessage(job.request);
        }
    }

    destroy() {
        this.destroyed = true;
        this.queue.forEach((job) => job.reject(new Error('已取消')));
        this.queue = [];
        this.workers.forEach((worker) => worker.terminate());
        this.workers = [];
        this.idle = [];
    }
}