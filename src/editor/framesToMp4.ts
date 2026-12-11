/**
 * MP4 export: renders the prepared frames (the same pictures the GIF and PNG
 * exports use) and encodes them with ffmpeg.wasm into an H.264 MP4.
 *
 * ffmpeg.wasm is ~32 MB, so it is not bundled: the first export fetches the
 * worker bootstrap and the JS part of the core from FFMPEG_BASE (our Pages
 * CDN by default, overridable with VITE_FFMPEG_BASE) and the WebAssembly from
 * FFMPEG_WASM (unpkg: Pages caps assets at 25 MiB). A browser cannot spawn a
 * cross-origin worker, so the bootstrap runs from a Blob URL; it pulls the
 * core with importScripts (no CORS for classic scripts) and the core fetches
 * its wasm with CORS, which both hosts serve. Everything stays in the browser.
 */
import type { Prepared } from './renderAnimation';
import { frameToPng } from './renderAnimation';

const FFMPEG_BASE = (import.meta.env.VITE_FFMPEG_BASE as string | undefined) || 'https://skeletal.cloud/ffmpeg';
/** The 32 MB wasm cannot be hosted on Pages (25 MiB asset limit): default to unpkg, overridable with VITE_FFMPEG_WASM. */
const FFMPEG_WASM =
  (import.meta.env.VITE_FFMPEG_WASM as string | undefined) || 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm';

/** The message protocol of ffmpeg.wasm's worker bootstrap (814.ffmpeg.js). */
const T = {
  LOAD: 'LOAD',
  EXEC: 'EXEC',
  WRITE_FILE: 'WRITE_FILE',
  READ_FILE: 'READ_FILE',
  DELETE_FILE: 'DELETE_FILE',
  ERROR: 'ERROR',
  PROGRESS: 'PROGRESS',
} as const;

interface WorkerReply {
  id?: number;
  type?: string;
  data?: unknown;
}

interface FfmpegClient {
  exec(args: string[]): Promise<number>;
  writeFile(path: string, data: Uint8Array): Promise<void>;
  readFile(path: string): Promise<Uint8Array>;
  deleteFile(path: string): Promise<void>;
  /** Subscribes to encode progress (0..1); returns the unsubscribe function. */
  onProgress(cb: (ratio: number) => void): () => void;
  terminate(): void;
}

/** Talks to the ffmpeg.wasm worker over postMessage; rejects on ERROR. */
class WorkerFfmpeg implements FfmpegClient {
  private next = 1;
  private readonly pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  private readonly progress = new Set<(ratio: number) => void>();

  private constructor(private readonly worker: Worker) {
    worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
      const id = data?.id;
      const type = data?.type;
      if (typeof id === 'number' && this.pending.has(id)) {
        const p = this.pending.get(id)!;
        this.pending.delete(id);
        if (type === T.ERROR) p.reject(new Error(String(data.data)));
        else p.resolve(data.data);
        return;
      }
      if (type === T.PROGRESS) {
        const ratio = (data.data as { progress?: unknown } | null)?.progress;
        if (typeof ratio === 'number') for (const cb of this.progress) cb(ratio);
      }
    };
    worker.onerror = (e) => {
      const err = e.error instanceof Error ? e.error : new Error('ffmpeg worker failed');
      for (const p of this.pending.values()) p.reject(err);
      this.pending.clear();
    };
  }

  static async create(base: string): Promise<WorkerFfmpeg> {
    const url = `${base}/814.ffmpeg.js`;
    let res: Response;
    try {
      res = await fetch(url);
    } catch {
      throw new Error(`Could not load ${url}`);
    }
    if (!res.ok) throw new Error(`Could not load ${url}`);
    const blob = new Blob([await res.text()], { type: 'application/javascript' });
    const objectUrl = URL.createObjectURL(blob);
    const client = new WorkerFfmpeg(new Worker(objectUrl));
    URL.revokeObjectURL(objectUrl);
    await client.call(T.LOAD, { coreURL: `${base}/ffmpeg-core.js`, wasmURL: FFMPEG_WASM });
    return client;
  }

  private call(type: string, data: unknown): Promise<unknown> {
    const id = this.next++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, type, data });
    });
  }

  async exec(args: string[]): Promise<number> {
    return (await this.call(T.EXEC, { args, timeout: -1 })) as number;
  }

  async writeFile(path: string, data: Uint8Array): Promise<void> {
    await this.call(T.WRITE_FILE, { path, data });
  }

  async readFile(path: string): Promise<Uint8Array> {
    return (await this.call(T.READ_FILE, { path, encoding: 'binary' })) as Uint8Array;
  }

  async deleteFile(path: string): Promise<void> {
    await this.call(T.DELETE_FILE, { path });
  }

  onProgress(cb: (ratio: number) => void): () => void {
    this.progress.add(cb);
    return () => this.progress.delete(cb);
  }

  terminate(): void {
    this.worker.terminate();
  }
}

let loading: Promise<FfmpegClient> | null = null;

/** Loads ffmpeg.wasm once; a failed load is retried on the next export. */
function loadFfmpeg(): Promise<FfmpegClient> {
  if (!loading) {
    loading = WorkerFfmpeg.create(FFMPEG_BASE).catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

const sleep = () => new Promise((r) => setTimeout(r, 0)); // lets the window repaint between frames

/**
 * Encodes the frames of `prepared` into an MP4 blob.
 * `onProgress` gets 0..0.5 for rendering the frames and 0.5..1 for the encode.
 * Returns null when `cancelled()` turns true.
 */
export async function framesToMp4(prepared: Prepared, onProgress: (done: number) => void, cancelled: () => boolean): Promise<Blob | null> {
  const ffmpeg = await loadFfmpeg();
  const frames: string[] = [];
  const out = `render-${Date.now()}.mp4`;
  try {
    for (let i = 0; i < prepared.count; i++) {
      if (cancelled()) return null;
      const name = `frame_${String(i).padStart(4, '0')}.png`;
      await ffmpeg.writeFile(name, await frameToPng(prepared.frame(i)));
      frames.push(name);
      onProgress((i + 1) / prepared.count / 2);
      await sleep();
    }
    if (cancelled()) return null;
    const off = ffmpeg.onProgress((ratio) => onProgress(0.5 + ratio / 2));
    try {
      // H.264 4:2:0 needs even sides; the pad is a no-op for even frames
      const ret = await ffmpeg.exec([
        '-y',
        '-framerate',
        String(prepared.fps),
        '-i',
        'frame_%04d.png',
        '-vf',
        'pad=ceil(iw/2)*2:ceil(ih/2)*2',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '20',
        out,
      ]);
      if (ret !== 0) throw new Error(`ffmpeg failed with code ${ret}`);
    } finally {
      off();
    }
    if (cancelled()) return null;
    const data = await ffmpeg.readFile(out);
    return new Blob([new Uint8Array(data)], { type: 'video/mp4' });
  } finally {
    for (const name of frames) {
      try {
        await ffmpeg.deleteFile(name);
      } catch {
        // the file may not exist any more
      }
    }
    try {
      await ffmpeg.deleteFile(out);
    } catch {
      // nothing to remove
    }
  }
}
