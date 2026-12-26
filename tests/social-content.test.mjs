import assert from 'node:assert/strict';
import test from 'node:test';
import { postsAreDistinct } from '../lib/social-content.mjs';

test('rejects posts that repeat recent campaign copy', () => {
  const recentPost = 'A practical guide to connecting CRM and ERP workflows for growing teams.';
  const repeatedPost = 'A practical guide to connecting CRM and ERP workflows for growing teams.';

  assert.equal(postsAreDistinct([repeatedPost], [recentPost]), false);
});

test('accepts new copy with a distinct subject and wording', () => {
  const recentPost = 'A practical guide to connecting CRM and ERP workflows for growing teams.';
  const newPost = 'How mobile app testing can uncover navigation problems before launch.';

  assert.equal(postsAreDistinct([newPost], [recentPost]), true);
});

test('still rejects near-identical posts within one generated campaign', () => {
  const firstPost = 'Plan CRM and ERP workflows to connect business systems for growing teams.';
  const secondPost = 'Connect CRM and ERP workflows to plan business systems for growing teams.';

  assert.equal(postsAreDistinct([firstPost, secondPost]), false);
});
