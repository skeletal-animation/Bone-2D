/** Events can be made and fired from the command palette (Ctrl+K), and found by the word other engines use: "frame event". */
import { describe, expect, it } from 'vitest';
import { buildCommands, filterCommands } from '../src/editor/commands';
import { docStore } from '../src/store/doc';
import { createEvent } from '../src/store/eventActions';

const id = (s: string) => s;

describe('event commands in the palette', () => {
  it('offers a new event even when the project has no events', () => {
    const titles = buildCommands().map((c) => c.title);
    expect(titles).toContain('New event');
  });

  it('offers to fire every event of the skeleton at the playhead', () => {
    createEvent('Footstep');
    const titles = buildCommands().map((c) => c.title);
    expect(titles).toContain('Fire the event: Footstep');
    docStore.undo();
  });

  it('finds them by "frame event", the name other engines give to an event on a frame', () => {
    const all = buildCommands();
    const found = filterCommands(all, 'frame event', id).map((c) => c.title);
    expect(found).toContain('New event');
  });
});
