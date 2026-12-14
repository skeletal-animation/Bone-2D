/**
 * The cloud review page entry: the host page (the SaaS shell) embeds `/player.html?cloud=1` and hands over the
 * project and the existing comments with postMessage (channel "bone2d", the same protocol as the editor).
 * This entry turns them into the same single-file player page the editor saves, then the player (src/player/main.ts)
 * takes over: it plays the animations, and in cloud mode sends every comment to the parent instead of a file.
 *
 * Protocol:
 *   entry -> parent   { type: "ready" }                        the entry is up, send the project
 *   parent -> entry   { type: "load", project, comments }      project file text + existing comments
 *   player -> parent  { type: "ready-player" }                 the player page is built and playing
 *   parent -> player  { type: "comments", comments }           the comments already on the project
 *   player -> parent  { type: "comment", review }              a comment was added (the full review text)
 */
import { playerPageHtml } from '@/core/export/playerPage';
import type { PlayerPayload } from '@/core/export/playerPage';
import type { SkeletonDoc } from '@/core/model';
import playerScript from 'virtual:bone2d-player';

/** Reads a Skeletal Animation Cloud project file the same way the editor does, without pulling in the editor's stores. */
function readProject(text: string): { skeleton: SkeletonDoc; pictures: Record<string, string> } | null {
  try {
    const file = JSON.parse(text) as { bone2d?: number; marrow?: number; project?: { skeleton?: unknown }; images?: unknown };
    if ((file.bone2d !== 1 && file.marrow !== 1) || !file.project?.skeleton) return null;
    const images = file.images && typeof file.images === 'object' ? (file.images as Record<string, string>) : {};
    return { skeleton: file.project.skeleton as SkeletonDoc, pictures: images };
  } catch {
    return null;
  }
}

const CHANNEL = 'bone2d';

const params = new URLSearchParams(location.search);
if (params.has('cloud') && window.parent !== window) {
  const send = (msg: Record<string, unknown>) => window.parent.postMessage({ channel: CHANNEL, ...msg }, '*');
  send({ type: 'ready' });
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent) return;
    const m = e.data as { channel?: unknown; type?: unknown; project?: unknown; comments?: unknown } | null;
    if (!m || typeof m !== 'object' || m.channel !== CHANNEL || m.type !== 'load' || typeof m.project !== 'string') return;
    const file = readProject(m.project);
    if (!file) {
      send({ type: 'error', message: 'Not a Skeletal Animation Cloud project file' });
      return;
    }
    const payload: PlayerPayload = {
      title: file.skeleton.name,
      skeleton: file.skeleton,
      images: file.pictures,
      smooth: true,
    };
    const html = playerPageHtml(payload, playerScript);
    document.open();
    document.write(html);
    document.close();
    // the page is rebuilt; the player inside posts "ready-player" to the parent and then
    // takes its comments from the parent directly
  });
} else {
  // not embedded: the page is of no use on its own, point at the editor
  document.body.textContent = 'Open this page through a share link.';
}
