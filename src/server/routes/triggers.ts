import { context } from '@devvit/web/server';
import { Hono } from 'hono';
import type {
  OnAppInstallRequest,
  OnAppUpgradeRequest,
  TriggerResponse,
} from '@devvit/web/shared';

import { publishInitialCase, publishNextDailyCase } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const { post, caseNumber } = await publishInitialCase();

    const input = await c.req.json<OnAppInstallRequest>();

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Post created for Case #${caseNumber} in subreddit ${context.subredditName} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post on install: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to create post',
      },
      400
    );
  }
});

triggers.post('/on-app-upgrade', async (c) => {
  try {
    const input = await c.req.json<OnAppUpgradeRequest>();
    const result = await publishNextDailyCase();

    if (result.skipped) {
      return c.json<TriggerResponse>(
        {
          status: 'success',
          message: `Upgrade complete in ${context.subredditName}; today's daily case already published (trigger: ${input.type})`,
        },
        200
      );
    }

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Published Case #${result.caseNumber} in subreddit ${context.subredditName} with id ${result.post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error handling app upgrade: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to publish daily case on upgrade',
      },
      400
    );
  }
});
