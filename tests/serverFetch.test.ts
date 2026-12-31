import { afterEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/config/env';
import { serverFetch } from '@/lib/api/server';

vi.mock('next/headers', () => ({
	cookies: async () => ({ toString: () => 'payload-token=abc' }),
}));

const stubFetch = () => {
	const fetchMock = vi.fn(async () => Response.json({}));
	vi.stubGlobal('fetch', fetchMock);
	return () =>
		(fetchMock.mock.calls[0] as unknown as [URL, RequestInit])[1].headers;
};

describe('serverFetch', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('sends Origin with the visitor cookies, otherwise the backend ignores the session', async () => {
		const headers = stubFetch();
		await serverFetch('users/me', { withCookies: true });
		expect(headers()).toEqual({
			Cookie: 'payload-token=abc',
			Origin: env.siteUrl,
		});
	});

	it('sends neither without cookies', async () => {
		const headers = stubFetch();
		await serverFetch('menu');
		expect(headers()).toEqual({});
	});
});
