#!/usr/bin/env node
// Push files to GitHub through the REST API.
//
// Why this exists: git's HTTPS transport can fail in confined environments
// (schannel: SEC_E_NO_CREDENTIALS) while the REST API still works over Node's fetch.
// So maintainers get a fallback that needs no git credentials on disk.
//
// Usage:
//   GH_TOKEN=<token> node --use-system-ca scripts/push-via-api.mjs "<commit message>" <file...>
//
// Behaviour:
//   - builds ONE commit containing every listed file, on top of the current main
//   - binary files are sent as base64, text files as utf8 (the tree API accepts both)
//   - updates refs/heads/main to the new commit (force), so history stays linear
//
// Requires a token with the repo scope (write access to this repository).
import { readFileSync } from 'node:fs';
import { basename, extname, relative, resolve } from 'node:path';

const OWNER = 'GOUZI-6';
const REPO = 'dsh-model-group';
const BRANCH = 'main';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;

const BINARY_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.ico', '.gif', '.zip', '.gz', '.tgz']);

const token = process.env.GH_TOKEN;
if (!token) {
  console.error('GH_TOKEN is not set. Create a token with the repo scope and pass it in the environment.');
  process.exit(2);
}

const [message, ...files] = process.argv.slice(2);
if (!message || files.length === 0) {
  console.error('usage: GH_TOKEN=<token> node scripts/push-via-api.mjs "<commit message>" <file...>');
  process.exit(2);
}

const HEADERS = {
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'Content-Type': 'application/json',
  'User-Agent': 'dsh-model-group-maintainer-tool',
};

async function api(path, method = 'GET', body) {
  const res = await fetch(API + path, {
    method,
    headers: HEADERS,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const err = new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 400)}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

const toRepoPath = (file) => {
  const rel = relative(process.cwd(), resolve(file)).replaceAll('\\', '/');
  if (rel.startsWith('..')) {
    throw new Error(`refusing to push ${file}: outside the repository working directory`);
  }
  return rel;
};

async function main() {
  // 1. Where is main right now?
  const ref = await api(`/git/ref/heads/${BRANCH}`);
  const parentSha = ref.object.sha;
  const parent = await api(`/git/commits/${parentSha}`);
  console.log(`main = ${parentSha.slice(0, 10)} (${basename(parent.message.split('\n')[0])})`);

  // 2. One tree entry per file, layered on the parent tree so untouched files survive.
  //    The tree API has no encoding field — it stores `content` verbatim — so binary
  //    files must go through the blobs API (which does accept encoding: base64) first.
  const entries = [];
  for (const file of files) {
    const path = toRepoPath(file);
    const ext = extname(path).toLowerCase();
    const raw = readFileSync(file);
    if (BINARY_EXT.has(ext)) {
      const blob = await api('/git/blobs', 'POST', { content: raw.toString('base64'), encoding: 'base64' });
      entries.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
      console.log(`  bin  ${path}  ${raw.length}B`);
    } else {
      entries.push({ path, mode: '100644', type: 'blob', content: raw.toString('utf8') });
      console.log(`  utf  ${path}  ${raw.length}B`);
    }
  }

  const tree = await api('/git/trees', 'POST', { base_tree: parent.tree.sha, tree: entries });
  console.log(`tree   = ${tree.sha.slice(0, 10)}`);

  // 3. Commit on top of the current main (never an orphan commit).
  const commit = await api('/git/commits', 'POST', {
    message,
    tree: tree.sha,
    parents: [parentSha],
  });
  console.log(`commit = ${commit.sha.slice(0, 10)}`);

  // 4. Move main.
  await api(`/git/refs/heads/${BRANCH}`, 'PATCH', { sha: commit.sha, force: true });
  console.log(`main   -> ${commit.sha}`);
  console.log(`\nPUSH_DONE ${commit.sha}`);
  console.log(`https://github.com/${OWNER}/${REPO}/commit/${commit.sha}`);
}

main().catch((error) => {
  console.error(`\nPUSH_FAIL ${error.message}`);
  process.exit(1);
});
