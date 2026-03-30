import { resolveMutationEvent } from '../src/utils/apiEventMap';

describe('api event mapping', () => {
  it('maps child endpoints', () => {
    expect(resolveMutationEvent('/children/1')).toMatchObject({ entity: 'child' });
  });

  it('maps vaccine endpoints', () => {
    expect(resolveMutationEvent('/vaccines/123')).toMatchObject({ entity: 'vaccine' });
  });

  it('returns null for unknown endpoint', () => {
    expect(resolveMutationEvent('/unknown')).toBeNull();
  });
});
