#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const distDir = path.resolve(__dirname, "..", "dist");
const FRINGE_SUPPORT_SLUG = "14-fringe-theatre-accessibility-captions-surtitles-support-2026";
const STENO_SLUG = "25-pockitle-live-stenotype-input-plover";
const PUBLIC_EMAIL_LOCALES = [
  "",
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
];
const PUBLIC_EMAIL_OUTPUT_PATHS = PUBLIC_EMAIL_LOCALES.flatMap((locale) =>
  [FRINGE_SUPPORT_SLUG, STENO_SLUG].map(slug => path.join(locale, slug, "index.html")),
);

function countOccurrences(source, value) {
  return source.split(value).length - 1;
}

function rewritePublicEmailDocument(source, relativePath) {
  if (path.basename(path.dirname(relativePath)) !== STENO_SLUG) {
    if (/info@surtitlelive\.com/i.test(source)) {
      throw new Error("Found an obsolete public email in the archived Fringe article: " + relativePath);
    }
    return { replacements: 0, rewritten: source };
  }
  const link = '<a href="mailto:info@pockitle.com">info@pockitle.com</a>';
  const placeholder = '<span class="stl-public-email" data-stl-email-local="info" data-stl-email-domain-parts="pockitle,com">info [at] pockitle [dot] com</span>';
  const replacements = countOccurrences(source, link);
  if (replacements !== 2) {
    throw new Error(
      `Expected exactly two public email links in ${relativePath}; found ${replacements}.`,
    );
  }

  const rewritten = source.replaceAll(link, placeholder);
  if (/info@(?:surtitlelive|pockitle)\.com/i.test(rewritten)) {
    throw new Error('Found a public email outside the reviewed article links in ' + relativePath);
  }

  return { replacements, rewritten };
}

function rewritePublicEmailLinks() {
  if (!fs.existsSync(distDir)) {
    throw new Error("Blog dist/ does not exist. Run the Astro build first.");
  }

  let rewrittenFiles = 0;
  let rewrittenAddresses = 0;

  for (const relativePath of PUBLIC_EMAIL_OUTPUT_PATHS) {
    const filePath = path.join(distDir, relativePath);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing expected public email output: ${relativePath}`);
    }

    const source = fs.readFileSync(filePath, "utf8");
    const { replacements, rewritten } = rewritePublicEmailDocument(source, relativePath);

    fs.writeFileSync(filePath, rewritten);
    rewrittenFiles += 1;
    rewrittenAddresses += replacements;
  }

  console.log(
    `[blog:email-links] rewrittenFiles=${rewrittenFiles} rewrittenAddresses=${rewrittenAddresses}`,
  );
}

if (require.main === module) {
  rewritePublicEmailLinks();
}

module.exports = {
  PUBLIC_EMAIL_OUTPUT_PATHS,
  rewritePublicEmailDocument,
  rewritePublicEmailLinks,
};
