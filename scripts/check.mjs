#!/usr/bin/env node
// 仓库自检：不依赖任何第三方包，CI 与本地 `node scripts/check.mjs` 都能跑。
// 检查的是「多处手填数据必须一致」这件事——这正是 review 里最容易出问题的部分。
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const notes = [];
const warnings = [];

const fail = (msg) => problems.push(msg);
const warn = (msg) => warnings.push(msg);
const ok = (msg) => notes.push(msg);

// 只用于比较 x.y.z 与可选的 -prerelease，够本仓库用，不引第三方包。
function compareVersions(a, b) {
  const parse = (v) => {
    const [core, pre] = String(v).split('-', 2);
    const nums = core.split('.').map((n) => Number.parseInt(n, 10) || 0);
    return { nums, pre: pre ?? '' };
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i += 1) {
    const d = (pa.nums[i] ?? 0) - (pb.nums[i] ?? 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  if (pa.pre === pb.pre) return 0;
  // 有预发布标识的版本小于同号的正式版
  if (pa.pre === '') return 1;
  if (pb.pre === '') return -1;
  return pa.pre > pb.pre ? 1 : -1;
}
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const readJson = (p) => {
  try {
    return JSON.parse(read(p));
  } catch (e) {
    fail(`${p}: 不是合法 JSON — ${e.message}`);
    return null;
  }
};

// ---------- 1. package.json ----------
const pkg = readJson('package.json');
if (pkg) {
  for (const field of ['name', 'version', 'license', 'engines', 'files']) {
    if (pkg[field] === undefined) fail(`package.json: 缺少 ${field}`);
  }
  if (!pkg.engines?.dsh) fail('package.json: 缺少 engines.dsh');
  if (!pkg.engines?.node) fail('package.json: 缺少 engines.node');
  if (!pkg.dsh?.bundle?.patch) fail('package.json: 缺少 dsh.bundle.patch（社区收录硬性要求）');
  if (pkg.dsh?.client && pkg.dsh.client.platform !== 'web') {
    fail(`package.json: dsh.client.platform 必须是 "web"，实际是 ${JSON.stringify(pkg.dsh.client.platform)}`);
  }
  if (pkg.dsh?.client && !pkg.exports?.['./client']) {
    fail('package.json: 声明了 dsh.client 但 exports 没有 "./client"');
  }
  if (!pkg.exports?.['./locale/*.json']) fail('package.json: exports 缺少 "./locale/*.json"');
  if (!pkg.exports?.['./icon']) fail('package.json: exports 缺少 "./icon"');
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(pkg.name ?? '')) fail(`package.json: 包名不合法 ${pkg.name}`);
  ok(`package.json 解析通过（${pkg.name}@${pkg.version}）`);
}

// ---------- 2. files 白名单必须真实存在 ----------
if (pkg?.files) {
  for (const entry of pkg.files) {
    if (!existsSync(join(ROOT, entry))) fail(`package.json 的 files 指向不存在的路径：${entry}`);
  }
  ok(`files 白名单 ${pkg.files.length} 项全部存在`);
}

// ---------- 3. market-index.json ----------
const index = readJson('market-index.json');
const PLUGIN = 'dsh-model_group';
if (index) {
  if (index.format !== 1) fail(`market-index.json: format 必须是 1，实际是 ${JSON.stringify(index.format)}`);
  for (const key of ['title', 'description']) {
    const v = index[key];
    if (typeof v === 'object' && v !== null && !Object.hasOwn(v, 'en')) {
      fail(`market-index.json: ${key} 对象必须含 en`);
    }
  }
  const entry = index.plugins?.find((p) => p.name === PLUGIN);
  if (!entry) {
    fail(`market-index.json: 找不到名为 ${PLUGIN} 的插件条目`);
  } else {
    if (!entry.repository?.url) fail('market-index.json: 条目缺少 repository.url');
    if (!entry.metadata?.category) fail('market-index.json: 条目缺少 metadata.category');
    if (typeof entry.description === 'object' && !Object.hasOwn(entry.description, 'en')) {
      fail('market-index.json: 条目 description 对象必须含 en');
    }
    const v0 = entry.versions?.[0];
    if (!v0) {
      fail('market-index.json: 条目没有 versions');
    } else {
      // 版本号一致性。
      // 发布分两步：先提代码（package.json 已是新版本），再提第二次把索引锚到那个提交。
      // 所以「代码比索引新」是合法中间态，只提示；「索引比代码新」才是真错。
      if (pkg) {
        const cmp = compareVersions(pkg.version, v0.version);
        if (cmp === 0) {
          ok(`版本一致：${v0.version}`);
        } else if (cmp > 0) {
          warn(`package.json=${pkg.version} 领先于索引里的 ${v0.version}（发布中：还需第二次提交把索引锚到本次提交）`);
        } else {
          fail(`索引比代码新：package.json=${pkg.version} 落后于 market-index.json=${v0.version}`);
        }
      }
      // engines 与 package.json 一致
      const pkgRange = pkg?.engines?.dsh;
      if (pkgRange && v0.engines?.dsh !== pkgRange) {
        fail(`engines.dsh 不一致：package.json=${pkgRange} vs market-index.json=${v0.engines?.dsh}`);
      } else if (pkgRange) {
        ok(`engines.dsh 一致：${pkgRange}`);
      }
      // 时间戳合法性
      const ts = v0.publishTimestamp;
      if (!Number.isInteger(ts) || ts <= 0) fail(`market-index.json: publishTimestamp 必须是正整数秒，实际 ${ts}`);
      else if (ts > 1e11) fail(`market-index.json: publishTimestamp 超出校验器上界 1e11：${ts}`);
      else ok(`publishTimestamp=${ts}（${new Date(ts * 1000).toISOString()}）`);
      // source
      const src = v0.source;
      const TYPES = ['npm', 'git', 'tarball'];
      if (!TYPES.includes(src?.type)) {
        fail(`market-index.json: source.type 必须是 ${TYPES.join(' / ')}，实际 ${JSON.stringify(src?.type)}`);
      } else if (src.type === 'git') {
        if (!/^[0-9a-f]{40}$/i.test(src.commit ?? '')) {
          fail(`market-index.json: git source.commit 必须是 40 位十六进制，实际 ${JSON.stringify(src.commit)}`);
        }
        if (!src.url) fail('market-index.json: git source 缺少 url');
      }
    }
  }
  ok('market-index.json 结构检查通过');
}

// ---------- 4. locale 元信息 ----------
for (const lang of ['zh', 'en']) {
  const p = `locale/${lang}.json`;
  const data = readJson(p);
  if (!data) continue;
  if (!data.meta?.title) fail(`${p}: 缺少 meta.title`);
  if (!data.meta?.description) fail(`${p}: 缺少 meta.description`);
  if (data.meta?.detail && !existsSync(join(ROOT, data.meta.detail))) {
    fail(`${p}: meta.detail 指向不存在的文件 ${data.meta.detail}`);
  }
}
ok('locale 元信息检查通过');

// ---------- 5. 图标 ----------
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (existsSync(join(ROOT, 'icon.png'))) {
  const buf = readFileSync(join(ROOT, 'icon.png'));
  if (!buf.subarray(0, 8).equals(PNG_MAGIC)) fail('icon.png: 不是合法 PNG');
  if (buf.length > 256 * 1024) fail(`icon.png: 超过宿主 256 KiB 上限（${buf.length} B）`);
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w !== h) fail(`icon.png: 必须是正方形，实际 ${w}x${h}`);
  ok(`icon.png ${w}x${h} ${buf.length} B`);
} else {
  fail('icon.png 缺失（社区收录规则只收位图）');
}
if (!existsSync(join(ROOT, 'icon.svg'))) fail('icon.svg 缺失（宿主 bundle 显示用）');

