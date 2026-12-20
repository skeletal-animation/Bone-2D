import { describe, expect, it } from 'vitest';
import { demoRequest } from '../src/editor/deeplink';

describe('demo deep link', () => {
  it('asks for the demo, with or without an animation', () => {
    expect(demoRequest('?demo')).toEqual({ rig: 'adventurer', animation: '' });
    expect(demoRequest('?demo=wave')).toEqual({ rig: 'adventurer', animation: 'wave' });
    expect(demoRequest('?lang=de&demo=Jump')).toEqual({ rig: 'adventurer', animation: 'Jump' });
  });

  it('ignores a link that does not ask for it, and keeps the name short', () => {
    expect(demoRequest('')).toBeNull();
    expect(demoRequest('?lang=de')).toBeNull();
    expect(demoRequest(`?demo=${'x'.repeat(200)}`)).toEqual({ rig: 'adventurer', animation: 'x'.repeat(64) });
  });

  it('opens the cartoon character pack by its name, or as the rig of an animation', () => {
    expect(demoRequest('?demo=stick-walk')).toEqual({ rig: 'stick-walk', animation: 'walk' });
    expect(demoRequest('?demo=STICK-WALK')).toEqual({ rig: 'stick-walk', animation: 'walk' });
    expect(demoRequest('?demo=run&rig=stick-walk')).toEqual({ rig: 'stick-walk', animation: 'run' });
    expect(demoRequest('?demo&rig=stick-walk')).toEqual({ rig: 'stick-walk', animation: '' });
    expect(demoRequest('?demo=stick-walk&rig=adventurer')).toEqual({ rig: 'adventurer', animation: 'walk' });
    expect(demoRequest('?demo=walk&rig=unknown')).toEqual({ rig: 'adventurer', animation: 'walk' });
    expect(demoRequest('?demo=adventurer')).toEqual({ rig: 'adventurer', animation: 'walk' });
  });
});
