const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const {
  PUBLIC_EMAIL_OUTPUT_PATHS,
  rewritePublicEmailDocument,
} = require("./rewrite-public-email-links.cjs");

const distDir = path.resolve(__dirname, "..", "dist");
const blogRoot = path.resolve(__dirname, "..");
const astroConfigPath = path.join(blogRoot, "astro.config.mjs");
const localeConfigPath = path.join(blogRoot, "src", "i18n", "locale-config.ts");
const englishUpdatesPath = path.join(blogRoot, "src", "content", "updates", "en.json");
const expectedUpdateVersions = JSON.parse(
  fs.readFileSync(englishUpdatesPath, "utf8"),
).weeks.flatMap((week) => week.versions.map((release) => release.version));
const qlabDemoScriptPath = path.join(
  blogRoot,
  "qlab-subtitles-demo-assets",
  "create-qlab-subtitles-from-excel.applescript",
);
const qlabDemoZipPath = path.join(
  blogRoot,
  "public",
  "blog-13-qlab-subtitles-demo-assets.zip",
);
const qlabDemoZipEntry =
  "qlab-subtitles-demo-assets/create-qlab-subtitles-from-excel.applescript";

function extractQuotedValues(source, regex, label) {
  const match = source.match(regex);
  if (!match) {
    throw new Error(`Missing ${label} policy declaration.`);
  }
  return [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]).sort();
}

function assertSameStringSet(actual, expected, message) {
  const actualText = actual.join(",");
  const expectedText = expected.join(",");
  if (actualText !== expectedText) {
    throw new Error(
      `${message}\nActual: ${actualText}\nExpected: ${expectedText}`,
    );
  }
}

function collectFiles(dir, predicate, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, predicate, acc);
      continue;
    }
    if (predicate(fullPath)) {
      acc.push(fullPath);
    }
  }
  return acc;
}

function readImageMagic(fullPath) {
  const file = fs.openSync(fullPath, "r");
  const bytes = Buffer.alloc(12);
  try {
    fs.readSync(file, bytes, 0, bytes.length, 0);
    return bytes;
  } finally {
    fs.closeSync(file);
  }
}

function isGifMagic(bytes) {
  return bytes.subarray(0, 6).equals(Buffer.from("GIF89a")) ||
    bytes.subarray(0, 6).equals(Buffer.from("GIF87a"));
}

function isWebpMagic(bytes) {
  return bytes.subarray(0, 4).equals(Buffer.from("RIFF")) &&
    bytes.subarray(8, 12).equals(Buffer.from("WEBP"));
}

function assertImageMagic(relativePath, predicate, message) {
  const fullPath = path.join(distDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing expected built image: ${relativePath}`);
  }
  if (!predicate(readImageMagic(fullPath))) {
    throw new Error(`${message}\nChecked file: ${relativePath}`);
  }
}

function assertNoMatch(files, pattern, message) {
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    if (pattern.test(content)) {
      throw new Error(
        `${message}\nMatched in: ${path.relative(distDir, file)}`,
      );
    }
  }
}

function assertHasMatch(files, pattern, message) {
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    if (pattern.test(content)) {
      return;
    }
  }
  throw new Error(message);
}

function assertFileHasMatch(relativePath, pattern, message) {
  const fullPath = path.join(distDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing expected built blog file: ${relativePath}`);
  }
  const content = fs.readFileSync(fullPath, "utf8");
  if (!pattern.test(content)) {
    throw new Error(`${message}\nChecked file: ${relativePath}`);
  }
}

function assertFileHasNoMatch(relativePath, pattern, message) {
  const fullPath = path.join(distDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing expected built blog file: ${relativePath}`);
  }
  const content = fs.readFileSync(fullPath, "utf8");
  if (pattern.test(content)) {
    throw new Error(`${message}\nMatched in file: ${relativePath}`);
  }
}

function assertFileMatchCount(relativePath, pattern, expectedCount, message) {
  const fullPath = path.join(distDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing expected built blog file: ${relativePath}`);
  }
  const content = fs.readFileSync(fullPath, "utf8");
  const matches = content.match(pattern) ?? [];
  if (matches.length !== expectedCount) {
    throw new Error(
      `${message}\nExpected ${expectedCount}, found ${matches.length} in file: ${relativePath}`,
    );
  }
}

function assertQlabDemoScriptTargetsActiveCueList(source, label) {
  if (!/set destinationCueList to current cue list/.test(source)) {
    throw new Error(`${label} does not capture QLab's active cue list.`);
  }
  if (/first cue list/.test(source)) {
    throw new Error(`${label} still targets QLab's first cue list.`);
  }
  const destinationUses =
    source.match(/makeCueInGroup\("group", destinationCueList\)/g) ?? [];
  if (destinationUses.length !== 2) {
    throw new Error(
      `${label} must route subtitle and final-clear Groups to the captured active cue list.`,
    );
  }
}

