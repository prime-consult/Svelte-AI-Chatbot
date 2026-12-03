import { kv } from '$lib/kv';

type RateLimitResult = {
	success: boolean;
	remaining: number;
	reset: number;
};

/**
 * Sliding fixed-window rate limit backed by Vercel KV.
 */
export async function rateLimit(
	key: string,
	limit = 20,
	windowSeconds = 60
): Promise<RateLimitResult> {
	const redisKey = `ratelimit:${key}`;
	const count = await kv.incr(redisKey);

	if (count === 1) {
		await kv.expire(redisKey, windowSeconds);
	}

	const ttl = await kv.ttl(redisKey);

	return {
		success: count <= limit,
		remaining: Math.max(0, limit - count),
		reset: ttl > 0 ? ttl : windowSeconds
	};
}
