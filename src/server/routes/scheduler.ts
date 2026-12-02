import { context } from '@devvit/web/server';
import { Hono } from 'hono';
import type { TaskRequest, TaskResponse } from '@devvit/web/server';

import { publishNextDailyCase } from '../core/post';

export const scheduler = new Hono();

scheduler.post('/daily-case', async (c) => {
  try {
    const input = await c.req.json<TaskRequest>();
    const result = await publishNextDailyCase();

    if (result.skipped) {
      console.log(
        `Daily case task (${input.name}) skipped in ${context.subredditName}: ${result.reason}`
      );
    } else {
      console.log(
        `Daily case task (${input.name}) published Case #${result.caseNumber} in ${context.subredditName} (post ${result.post.id})`
      );
    }

    return c.json<TaskResponse>({}, 200);
  } catch (error) {
    console.error(`Error running daily-case scheduler task: ${error}`);
    return c.json<TaskResponse>({}, 500);
  }
});