if (!fs.existsSync(distDir)) {
  throw new Error(
    "Blog dist/ does not exist. Run `npm run build --prefix blog` first.",
  );
}

assertQlabDemoScriptTargetsActiveCueList(
  fs.readFileSync(qlabDemoScriptPath, "utf8"),
  "QLab companion AppleScript source",
);
const zippedQlabDemoScript = execFileSync(
  "unzip",
  ["-p", qlabDemoZipPath, qlabDemoZipEntry],
  { encoding: "utf8" },
);
assertQlabDemoScriptTargetsActiveCueList(
  zippedQlabDemoScript,
  "QLab companion ZIP AppleScript",
);

const astroConfigSource = fs.readFileSync(astroConfigPath, "utf8");
const localeConfigSource = fs.readFileSync(localeConfigPath, "utf8");
assertSameStringSet(
  extractQuotedValues(
    astroConfigSource,
    /const BLOG_INDEXED_LOCALES = new Set\(\[([\s\S]*?)\]\);/,
    "Astro indexed-locale sitemap filter",
  ),
  extractQuotedValues(
    localeConfigSource,
    /export const BLOG_INDEXED_LOCALES = \[([\s\S]*?)\] as const/,
    "indexed blog locales",
  ),
  "Astro sitemap indexed-locale filter drifted from blog locale-config.",
);
assertSameStringSet(
  extractQuotedValues(
    astroConfigSource,
    /const BLOG_SECONDARY_LOCALES = new Set\(\[([\s\S]*?)\]\);/,
    "Astro secondary-locale sitemap filter",
  ),
  extractQuotedValues(
    localeConfigSource,
    /export const BLOG_SECONDARY_LOCALES = \[([\s\S]*?)\] as const/,
    "secondary blog locales",
  ),
  "Astro sitemap secondary-locale filter drifted from blog locale-config.",
);
assertSameStringSet(
  extractQuotedValues(
    astroConfigSource,
    /const BLOG_ALL_LOCALE_INDEXED_SLUGS = new Set\(\[([\s\S]*?)\]\);/,
    "Astro all-locale indexed slug filter",
  ),
  extractQuotedValues(
    localeConfigSource,
    /export const BLOG_ALL_LOCALE_INDEXED_SLUGS = \[([\s\S]*?)\] as const/,
    "all-locale indexed blog slugs",
  ),
  "Astro sitemap all-locale indexed slug filter drifted from blog locale-config.",
);

const htmlFiles = collectFiles(distDir, (file) => file.endsWith(".html"));
const cssFiles = collectFiles(distDir, (file) => file.endsWith(".css"));
const jsFiles = collectFiles(distDir, (file) => file.endsWith(".js"));
const xmlFiles = collectFiles(distDir, (file) => file.endsWith(".xml"));
const textFiles = [...htmlFiles, ...cssFiles, ...xmlFiles];
for (const file of htmlFiles) {
  const footer = fs.readFileSync(file, "utf8").match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0];
  if (!footer) continue;
  for (const policy of ["terms", "privacy", "viewer-agreement"]) {
    assert.ok(footer.includes(`href="https://pockitle.com/${policy}"`),
      `Built footer still uses a retired legal address: ${path.relative(distDir, file)} (${policy})`);
  }
}
const assetDir = path.join(distDir, '_astro');
const imageFiles = fs.existsSync(assetDir)
  ? collectFiles(assetDir, (file) => /\.(?:gif|webp)$/i.test(file))
  : [];
const redirectsFile = path.join(distDir, "_redirects");
const headersFile = path.join(distDir, "_headers");
const sitemapText = xmlFiles
  .filter((file) => path.basename(file).startsWith("sitemap"))
  .map((file) => fs.readFileSync(file, "utf8"))
  .join("\n");

assertFileHasMatch(
  "index.html",
  /class="language-selector"/,
  "The English Blog header must expose the language selector when localized pages are available.",
);
assertHasMatch(
  cssFiles,
  /\.signup-btn\[data-astro-cid-[^\]]+\]\{[^}]*padding:\.5rem 1rem/,
  "The Blog Sign Up button must retain the spacing used by the main-site header.",
);

for (const locale of [
  "en",
  "ar",
  "de",
  "es",
  "fr",
  "id",
  "it",
  "ja",
  "ko",
  "pl",
  "pt",
  "ru",
  "th",
  "tr",
  "uk",
  "vi",
  "zh-CN",
  "zh-TW",
]) {
  const indexPath = path.join(distDir, ...(locale === "en" ? [] : [locale]), "index.html");
  const html = fs.readFileSync(indexPath, "utf8");
  for (const number of [23, 24]) {
    const card = html.match(new RegExp(`<img\\b[^>]+src="[^"]*blog-${number}\\.[^"]+"[^>]*>`))?.[0];
    assert.ok(card?.includes("hero-frame-preserved"), `${locale} Blog${number} card must preserve the full artwork.`);
  }
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? "";
  const characterCount = Array.from(description.replace(/&[^;]+;/g, "x")).length;
  const isCjk = ["ja", "ko", "zh-CN", "zh-TW"].includes(locale);
  const minimum = isCjk ? 60 : 120;
  const maximum = isCjk ? 100 : 160;

  if (characterCount < minimum || characterCount > maximum) {
    throw new Error(
      `Blog ${locale} index description must stay within ${minimum}-${maximum} characters; found ${characterCount}.`,
    );
  }
}

