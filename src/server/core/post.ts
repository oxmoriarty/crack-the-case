import { context, reddit, redis } from '@devvit/web/server';
import { CASES, getCaseByNumber } from '../../shared/cases/cases';

const ACTIVE_CASE_KEY = 'subreddit:meta:activeCaseNumber';
const LAST_DAILY_POST_DATE_KEY = 'subreddit:meta:lastDailyPostDate';
const postCaseKey = (postId: string) => `post:${postId}:caseNumber`;

export const getUtcDateString = (date = new Date()): string => {
  return date.toISOString().slice(0, 10);
};

export const createPost = async (caseNumber = 1) => {
  const caseData = getCaseByNumber(caseNumber) ?? getCaseByNumber(1)!;
  const post = await reddit.submitCustomPost({
    title: `CASE #${caseData.caseNumber}\n${caseData.title}`,
    postData: {
      caseNumber: caseData.caseNumber,
    },
  });

  await redis.set(postCaseKey(post.id), caseData.caseNumber.toString());
  return post;
};

export const publishInitialCase = async () => {
  const todayUtc = getUtcDateString();
  const post = await createPost(1);
  await Promise.all([
    redis.set(ACTIVE_CASE_KEY, '1'),
    redis.set(LAST_DAILY_POST_DATE_KEY, todayUtc),
  ]);
  return { post, caseNumber: 1 };
};

export const publishNextDailyCase = async (options?: { force?: boolean }) => {
  const todayUtc = getUtcDateString();
  if (!options?.force) {
    const lastDate = await redis.get(LAST_DAILY_POST_DATE_KEY);
    if (lastDate === todayUtc) {
      return { skipped: true as const, reason: 'already_published_today' };
    }
  }

  const currentRaw = await redis.get(ACTIVE_CASE_KEY);
  const currentCase = currentRaw ? parseInt(currentRaw, 10) || 1 : 1;
  const nextCaseNumber = (currentCase % CASES.length) + 1;

  const post = await createPost(nextCaseNumber);
  await Promise.all([
    redis.set(ACTIVE_CASE_KEY, nextCaseNumber.toString()),
    redis.set(LAST_DAILY_POST_DATE_KEY, todayUtc),
  ]);

  return { skipped: false as const, post, caseNumber: nextCaseNumber };
};

export const resolveCaseNumberForRequest = async (postIdOverride?: string): Promise<number> => {
  const postDataCase = postIdOverride ? undefined : context.postData?.caseNumber;
  if (typeof postDataCase === 'number' && Number.isFinite(postDataCase)) {
    return postDataCase;
  }

  const targetPostId = postIdOverride ?? context.postId;
  if (targetPostId) {
    try {
      const storedForPost = await redis.get(postCaseKey(targetPostId));
      if (storedForPost) {
        const parsed = parseInt(storedForPost, 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          return parsed;
        }
      }
      // Legacy post created before per-post case tracking: keep it pinned to Case #1
      return 1;
    } catch {
      return 1;
    }
  }

  try {
    const metaVal = await redis.get(ACTIVE_CASE_KEY);
    if (metaVal) {
      return parseInt(metaVal, 10) || 1;
    }
  } catch {
    return 1;
  }

  return 1;
};
