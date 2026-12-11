/** markSaved clears the unsaved-changes flag (the cloud host confirmed the save) without touching the history. */
import { describe, expect, it } from 'vitest';
import { emptyProject, newBone } from '../src/core/model';
import { docStore } from '../src/store/doc';

function rig() {
  const project = emptyProject('saved');
  docStore.replace(project);
  return project;
}

describe('markSaved', () => {
  it('clears the unsaved-changes flag', () => {
    rig();
    docStore.update('edit', (d) => void d.skeleton.bones.push(newBone({ name: 'x', parent: null, length: 0 })));
    expect(docStore.dirty).toBe(true);
    docStore.markSaved();
    expect(docStore.dirty).toBe(false);
  });

  it('emits so the UI drops the unsaved-changes dot', () => {
    rig();
    let bumps = 0;
    const unsub = docStore.subscribe(() => bumps++);
    docStore.markSaved();
    expect(bumps).toBe(1);
    unsub();
  });
});