for (const locale of [
  "en", "ar", "de", "es", "fr", "id", "it", "ja", "ko", "pl", "pt", "ru", "th", "tr", "uk", "vi", "zh-CN", "zh-TW",
]) {
  const localePrefix = locale === "en" ? [] : [locale];
  const updatesPath = path.join(...localePrefix, "updates", "index.html");
  const updates = JSON.parse(fs.readFileSync(path.join(blogRoot, "src/content/updates", `${locale}.json`), "utf8"));
  const knownIssueCount = updates.weeks.flatMap((week) => week.versions).reduce((count, release) => count + (release.knownIssues?.length || 0), 0);
  const renderedUpdates = fs.readFileSync(path.join(distDir, updatesPath), "utf8");
  assert.equal((renderedUpdates.match(/class="change-item is-known-issue"/g) || []).length, knownIssueCount, `${locale} must render every prepared known issue.`);
  assertFileHasMatch(
    updatesPath,
    /"@type":"CollectionPage"/,
    `Missing CollectionPage structured data on the ${locale} Product Updates page.`,
  );
  for (const version of expectedUpdateVersions) {
    assertFileHasMatch(
      updatesPath,
      new RegExp(`id="${version.replace(".", "-").toLowerCase()}"`),
      `Missing ${version} anchor on the ${locale} Product Updates page.`,
    );
    assertFileHasNoMatch(
      path.join(...localePrefix, "index.html"),
      new RegExp(version.replace(".", "\\.")),
      `Product Update ${version} leaked into the ${locale} article index.`,
    );
  }
}

if (!/https:\/\/surtitlelive\.com\/blog\/updates\//.test(sitemapText)) {
  throw new Error("English Product Updates URL is missing from the sitemap.");
}
if (!/https:\/\/surtitlelive\.com\/blog\/zh-TW\/updates\//.test(sitemapText)) {
  throw new Error("Localized Product Updates URLs are missing from the sitemap.");
}

for (const filePath of htmlFiles) {
  const content = fs.readFileSync(filePath, "utf8");
  const canonical = content.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
  if (path.basename(filePath) !== "404.html" && canonical?.startsWith("https://surtitlelive.com/blog/")) {
    const relative = path.relative(distDir, filePath).replace(/\\/g, "/");
    assert.equal(canonical, `https://surtitlelive.com/blog/${relative.replace(/index\.html$/, "")}`, `Canonical differs from built route: ${relative}`);
    for (const [, href] of content.matchAll(/<link\b(?=[^>]*hreflang=)[^>]*href="([^"]+)"/g)) {
      const target = new URL(href);
      assert.equal(target.origin, "https://surtitlelive.com", `Unexpected blog hreflang origin: ${href}`);
      assert.ok(target.pathname.startsWith("/blog/"), `Unexpected blog hreflang path: ${href}`);
      assert.ok(fs.existsSync(path.join(distDir, target.pathname.slice(6), "index.html")), `Missing hreflang destination: ${href}`);
    }
    assert.doesNotMatch(content, /href="https:\/\/surtitlelive\.com\/(?:privacy|terms|viewer-agreement)(?:[/?#"])/, `Retired legal link: ${relative}`);
  }
  const jsonLdCount = (
    content.match(/<script type="application\/ld\+json">/g) || []
  ).length;
  if (jsonLdCount > 1) {
    throw new Error(
      `Detected duplicate JSON-LD script blocks in built blog HTML: ${path.relative(distDir, filePath)}`,
    );
  }
}

assertNoMatch(
  textFiles,
  /\/blog\/blog\/fonts\/atkinson-(regular|bold)\.woff/,
  "Detected double-prefixed blog font URL.",
);

for (const filePath of imageFiles) {
  const relativePath = path.relative(distDir, filePath);
  const bytes = readImageMagic(filePath);
  if (/\.gif$/i.test(filePath)) {
    if (!isGifMagic(bytes)) {
      throw new Error(`Built GIF has non-GIF magic bytes: ${relativePath}`);
    }
  } else if (!isWebpMagic(bytes)) {
    throw new Error(`Built WebP has non-WebP magic bytes: ${relativePath}`);
  }
}

