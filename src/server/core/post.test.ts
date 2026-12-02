import { expect, vi } from 'vitest';
import { reddit, redis } from '@devvit/web/server';
import { test } from '../test';
import {
  getUtcDateString,
  publishInitialCase,
  publishNextDailyCase,
  resolveCaseNumberForRequest,
} from './post';

test('publishInitialCase creates Case #1 and sets daily metadata', async () => {
  const submitSpy = vi.spyOn(reddit, 'submitCustomPost');

  const result = await publishInitialCase();

  expect(result.caseNumber).toBe(1);
  expect(result.post.id).toBeTruthy();
  expect(submitSpy).toHaveBeenCalledWith({
    title: 'CASE #1\nThe Missing Master Key',
    postData: { caseNumber: 1 },
  });
  expect(await redis.get('subreddit:meta:activeCaseNumber')).toBe('1');
  expect(await redis.get('subreddit:meta:lastDailyPostDate')).toBe(getUtcDateString());
  expect(await redis.get(`post:${result.post.id}:caseNumber`)).toBe('1');

  submitSpy.mockRestore();
});

test('publishNextDailyCase skips duplicate post on same UTC day unless forced', async () => {
  const submitSpy = vi.spyOn(reddit, 'submitCustomPost');

  await redis.set('subreddit:meta:activeCaseNumber', '1');
  await redis.set('subreddit:meta:lastDailyPostDate', getUtcDateString());

  const skippedResult = await publishNextDailyCase();
  expect(skippedResult.skipped).toBe(true);
  expect(submitSpy).not.toHaveBeenCalled();

  const forcedResult = await publishNextDailyCase({ force: true });
  expect(forcedResult.skipped).toBe(false);
  if (!forcedResult.skipped) {
    expect(forcedResult.caseNumber).toBe(2);
  }
  expect(await redis.get('subreddit:meta:activeCaseNumber')).toBe('2');

  submitSpy.mockRestore();
});

test('publishNextDailyCase advances from yesterday and wraps after Case #40', async () => {
  await redis.set('subreddit:meta:activeCaseNumber', '40');
  await redis.set('subreddit:meta:lastDailyPostDate', '2026-01-01');

  const result = await publishNextDailyCase();
  expect(result.skipped).toBe(false);
  if (!result.skipped) {
    expect(result.caseNumber).toBe(1);
  }
  expect(await redis.get('subreddit:meta:activeCaseNumber')).toBe('1');
  expect(await redis.get('subreddit:meta:lastDailyPostDate')).toBe(getUtcDateString());
});

test('resolveCaseNumberForRequest returns per-post case number and falls back to 1 for legacy posts', async () => {
  await redis.set('post:t3_post3:caseNumber', '3');
  await redis.set('subreddit:meta:activeCaseNumber', '5');

  expect(await resolveCaseNumberForRequest('t3_post3')).toBe(3);
  expect(await resolveCaseNumberForRequest('t3_legacy_day1')).toBe(1);
});
