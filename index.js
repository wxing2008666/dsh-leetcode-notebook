/**
 * Host half of the LeetCode Notebook bundle.
 *
 * The visible workspace is the browser module (`./client.js`). This half owns
 * the LeetCode calls, the Markdown review store, the local code runner, and the
 * optional AI coach. All of it is published as same-origin routes under
 * `/api/dsh-leetcode-notebook/*`, because a browser page cannot reach
 * leetcode.cn directly (CORS) and cannot write files in the review folder.
 */
import { registerRoutes } from './host/routes.mjs';

export const name = 'leetcode-notebook';

/** `connection` authenticates the routes and fences them behind the app. */
export const inject = ['connection'];

export function apply(ctx) {
  ctx.effect(() => registerRoutes(ctx), 'leetcode-notebook: /api/dsh-leetcode-notebook routes');
}
