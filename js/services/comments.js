/**
 * Visitor comments: talks to the comments API in server.js.
 *
 *   GET  /api/exhibits/:exhibitId/comments
 *   POST /api/exhibits/:exhibitId/comments   { name, text }
 *
 * The API only exists when the site runs through `npm start`. On a static host
 * such as GitHub Pages the requests fail and the Comments tab says so.
 */

export const COMMENTS_ENABLED = true;
const API_BASE = '/api';

function commentsUrl(exhibitId) {
  return `${API_BASE}/exhibits/${encodeURIComponent(exhibitId)}/comments`;
}

/** Returns the comments for one exhibit, newest first. */
export async function fetchComments(exhibitId) {
  const res = await fetch(commentsUrl(exhibitId));
  if (!res.ok) throw new Error(`Could not load comments (${res.status})`);
  return res.json();
}

/** Sends a new comment and returns the saved comment. Throws with a readable message on failure. */
export async function postComment(exhibitId, { name, text }) {
  const res = await fetch(commentsUrl(exhibitId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, text }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Could not post comment (${res.status})`);
  return data;
}