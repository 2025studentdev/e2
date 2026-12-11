export interface CompressOptions {
    maxDimension: number | null;
    quality: number;
}

export interface CompressResult {
    blob: Blob;
    width: number;
    height: number;
}

export interface WorkerRequest {
    id: string;
    file: File;
    maxDimension: number | null;
    quality: number;
}

export type WorkerResponse =
    | { id: string; ok: true; blob: Blob; width: number; height: number }
    | { id: string; ok: false; error: string };