const inspectorPages = htmlFiles.filter(file => path.basename(path.dirname(file)) === "13-quick-qlab-subtitles-from-excel-txt");
assert.equal(inspectorPages.length, 18);
for (const file of inspectorPages) {
  assertFileHasMatch(path.relative(distDir, file), /src="\/blog\/_astro\/blog-13-4\.webp"/, "Missing animated WebP");
}
assertNoMatch(htmlFiles, /src="[^"]*blog-13-4\.gif"/, "Legacy QLab GIF in article HTML");
assertNoMatch(htmlFiles, /src="\/blog\/_astro\/blog-(?:10-1|20-[12]|24-language-access-infographic|26-line-discussion|29-audience)\.[^"]*\.png"/,
  "An oversized original PNG was served instead of its optimized variant.");
assertImageMagic(
  path.join('_astro', 'blog-13-4.webp'),
  isWebpMagic,
  'The animated QLab demo must remain a real WebP asset.',
);
assertFileHasMatch(
  path.join('13-quick-qlab-subtitles-from-excel-txt', 'index.html'),
  /<video\b[^>]*controls[^>]*poster="https:\/\/surtitlelive\.com\/images\/qlab\/station-drag-to-qlab-poster\.jpg"/,
  'The English QLab article must retain the reviewed Station video and poster.',
);

assertNoMatch(
  textFiles,
  /\$\{(?:regularFontUrl|boldFontUrl)\}/,
  "Detected unresolved font template placeholder in built blog output.",
);

assertHasMatch(
  textFiles,
  /(?:https:\/\/surtitlelive\.com)?\/blog\/fonts\/atkinson-regular\.woff/,
  "Missing canonical regular font URL in built blog output.",
);

assertHasMatch(
  textFiles,
  /(?:https:\/\/surtitlelive\.com)?\/blog\/fonts\/atkinson-bold\.woff/,
  "Missing canonical bold font URL in built blog output.",
);

assertNoMatch(
  textFiles,
  /src:url\(\/fonts\/atkinson-(regular|bold)\.woff\)/,
  "Detected root-only font URL in built blog CSS.",
);

assertNoMatch(
  htmlFiles,
  /https:\/\/www\.surtitlelive\.com/,
  "Detected deprecated www.surtitlelive.com host in built blog HTML.",
);

assertNoMatch(
  htmlFiles,
  /info@(?:surtitlelive|pockitle)\.com|\/cdn-cgi\/l\/email-protection|data-cfemail/i,
  "Detected an email address that Cloudflare can rewrite into an internal /cdn-cgi 404.",
);

const publicEmailOutputFiles = new Set(
  PUBLIC_EMAIL_OUTPUT_PATHS.map((relativePath) =>
    path.join(distDir, relativePath),
  ),
);
for (const unsafeFixture of [
  '<script type="application/ld+json">{"email":"info@surtitlelive.com"}</script>',
  '<script>const email="info@surtitlelive.com"</script>',
  '<meta content="info@surtitlelive.com">',
  '<a href="mailto:info@surtitlelive.com?subject=Help">Email</a>',
  '<a href="mailto:info@surtitlelive.com">info@surtitlelive.com</a>',
]) {
  assert.throws(
    () => rewritePublicEmailDocument(unsafeFixture, "contract-fixture.html"),
    /obsolete public email/,
  );
}
for (const relativePath of PUBLIC_EMAIL_OUTPUT_PATHS) {
  const steno = relativePath.includes("25-pockitle-live-stenotype-input-plover");
  const html = fs.readFileSync(path.join(distDir, relativePath), "utf8");
  if (!steno) {
    assert.doesNotMatch(html, /data-stl-email-local|info \[at\] surtitlelive \[dot\] com/, relativePath);
    continue;
  }
  const expected = '<span class="stl-public-email" data-stl-email-local="info" data-stl-email-domain-parts="pockitle,com">info [at] pockitle [dot] com</span>';
  assert.equal(html.split(expected).length - 1, 2, relativePath + " must retain both readable email fallbacks");
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
    .flatMap(match => JSON.parse(match[1]));
  const faq = schemas.find(schema => schema["@type"] === "FAQPage");
  assert.ok(faq?.mainEntity.some(item => item.acceptedAnswer.text.includes("mailto:info@pockitle.com")), relativePath);
  assertFileHasMatch(
    relativePath,
    /<script type="module" src="\/blog\/_astro\/BlogPost[^" ]+\.js"><\/script>/,
    "Missing the client-side clickable email restoration.",
  );
}

assertHasMatch(
  jsFiles,
  /\.href=`mailto:\$\{[^}]+\}`,[^;]{0,120}\.textContent=/,
  "Built BlogPost client bundle is missing the reviewed clickable email restoration.",
);

assertNoMatch(
  htmlFiles.filter((file) => !publicEmailOutputFiles.has(file)),
  /<span class="stl-public-email" data-stl-email-local="info" data-stl-email-domain-parts="(?:surtitlelive|pockitle),com">/,
  "Detected a public email placeholder in an unrelated blog output.",
);

