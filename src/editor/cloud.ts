/**
 * Cloud embedding: when the editor is opened with `?cloud=1` inside another page, it talks to the parent
 * with postMessage instead of the local file system. No account, network or backend code lives here:
 * the parent page owns authentication and storage, the editor only opens and hands back project files.
 *
 * Protocol (channel "bone2d"):
 *   editor -> parent  { type: "ready", lang }                                  the editor is up and listens
 *   parent -> editor  { type: "load", project: "<project file text>" }         open this project
 *   editor -> parent  { type: "loaded" | "error", ... }                        how the load went
 *   parent -> editor  { type: "save-request" }                                 hand the project back
 *   editor -> parent  { type: "save", project: "<project file text>" }         the answer to save-request
 *   parent -> editor  { type: "saved" }                                        the host saved it: clear the unsaved-changes flag
 *   editor -> parent  { type: "lang", lang }                                   the user switched the language in the editor
 *   parent -> editor  { type: "lang", lang }                                   the user switched it in the host page
 *   parent -> editor  { type: "comments", comments }                           review comments from the project's shares: imported onto the timelines
 */
import { getLang, setLang, subscribeLang } from '@/i18n';
import { loadProjectText, serializeProject } from '@/store/project';
import { importReviewComments } from '@/store/reviewActions';
import { docStore } from '@/store/doc';
import type { ReviewComment } from '@/core/review';

const CHANNEL = 'bone2d';

interface CloudMessage {
  channel?: unknown;
  type?: unknown;
  project?: unknown;
  lang?: unknown;
  message?: unknown;
  comments?: unknown;
}

/** True when the editor was opened for the cloud shell (`?cloud=1`), embedded or not. */
export function isCloudMode(search: string = typeof window === 'undefined' ? '' : window.location.search): boolean {
  return new URLSearchParams(search).has('cloud');
}

/** Registers the cloud protocol. Does nothing unless the page is embedded and asked for it. */
export function initCloud(search: string) {
  const params = new URLSearchParams(search);
  if (!params.has('cloud') || window.parent === window) return;
  const send = (msg: Record<string, unknown>) => window.parent.postMessage({ channel: CHANNEL, ...msg }, '*');
  send({ type: 'ready', lang: getLang() });
  const stopLang = subscribeLang(() => send({ type: 'lang', lang: getLang() }));
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent) return; // only the page that embeds us may talk to us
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
    } else if (msg.type === 'saved') {
      docStore.markSaved(); // the host stored the project: drop the unsaved-changes flag
    } else if (msg.type === 'lang' && (msg.lang === 'en' || msg.lang === 'zh')) {
      setLang(msg.lang);
    } else if (msg.type === 'comments' && Array.isArray(msg.comments)) {
      importReviewComments(msg.comments as ReviewComment[]);
    }
  });
  return stopLang;
}
