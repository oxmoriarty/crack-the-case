import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { publishNextDailyCase } from '../core/post';
import { context } from '@devvit/web/server';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const result = await publishNextDailyCase({ force: true });
    if (result.skipped) {
      return c.json<UiResponse>(
        {
          showToast: 'No new case was published',
        },
        200
      );
    };

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${result.post.id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});