if (/https:\/\/blog\.surtitlelive\.com\/sitemap-index\.xml/.test(sitemapText)) {
  throw new Error(
    "Detected blog-origin sitemap host. Blog sitemap URLs must use apex /blog/*.",
  );
}

if (
  !sitemapText.includes(
    "https://surtitlelive.com/blog/7-geometry-of-dramatic-parsing/",
  )
) {
  throw new Error("Missing English blog article from sitemap.");
}

const permanentlyRemovedPockitleDemoArticle = "17-how-pockitle-live-caption-demo-works";
if (
  sitemapText.includes(
    `https://surtitlelive.com/blog/${permanentlyRemovedPockitleDemoArticle}/`,
  ) ||
  fs.existsSync(path.join(distDir, permanentlyRemovedPockitleDemoArticle, "index.html"))
) {
  throw new Error("Permanently removed Pockitle demo article must never be published.");
}

for (const locale of [
  "ar",
  "de",
  "es",
  "fr",
  "id",
  "it",
  "ja",
  "ko",
  "pl",
  "pt",
  "ru",
  "th",
  "tr",
  "uk",
  "vi",
  "zh-CN",
  "zh-TW",
]) {
  if (
    !sitemapText.includes(
      `https://surtitlelive.com/blog/${locale}/7-geometry-of-dramatic-parsing/`,
    )
  ) {
    throw new Error(
      `Missing reviewed localized blog article from sitemap: ${locale}/7-geometry-of-dramatic-parsing`,
    );
  }
}

assertNoMatch(
  textFiles,
  /Machine-translated|English text prevails|SurtitleLive Blog \([a-z][a-z-]*\)|>Blog \([a-z][a-z-]*\)</i,
  "Detected informal localized blog copy or locale-code labels in built blog output.",
);

