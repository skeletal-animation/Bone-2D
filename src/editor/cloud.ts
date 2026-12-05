/**
 * Cloud embedding: when the editor is opened with `?cloud=1` inside another page, it talks to the parent
 * with postMessage instead of the local file system. No account, network or backend code lives here:
 * the parent page owns authentication and storage, the editor only opens and hands back project files.
 *
 * Protocol (channel "bone2d"):
 *   editor -> parent  { type: "ready" }                                        the editor is up and listens
 *   parent -> editor  { type: "load", project: "<project file text>" }         open this project
 *   editor -> parent  { type: "loaded" | "error", ... }                        how the load went
 *   parent -> editor  { type: "save-request" }                                 hand the project back
 *   editor -> parent  { type: "save", project: "<project file text>" }         the answer to save-request
 */
import { loadProjectText, serializeProject } from '@/store/project';

const CHANNEL = 'bone2d';

interface CloudMessage {
  channel?: unknown;
  type?: unknown;
  project?: unknown;
  message?: unknown;
}

/** Registers the cloud protocol. Does nothing unless the page is embedded and asked for it. */
export function initCloud(search: string) {
  const params = new URLSearchParams(search);
  if (!params.has('cloud') || window.parent === window) return;
  const send = (msg: Record<string, unknown>) => window.parent.postMessage({ channel: CHANNEL, ...msg }, '*');
  send({ type: 'ready' });
  window.addEventListener('message', (e) => {
    const msg = e.data as CloudMessage | null;
    if (!msg || typeof msg !== 'object' || msg.channel !== CHANNEL) return;
    if (msg.type === 'load' && typeof msg.project === 'string') {
      loadProjectText(msg.project)
        .then(() => send({ type: 'loaded' }))
        .catch((err: Error) => send({ type: 'error', message: err.message }));
    } else if (msg.type === 'save-request') {
      serializeProject()
        .then((project) => send({ type: 'save', project }))
        .catch((err: Error) => send({ type: 'error', message: err.message }));
    }
  });
}