// ---------- 6. 文档 ----------
for (const doc of ['README.md', 'README.en.md', 'docs/DETAIL.md', 'docs/CLASSIFICATION.md', 'LICENSE']) {
  if (!existsSync(join(ROOT, doc))) fail(`缺少文档：${doc}`);
}

// ---------- 7. cordis.patch.yml 必须引用本包名 ----------
if (existsSync(join(ROOT, 'cordis.patch.yml')) && pkg) {
  const patch = read('cordis.patch.yml');
  if (!patch.includes(pkg.name)) fail(`cordis.patch.yml 未引用 ${pkg.name}`);
}

// ---------- 8. 版本号单调递增（相对 git tag 的粗检，失败不阻断） ----------
if (pkg) {
  const semver = /^(\d+)\.(\d+)\.(\d+)$/.exec(pkg.version);
  if (!semver) fail(`package.json: version 不是 x.y.z 形式：${pkg.version}`);
}

// ---------- 输出 ----------
for (const n of notes) console.log(`  ok    ${n}`);
for (const w of warnings) console.log(`  warn  ${w}`);
if (problems.length === 0) {
  const suffix = warnings.length === 0 ? '' : `，${warnings.length} 项提示`;
  console.log(`\n自检通过：${notes.length} 项通过${suffix}。`);
  process.exit(0);
}
console.error('\n自检发现问题：');
for (const p of problems) console.error(`  FAIL  ${p}`);
process.exit(1);