assertNoMatch(
  htmlFiles,
  /<pre><code class="language-(markdown|md)">|```markdown|&lt;script type=(?:&quot;|")application\/ld\+json|&lt;script\s+type=(?:&quot;|")application\/ld\+json/i,
  "Detected escaped markdown fence or JSON-LD script rendered as article body content.",
);

assertNoMatch(
  htmlFiles,
  /cdn\.jsdelivr\.net\/npm\/mermaid|unpkg\.com\/mermaid/i,
  "Detected mutable third-party Mermaid runtime; diagrams must use the lockfile-pinned local bundle.",
);

assertNoMatch(
  htmlFiles,
  /import\s+[A-Za-z_$][\w$]*\s+from\s+(?:&#39;|')\.\/[^<]+?\.(?:avif|gif|jpe?g|png|webp)(?:&#39;|')|src=\{[A-Za-z_$][\w$]*\.src\}/i,
  "Detected unresolved MDX image import or image expression in built blog HTML.",
);

assertNoMatch(
  htmlFiles,
  /src="\.\/[^"]+\.(?:avif|gif|jpe?g|png|webp)"/i,
  "Detected unresolved relative article image URL in built blog HTML.",
);

assertNoMatch(
  htmlFiles,
  /<meta property="og:image" content="https:\/\/surtitlelive\.com\/blog\/(?:ar|de|es|fr|id|it|ja|ko|pl|pt|ru|th|tr|uk|vi|zh-CN|zh-TW)\/[^"]+\.(?:avif|gif|jpe?g|png|webp)"/i,
  "Detected localized preview image URL that bypasses the Astro asset pipeline.",
);

assertNoMatch(
  htmlFiles,
  /src="\/blog\/logo\/pockitle-cue-logo-header-480w\.png/,
  "Detected blog-origin logo URL. Use the canonical main-site logo URL instead.",
);

assertHasMatch(
  htmlFiles,
  /src="https:\/\/surtitlelive\.com\/logo\/pockitle-cue-logo-header-480w\.png"/,
  "Missing canonical main-site logo URL in built blog HTML.",
);

assertNoMatch(
  htmlFiles,
  /https:\/\/surtitlelive\.com\/logo\.png/,
  "Detected obsolete root logo URL. Use the canonical Pockitle Cue logo on surtitlelive.com.",
);

assertHasMatch(
  htmlFiles,
  /"logo":\{"@type":"ImageObject","url":"https:\/\/surtitlelive\.com\/logo\/pockitle-logo-full-transparent\.png"\}/,
  "Missing canonical publisher logo URL in BlogPosting JSON-LD.",
);

for (const articlePath of [
  "14-fringe-theatre-accessibility-captions-surtitles-support-2026/index.html",
  "zh-TW/14-fringe-theatre-accessibility-captions-surtitles-support-2026/index.html",
]) {
  assertFileHasMatch(
    articlePath,
    /SurtitleLive is now Pockitle Cue\./,
    "Missing shared rename notice on a historical blog article.",
  );
}

if (!fs.existsSync(redirectsFile)) {
  throw new Error(
    "Missing Cloudflare Pages _redirects file in built blog output.",
  );
}

if (!fs.existsSync(headersFile)) {
  throw new Error(
    "Missing Cloudflare Pages _headers file in built blog output.",
  );
}

const notFoundFile = path.join(distDir, "404.html");
if (!fs.existsSync(notFoundFile)) {
  throw new Error("Missing the static Cloudflare Pages 404 document.");
}
assertFileHasMatch(
  "404.html",
  /<meta name="robots" content="noindex, nofollow">/,
  "The blog 404 document must remain noindex and nofollow.",
);
assertFileHasMatch(
  "404.html",
  /Page not found/,
  "The blog 404 document is missing its user-facing title.",
);
assertFileHasNoMatch(
  "404.html",
  /<link rel="canonical" href="https:\/\/surtitlelive\.com\/blog\/">/,
  "The blog 404 document must not canonicalize unknown URLs to the blog homepage.",
);

// The Worker requests these files without the public /blog prefix.
for (const asset of ["fonts/atkinson-regular.woff", "fonts/atkinson-bold.woff", "logo/New_logo.png"]) {
  const source = fs.readFileSync(path.join(blogRoot, "public", "blog", asset));
  const emitted = fs.readFileSync(path.join(distDir, asset));
  assert.ok(source.length && emitted.equals(source), `Invalid Blog origin asset: /${asset}`);
}
const redirectsContent = fs.readFileSync(redirectsFile, "utf8");
const headersContent = fs.readFileSync(headersFile, "utf8");
for (const requiredRule of [
  "/blog/_astro/* /_astro/:splat 200",
  "/blog/fonts/* /fonts/:splat 200",
  "/blog/logo/* /logo/:splat 200",
  "/blog/:locale/rss.xml /:locale/rss.xml 200",
  "/blog/:locale/:slug/ https://surtitlelive.com/blog/:locale/:slug/ 301",
  "/blog/:locale/:slug https://surtitlelive.com/blog/:locale/:slug/ 301",
  "/blog/:locale/ https://surtitlelive.com/blog/:locale/ 301",
  "/blog/:locale https://surtitlelive.com/blog/:locale/ 301",
  "/blog/:slug/ https://surtitlelive.com/blog/:slug/ 301",
  "/blog/:slug https://surtitlelive.com/blog/:slug/ 301",
  "/blog/ https://surtitlelive.com/blog/ 301",
  "/blog https://surtitlelive.com/blog/ 301",
]) {
  if (!redirectsContent.includes(requiredRule)) {
    throw new Error(`Missing required Pages redirect rule: ${requiredRule}`);
  }
}

for (const forbiddenRule of [
  "/blog/:locale/:slug/ /:locale/:slug/ 200",
  "/blog/:locale/:slug /:locale/:slug 200",
  "/blog/:locale/ /:locale/ 200",
  "/blog/:locale /:locale 200",
  "/blog/:slug/ /:slug/ 200",
  "/blog/:slug /:slug 200",
  "/blog/ / 200",
  "/blog / 200",
  "/blog/:locale/3-how-we-protect-your-work/ https://surtitlelive.com/blog/3-how-we-protect-your-work/ 301",
  "/blog/:locale/3-how-we-protect-your-work https://surtitlelive.com/blog/3-how-we-protect-your-work/ 301",
  "/:locale/3-how-we-protect-your-work/ https://surtitlelive.com/blog/3-how-we-protect-your-work/ 301",
  "/:locale/3-how-we-protect-your-work https://surtitlelive.com/blog/3-how-we-protect-your-work/ 301",
]) {
  if (redirectsContent.includes(forbiddenRule)) {
    throw new Error(
      `Deprecated duplicate blog-origin HTML rewrite is still present: ${forbiddenRule}`,
    );
  }
}

for (const requiredHeaderRule of [
  "/*",
  "/blog/*",
  "X-Robots-Tag: noindex, follow",
]) {
  if (!headersContent.includes(requiredHeaderRule)) {
    throw new Error(
      `Missing required Pages header rule: ${requiredHeaderRule}`,
    );
  }
}

for (const articlePath of [
  path.join("7-geometry-of-dramatic-parsing", "index.html"),
  path.join("zh-CN", "7-geometry-of-dramatic-parsing", "index.html"),
  path.join("fr", "7-geometry-of-dramatic-parsing", "index.html"),
]) {
  assertFileHasNoMatch(
    articlePath,
    /<meta property="og:image" content="[^"]*blog-placeholder-1/i,
    "Detected placeholder preview image on a hero-image article page.",
  );
  assertFileHasMatch(
    articlePath,
    /<meta property="og:image" content="[^"]*script-parsing-theatre-subtitles/i,
    "Missing article-specific preview image on a hero-image article page.",
  );
  assertFileHasMatch(
    articlePath,
    /<div class="hero-image"[^>]*>[\s\S]*<img[^>]+src="\/blog\/_astro\/script-parsing-theatre-subtitles/i,
    "Missing rendered article-specific hero image on a hero-image article page.",
  );
}

assertFileHasMatch(
  path.join("es", "5-the-human-gatekeeper-ai-translation", "index.html"),
  /<img[^>]+src="\/blog\/_astro\/blog-5\.2/i,
  "Missing resolved localized body image on the Spanish AI translation article.",
);

assertFileHasMatch(
  path.join("es", "1-why-powerpoint-fails-theatre", "index.html"),
  /<img[^>]+src="\/blog\/_astro\/blog-1-2/i,
  "Missing resolved localized body image on the Spanish PowerPoint article.",
);

assertFileMatchCount(
  path.join("8-from-layout-to-archetype-detection", "index.html"),
  />FAQ<\/h2>/g,
  1,
  "Detected duplicate FAQ headings on the deterministic parsing article.",
);

assertFileHasNoMatch(
  path.join("8-from-layout-to-archetype-detection", "index.html"),
  />Key Takeaways<\/h2>|Why is deterministic parsing important for theatre subtitles\?/,
  "Detected generated GEO block on an article that already has an authored FAQ section.",
);

assertFileHasMatch(
  path.join("ko", "index.html"),
  /Pockitle Cue \(formerly SurtitleLive\) 블로그|추천 글/,
  "Missing formal Korean blog hub metadata or heading.",
);

assertFileHasNoMatch(
  path.join("it", "7-geometry-of-dramatic-parsing", "index.html"),
  /<meta name="robots" content="noindex,follow">/,
  "A reviewed localized blog article must not remain noindexed.",
);

assertFileHasNoMatch(
  path.join("it", "9-english-surtitles-non-english-show-fringe", "index.html"),
  /<meta name="robots" content="noindex,follow">/,
  "A reviewed localized fringe surtitles article must not be noindexed.",
);

for (const locale of extractQuotedValues(localeConfigSource, /export const SUPPORTED_BLOG_LOCALES = \[([\s\S]*?)\] as const/, "supported Blog locales")) {
  const prefix = locale === "en" ? "" : `${locale}/`;
  const indexPath = path.join(prefix, "index.html");
  const header = fs.readFileSync(path.join(distDir, indexPath), "utf8").match(/<header\b[\s\S]*?<\/header>/)?.[0] || "";
  assert.match(header, new RegExp(`href="https://surtitlelive\\.com/${prefix}pockitle-live"`), `${locale} Blog header needs its direct product Live canonical`);
  assert.doesNotMatch(header, /href="https:\/\/pockitle\.com\/(?:[^"/]+\/)?live(?:[/?#"])/, `${locale} Blog header must not use a retired company Live alias`);
}

for (const [locale, expectedCopy] of [
  ["en", {
    features: "Features", allProducts: "All Pockitle products",
    workflow: "Workflow", cueMac: "Pockitle Cue Station",
    qlab: "QLab surtitles", live: "Pockitle Live",
    guides: "Guides", blog: "Blog",
    signUp: "Sign Up", mainPrefix: "",
  }],
  ["ko", {
    features: "기능", allProducts: "모든 제품",
    workflow: "공연 제작 과정", cueMac: "Pockitle Cue Station",
    qlab: "QLab 자막", live: "Pockitle Live",
    guides: "가이드", blog: "블로그",
    signUp: "회원가입", mainPrefix: "ko/",
  }],
  ["zh-TW", {
    features: "功能", allProducts: "所有產品",
    workflow: "工作流程", cueMac: "Pockitle Cue Station",
    qlab: "QLab 字幕", live: "Pockitle Live",
    guides: "指南", blog: "部落格",
    signUp: "註冊", mainPrefix: "zh-TW/",
  }],
]) {
  const indexPath = path.join(...(locale === "en" ? [] : [locale]), "index.html");

  assertFileHasMatch(
    indexPath,
    new RegExp(
      `<summary[^>]*>\\s*${expectedCopy.features}\\s*<\\/summary>`,
    ),
    `Missing localized main-site Features menu on the ${locale} blog header.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(
      `href="https://surtitlelive\\.com/${expectedCopy.mainPrefix}features"[^>]*>\\s*${expectedCopy.allProducts}\\s*<`,
    ),
    `Missing localized main-site all-products link on the ${locale} blog header.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(
      `href="https://surtitlelive\\.com/${expectedCopy.mainPrefix}workflow"[^>]*>\\s*${expectedCopy.workflow}\\s*<`,
    ),
    `Missing localized main-site workflow link on the ${locale} blog header.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(
      `href="https://surtitlelive\\.com/${expectedCopy.mainPrefix}pockitle-cue-for-mac"[^>]*>\\s*${expectedCopy.cueMac}\\s*<`,
    ),
    `Missing localized Pockitle Cue Station link on the ${locale} blog header.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(
      `href="https://surtitlelive\\.com/${expectedCopy.mainPrefix}qlab"[^>]*>\\s*${expectedCopy.qlab}\\s*<`,
    ),
    `Missing localized QLab link on the ${locale} blog header.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(
      `href="https://surtitlelive\\.com/${expectedCopy.mainPrefix}pockitle-live"[^>]*>\\s*${expectedCopy.live}\\s*<`,
    ),
    `Missing localized Pockitle Live link on the ${locale} blog header.`,
  );
  assertFileHasNoMatch(
    indexPath,
    /<header\b[\s\S]*?href="https:\/\/surtitlelive\.com\/surtitle-projection-software"[\s\S]*?<\/header>/,
    `The outdated projection link must not appear in the ${locale} Blog Features menu.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(
      `href="https://surtitlelive\\.com/${expectedCopy.mainPrefix}guides"[^>]*>\\s*${expectedCopy.guides}\\s*<`,
    ),
    `Missing localized main-site Guides href on the ${locale} blog header.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(`href="/blog/${expectedCopy.mainPrefix}"[^>]*>\\s*${expectedCopy.blog}\\s*<`),
    `Missing locale-preserving Blog href on the ${locale} blog header.`,
  );
  assertFileHasMatch(
    indexPath,
    new RegExp(
      `href="https://surtitlelive\\.com/auth/register"[^>]*>\\s*${expectedCopy.signUp}\\s*<`,
    ),
    `Missing account-registration sign-up copy on the ${locale} blog header.`,
  );
  assertFileHasNoMatch(
    indexPath,
    /href="https:\/\/surtitlelive\.com\/ja\//,
    `Detected Japanese main-site href leak on the ${locale} blog header.`,
  );
}

