import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, KeyboardEvent } from 'react';
import { useImageCompressor } from './useImageCompressor';
import type { CompressResult } from './types';
import './zipper.css';

type JobStatus = 'queued' | 'processing' | 'done' | 'error';

interface Job {
    id: string;
    file: File;
    previewUrl: string;
    status: JobStatus;
    version: number;
    result?: CompressResult;
    resultUrl?: string;
    keptOriginal?: boolean;
    error?: string;
}

const DIMENSION_OPTIONS: { label: string; value: number | null }[] = [
    { label: '1280', value: 1280 },
    { label: '1920', value: 1920 },
    { label: '2560', value: 2560 },
    { label: '原尺寸', value: null },
];

const ACCEPTED = /^image\/(jpeg|png|webp)$/i;

function uid(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toWebpName(name: string): string {
    return `${name.replace(/\.[^./\\]+$/, '')}.webp`;
}

function readDimensions(url: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => resolve({ width: 0, height: 0 });
        img.src = url;
    });
}

export default function ImageZipper() {
    const { compress } = useImageCompressor();

    const [jobs, setJobs] = useState<Job[]>([]);
    const [maxDimension, setMaxDimension] = useState<number | null>(1920);
    const [quality, setQuality] = useState(0.82);
    const [appliedQuality, setAppliedQuality] = useState(0.82);
    const [dragging, setDragging] = useState(false);

    const inputRef = useRef<HTMLInputElement>(null);
    const versionRef = useRef(0);
    const settingsRef = useRef({ maxDimension, quality: appliedQuality });
    const jobsRef = useRef<Job[]>(jobs);
    jobsRef.current = jobs;

    // 质量滑块停止拖动后再生效，避免拖动过程中反复重压
    useEffect(() => {
        if (quality === appliedQuality) return;
        const timer = window.setTimeout(() => setAppliedQuality(quality), 350);
        return () => window.clearTimeout(timer);
    }, [quality, appliedQuality]);

    // 参数变化：全部重排，旧结果作废
    useEffect(() => {
        const prev = settingsRef.current;
        if (prev.maxDimension === maxDimension && prev.quality === appliedQuality) return;

        settingsRef.current = { maxDimension, quality: appliedQuality };
        versionRef.current += 1;
        const version = versionRef.current;

        setJobs((prevJobs) =>
            prevJobs.map((job) => {
                if (job.resultUrl && job.resultUrl !== job.previewUrl) URL.revokeObjectURL(job.resultUrl);
                return {
                    ...job,
                    status: 'queued',
                    version,
                    result: undefined,
                    resultUrl: undefined,
                    keptOriginal: false,
                    error: undefined,
                };
            }),
        );
    }, [maxDimension, appliedQuality]);

    // 处理队列
    useEffect(() => {
        const queued = jobs.filter((job) => job.status === 'queued');
        if (queued.length === 0) return;

        const ids = new Set(queued.map((job) => job.id));
        setJobs((prev) => prev.map((job) => (ids.has(job.id) ? { ...job, status: 'processing' } : job)));

        for (const job of queued) {
            compress(job.id, job.file, { maxDimension, quality: appliedQuality })
                .then((result) => {
                    const current = jobsRef.current.find((item) => item.id === job.id);
                    if (!current || current.version !== job.version) return;

                    const useOriginal = result.blob.size >= current.file.size;
                    const resultUrl = useOriginal ? current.previewUrl : URL.createObjectURL(result.blob);

                    setJobs((prev) =>
                        prev.map((item) => {
                            if (item.id !== job.id || item.version !== job.version) return item;
                            return {
                                ...item,
                                status: 'done',
                                result: useOriginal
                                    ? { blob: item.file, width: result.width, height: result.height }
                                    : result,
                                resultUrl,
                                keptOriginal: useOriginal,
                                error: undefined,
                            };
                        }),
                    );
                })
                .catch((error: unknown) => {
                    const message = error instanceof Error ? error.message : '压缩失败';
                    setJobs((prev) =>
                        prev.map((item) =>
                            item.id === job.id && item.version === job.version
                                ? { ...item, status: 'error', error: message }
                                : item,
                        ),
                    );
                });
        }
    }, [jobs, maxDimension, appliedQuality, compress]);

    // 组件卸载释放所有 URL
    useEffect(() => {
        return () => {
            jobsRef.current.forEach((job) => {
                URL.revokeObjectURL(job.previewUrl);
                if (job.resultUrl && job.resultUrl !== job.previewUrl) URL.revokeObjectURL(job.resultUrl);
            });
        };
    }, []);

    const addFiles = useCallback((files: FileList | File[]) => {
        const list = Array.from(files).filter((file) => ACCEPTED.test(file.type));
        if (list.length === 0) return;

        const version = versionRef.current;
        const created: Job[] = list.map((file) => ({
            id: uid(),
            file,
            previewUrl: URL.createObjectURL(file),
            status: 'queued',
            version,
        }));

        setJobs((prev) => [...prev, ...created]);

        created.forEach((job) => {
            readDimensions(job.previewUrl).then((dims) => {
                if (dims.width === 0) return;
                setJobs((prev) =>
                    prev.map((item) => (item.id === job.id ? { ...item, ...dims } : item)),
                );
            });
        });
    }, []);

    const removeJob = useCallback((id: string) => {
        setJobs((prev) => {
            const target = prev.find((job) => job.id === id);
            if (target) {
                URL.revokeObjectURL(target.previewUrl);
                if (target.resultUrl && target.resultUrl !== target.previewUrl) {
                    URL.revokeObjectURL(target.resultUrl);
                }
            }
            return prev.filter((job) => job.id !== id);
        });
    }, []);

    const clearAll = useCallback(() => {
        versionRef.current += 1;
        setJobs((prev) => {
            prev.forEach((job) => {
                URL.revokeObjectURL(job.previewUrl);
                if (job.resultUrl && job.resultUrl !== job.previewUrl) URL.revokeObjectURL(job.resultUrl);
            });
            return [];
        });
    }, []);

    const downloadAll = useCallback(() => {
        const ready = jobsRef.current.filter((job) => job.status === 'done' && job.resultUrl);
        ready.forEach((job, index) => {
            window.setTimeout(() => {
                const link = document.createElement('a');
                link.href = job.resultUrl as string;
                link.download = job.keptOriginal ? job.file.name : toWebpName(job.file.name);
                document.body.appendChild(link);
                link.click();
                link.remove();
            }, index * 120);
        });
    }, []);

    const stats = useMemo(() => {
        let ready = 0;
        let finished = 0;
        let original = 0;
        let compressed = 0;

        for (const job of jobs) {
            if (job.status === 'done' && job.result) {
                ready += 1;
                finished += 1;
                original += job.file.size;
                compressed += job.result.blob.size;
            } else if (job.status === 'error') {
                finished += 1;
            }
        }

        return { ready, finished, original, compressed };
    }, [jobs]);

    const onDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files.length > 0) addFiles(event.dataTransfer.files);
    };

    const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false);
        }
    };

    const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) addFiles(event.target.files);
        event.target.value = '';
    };

    const onKeyOpen = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            inputRef.current?.click();
        }
    };

    return (
        <div className="zipper">
            <header className="zipper__head">
                <h1 className="zipper__title">图片压缩</h1>
                <p className="zipper__subtitle">
                    JPG / PNG 转 WebP，全部在本地浏览器完成，图片不会上传到任何服务器。
                </p>
            </header>

            <section className="zipper__panel">
                <div
                    className="zipper__dropzone"
                    data-dragging={dragging}
                    role="button"
                    tabIndex={0}
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={onKeyOpen}
                    onDragOver={(event) => {
                        event.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                >
                    <p className="zipper__dropzone-title">拖拽图片到此处</p>
                    <p className="zipper__dropzone-hint">或点击选择文件，支持 JPG、PNG、WebP</p>
                    <input
                        ref={inputRef}
                        className="zipper__input"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={onFileChange}
                    />
                </div>

                <div className="zipper__controls">
                    <div className="z-field">
                        <div className="z-field__label">输出最长边</div>
                        <div className="z-segmented">
                            {DIMENSION_OPTIONS.map((option) => (
                                <button
                                    key={option.label}
                                    type="button"
                                    data-active={maxDimension === option.value}
                                    onClick={() => setMaxDimension(option.value)}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="z-field">
                        <div className="z-field__label">
                            压缩质量
                            <span className="z-field__value">{Math.round(quality * 100)}</span>
                        </div>
                        <input
                            className="z-range"
                            type="range"
                            min={0.5}
                            max={1}
                            step={0.01}
                            value={quality}
                            onChange={(event) => setQuality(Number(event.target.value))}
                        />
                        <p className="z-field__hint">数值越低体积越小，建议 78 到 88 之间。</p>
                    </div>
                </div>
            </section>

            {jobs.length > 0 && (
                <section className="zipper__list">
                    <div className="zipper__list-head">
                        <div className="zipper__summary">
              <span>
                {stats.finished} / {jobs.length} 张已完成
              </span>
                            {stats.original > 0 && (
                                <span className="zipper__sizes">
                  {formatSize(stats.original)} → {formatSize(stats.compressed)}
                </span>
                            )}
                        </div>
                        <div className="zipper__actions">
                            <button
                                type="button"
                                className="z-btn z-btn--primary z-btn--sm"
                                onClick={downloadAll}
                                disabled={stats.ready === 0}
                            >
                                全部下载
                            </button>
                            <button type="button" className="z-btn z-btn--sm" onClick={clearAll}>
                                清空
                            </button>
                        </div>
                    </div>

                    <ul className="z-jobs">
                        {jobs.map((job) => (
                            <JobRow key={job.id} job={job} onRemove={removeJob} />
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

function JobRow({ job, onRemove }: { job: Job; onRemove: (id: string) => void }) {
    const reduction = job.result
        ? Math.max(0, Math.round((1 - job.result.blob.size / job.file.size) * 100))
        : 0;
    const busy = job.status === 'queued' || job.status === 'processing';

    return (
        <li className="z-job">
            <img className="z-job__thumb" src={job.previewUrl} alt="" />
            <div className="z-job__main">
                <p className="z-job__name" title={job.file.name}>
                    {job.file.name}
                </p>
                <p className="z-job__meta">
                    <span>{formatSize(job.file.size)}</span>
                    {job.status === 'done' && job.result && (
                        <>
                            <span className="z-job__arrow">→</span>
                            <span>{formatSize(job.result.blob.size)}</span>
                            {!job.keptOriginal && reduction > 0 && (
                                <span className="z-job__ratio">-{reduction}%</span>
                            )}
                            {job.keptOriginal && <span className="z-job__note">已保留原图</span>}
                        </>
                    )}
                    {job.status === 'error' && <span className="z-job__error">{job.error}</span>}
                </p>
            </div>
            <div className="z-job__action">
                {busy && <span className="z-spinner" />}
                {job.status === 'done' && job.resultUrl && (
                    <a
                        className="z-btn z-btn--sm"
                        href={job.resultUrl}
                        download={job.keptOriginal ? job.file.name : toWebpName(job.file.name)}
                    >
                        下载
                    </a>
                )}
                <button
                    type="button"
                    className="z-btn z-btn--sm z-btn--ghost"
                    onClick={() => onRemove(job.id)}
                >
                    移除
                </button>
            </div>
        </li>
    );
}