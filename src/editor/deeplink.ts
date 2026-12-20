/** A link that opens a demo rig: `?demo` loads the default one, `?demo=wave` also plays that animation, `?demo=stick-walk` opens the cartoon character pack playing its walk, and `&rig=stick-walk` picks the rig for an animation name. */
import { selectAnimation, setMode } from '@/store/actions';
import { docStore } from '@/store/doc';
import { backupCurrent, restoreAutosave } from '@/store/project';
import { offerLesson } from '@/store/learn';
import { isDemoRig, loadSample } from '@/store/sample';
import type { DemoRig } from '@/store/sample';
import { toast, uiStore } from '@/store/ui';

/** What a demo link asks for: the rig and, when named, the animation to play. */
export interface DemoRequest {
  rig: DemoRig;
  /** The animation named in the link: '' when only `?demo` is given. */
  animation: string;
}

const DEFAULT_ANIMATION: Record<DemoRig, string> = { adventurer: 'walk', 'stick-walk': 'walk' };

/** What the link asks for; null when it does not ask for the demo. */
export function demoRequest(search: string): DemoRequest | null {
  const params = new URLSearchParams(search);
  if (!params.has('demo')) return null;
  const value = params.get('demo')!.trim().slice(0, 64);
  const rigParam = (params.get('rig') ?? '').trim().toLowerCase();
  const named = value.toLowerCase();
  const namedRig = isDemoRig(named) ? named : null;
  const rig: DemoRig = isDemoRig(rigParam) ? rigParam : (namedRig ?? 'adventurer');
  return { rig, animation: namedRig ? DEFAULT_ANIMATION[rig] : value };
}

/** Opens what the link asks for. True when it did (the welcome window and the autosave are then not needed). */
export async function openDeepLink(search: string): Promise<boolean> {
  const req = demoRequest(search);
  if (!req) return false;
  // a visitor who worked here before keeps that work: it goes to the History window before the demo replaces it
  if ((await restoreAutosave()) && (await backupCurrent('open'))) toast('Your earlier work is kept in the History window', 'info');
  await loadSample(req.rig);
  const anim = req.animation
    ? docStore.get().skeleton.animations.find((a) => a.name.toLowerCase() === req.animation.toLowerCase())
    : undefined;
  if (anim) {
    selectAnimation(anim.id);
    setMode('animate');
    uiStore.patch({ time: 0, playing: true });
  }
  offerLesson('adventurer'); // a visitor from a link has not seen the editor yet: the lesson starts once, and can be closed
  return true;
}