assertFileHasNoMatch(
  path.join("zh-TW", "index.html"),
  /報名/,
  "Detected event-registration wording on the Traditional Chinese blog header.",
);

for (const locale of [
  "ar",
  "de",
  "es",
  "fr",
  "id",
  "it",
  "ja",
  "ko",
  "pl",
  "pt",
  "ru",
  "th",
  "tr",
  "uk",
  "vi",
  "zh-CN",
  "zh-TW",
]) {
  const reviewedPath = path.join(
    distDir,
    locale,
    "3-how-we-protect-your-work",
    "index.html",
  );
  if (!fs.existsSync(reviewedPath)) {
    throw new Error(
      `Reviewed localized security/IP article is missing from built blog output: ${reviewedPath}`,
    );
  }
}

assertHasMatch(
  textFiles,
  /\/(ar|de|es|fr|id|it|ja|ko|pl|pt|ru|th|tr|uk|vi|zh-CN|zh-TW)\/3-how-we-protect-your-work\//,
  "Reviewed localized security/IP article links are missing from built blog output.",
);

for (const locale of [
  "ar",
  "de",
  "es",
  "fr",
  "id",
  "it",
  "ja",
  "ko",
  "pl",
  "pt",
  "ru",
  "th",
  "tr",
  "uk",
  "vi",
  "zh-CN",
]) {
  assertFileHasNoMatch(
    path.join(locale, "7-geometry-of-dramatic-parsing", "index.html"),
    /Zhang San|Li Si|張三：今天下雨|李四：真的嗎|角色：台詞/,
    `Detected non-localized Chinese/English example text on the ${locale} parsing article.`,
  );
}

