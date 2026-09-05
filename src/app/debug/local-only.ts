const LOCAL_HOSTNAMES: readonly string[] = ['localhost', '127.0.0.1', '::1', '[::1]', '0.0.0.0'];

const withoutPort = (host: string): string => host.replace(/:\d+$/, '');

export const isLocalHost = (host: string | null): boolean =>
  host !== null && LOCAL_HOSTNAMES.includes(withoutPort(host.trim().toLowerCase()));

export const isReachable = (host: string | null, environment: string | undefined): boolean =>
  environment !== 'production' || isLocalHost(host);
