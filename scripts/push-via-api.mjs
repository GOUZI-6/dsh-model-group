// Push files to GitHub via REST API (git http transport is broken in this sandbox).
// Usage: GH_TOKEN=<token> node --use-system-ca .tmp-push-github.mjs <commit-message> <file1> <file2> ...
// Strategy A: inline-content tree (works even on empty repo) -> commit -> ref.
// Strategy B (fallback): per-file Contents API commits.
const OWNER = 'GOUZI-6', REPO = 'dsh-model-group';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const token = process.env.GH_TOKEN;
if (!token) { console.error('NO_TOKEN'); process.exit(2); }

const [msg, ...files] = process.argv.slice(2);
if (!msg || files.length === 0) { console.error('usage: node push.mjs <msg> <files...>'); process.exit(2); }

const H = {
  'Authorization': `Bearer ${token}`,
  'Accept': 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'Content-Type': 'application/json',
  'User-Agent': 'dsh-push-script',
};

async function api(path, method = 'GET', body) {
  const res = await fetch(API + path, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  if (!res.ok) {
    const err = new Error(`API ${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`);
    err.status = res.status; throw err;
  }
  return json;
}

const fs = await import('node:fs');

async function pushViaTree(msg, files) {
  const entries = files.map((f) => ({
    path: f.replace(/\\/g, '/'),
    mode: '100644',
    type: 'blob',
    content: fs.readFileSync(f, 'utf8'),
  }));
  const tree = await api('/git/trees', 'POST', { tree: entries });
  console.log('tree ok:', tree.sha.slice(0, 10));
  const commit = await api('/git/commits', 'POST', { message: msg, tree: tree.sha, parents: [] });
  console.log('commit ok:', commit.sha.slice(0, 10));
  await api('/git/refs', 'POST', { ref: 'refs/heads/main', sha: commit.sha });
  console.log('ref created: main ->', commit.sha.slice(0, 10));
  return commit.sha;
}

async function pushViaContents(msg, files) {
  let lastSha = null;
  for (const f of files) {
    const p = f.replace(/\\/g, '/');
    const r = await api(`/contents/${p}`, 'PUT', {
      message: `${msg} (${p})`,
      content: fs.readFileSync(f).toString('base64'),
      branch: 'main',
    });
    lastSha = r.commit.sha;
    console.log('contents ok:', p, '->', lastSha.slice(0, 10));
  }
  return lastSha;
}

async function main() {
  let sha;
  try {
    sha = await pushViaTree(msg, files);
    console.log('PUSH_DONE', sha, '(via tree)');
  } catch (e) {
    console.log('tree strategy failed:', e.message);
    console.log('falling back to contents api...');
    sha = await pushViaContents(msg, files);
    console.log('PUSH_DONE', sha, '(via contents)');
  }
}
main().catch((e) => { console.error('PUSH_FAIL:', e.message); process.exit(1); });