assertFileHasMatch(
  path.join("fr", "7-geometry-of-dramatic-parsing", "index.html"),
  /ANNE : Il pleut aujourd/,
  "Missing localized French first dialogue example on the French parsing article.",
);

assertFileHasMatch(
  path.join("fr", "7-geometry-of-dramatic-parsing", "index.html"),
  /BENOIT : Vraiment/,
  "Missing localized French second dialogue example on the French parsing article.",
);

assertFileHasNoMatch(
  path.join("fr", "7-geometry-of-dramatic-parsing", "index.html"),
  /Ils regardent vers la fenêtre\.\)<\/strong>\)/,
  "Detected leftover punctuation from replaced French dialogue examples.",
);

for (const [locale, pockitlePath, planningPath] of [
  ["en", "/live#software", "/planning/theatre-captioning-software-vs-live-caption-tools"],
  ["zh-TW", "/live#software", "/zh-TW/planning/theatre-captioning-software-vs-live-caption-tools"],
]) {
  const articlePath = path.join(
    ...(locale === "en" ? [] : [locale]),
    "17-surtitlelive-launches-pockitle-live-captioning",
    "index.html",
  );
  assertFileHasMatch(
    articlePath,
    new RegExp(`"@id":"https://pockitle\\.com${pockitlePath}"`),
    `Missing shared Pockitle SoftwareApplication entity on the ${locale} launch article.`,
  );
  assertFileHasMatch(
    articlePath,
    new RegExp(`href="${planningPath}"`),
    `Missing Pockitle-versus-prepared-captions planning link on the ${locale} launch article.`,
  );
}

console.log("Blog build contract check passed.");
