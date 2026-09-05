import { isLocalHost, isReachable } from './local-only';

describe('isLocalHost', () => {
  it.each([
    'localhost',
    'localhost:3000',
    '127.0.0.1',
    '127.0.0.1:3000',
    '[::1]:3000',
    'LOCALHOST',
  ])('accepts %s', (host) => {
    expect(isLocalHost(host)).toBe(true);
  });

  it.each(['vilabia.app', 'vilabia.vercel.app', 'localhost.evil.com', '192.168.1.20', null])(
    'rejects %s',
    (host) => {
      expect(isLocalHost(host)).toBe(false);
    },
  );
});

describe('isReachable', () => {
  it('serves any host outside production, so LAN testing during dev still works', () => {
    expect(isReachable('192.168.1.20:3000', 'development')).toBe(true);
    expect(isReachable('vilabia.app', 'test')).toBe(true);
  });

  it('serves only local hosts in production', () => {
    expect(isReachable('localhost:3000', 'production')).toBe(true);
    expect(isReachable('vilabia.app', 'production')).toBe(false);
  });
});
