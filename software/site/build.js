#!/usr/bin/env node
// Zero-dependency static site generator for the lane-a content site.
// Usage: node software/site/build.js   (run from anywhere)
// Reads content/*.md, renders site/ (gitignored build output).
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const CONTENT_DIR = path.join(ROOT, "content");
const SITE_DIR = path.join(ROOT, "site");
const CONFIG = JSON.parse(
  fs.readFileSync(path.join(__dirname, "config.json"), "utf8")
);

// ---------- front matter ----------

function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  let currentList = null;
  for (const line of m[1].split("\n")) {
    if (/^\s*-\s/.test(line) && currentList) {
      meta[currentList].push(line.replace(/^\s*-\s*/, "").replace(/^"(.*)"$/, "$1"));
      continue;
    }
    const kv = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2];
    if (val === "") {
      currentList = key;
      meta[key] = [];
    } else if (val.startsWith("[") && val.endsWith("]")) {
      meta[key] = val
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim().replace(/^"(.*)"$/, "$1"))
        .filter(Boolean);
      currentList = null;
    } else {
      meta[key] = val.replace(/^"(.*)"$/, "$1");
      currentList = null;
    }
  }
  return { meta, body: raw.slice(m[0].length) };
}

// ---------- markdown (subset used by content/) ----------

function esc(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inline(s) {
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  return s;
}

function renderMarkdown(md, linkRewrites) {
  const lines = md.split("\n");
  const out = [];
  let i = 0;

  const flushParagraph = (buf) => {
    if (buf.length) out.push(`<p>${inline(buf.join(" "))}</p>`);
  };

  while (i < lines.length) {
    const line = lines[i];

    // blank line
    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }

    // table
    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(lines[i].trim());
        i++;
      }
      const cells = (r) =>
        r
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((c) => c.trim());
      let html = '<div class="table-wrap"><table>';
      rows.forEach((r, idx) => {
        if (/^\|[\s:|-]+\|?$/.test(r)) return; // separator row
        const tag = idx === 0 ? "th" : "td";
        const rowTag = idx === 0 ? "thead" : "tbody";
        html += `<${rowTag}><tr>${cells(r)
          .map((c) => `<${tag}>${inline(c)}</${tag}>`)
          .join("")}</tr></${rowTag}>`;
      });
      html += "</table></div>";
      out.push(html);
      continue;
    }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      out.push(`<h${level}>${inline(h[2])}</h${level}>`);
      i++;
      continue;
    }

    // horizontal rule
    if (/^---\s*$/.test(line)) {
      out.push("<hr>");
      i++;
      continue;
    }

    // lists (unordered or ordered), with wrapped continuation lines
    if (/^(-|\d+\.)\s+/.test(line)) {
      const ordered = /^\d+\.\s/.test(line);
      const itemStart = ordered ? /^\d+\.\s+/ : /^-\s+/;
      const otherStart = ordered ? /^-\s+/ : /^\d+\.\s+/;
      const items = [];
      let current = null;
      while (i < lines.length) {
        const l = lines[i];
        if (itemStart.test(l)) {
          if (current !== null) items.push(current);
          current = l.replace(itemStart, "");
          i++;
        } else if (
          current !== null &&
          !/^\s*$/.test(l) &&
          !/^\s*\|/.test(l) &&
          !/^#{1,6}\s/.test(l) &&
          !/^---\s*$/.test(l) &&
          !otherStart.test(l)
        ) {
          current += " " + l.trim(); // wrapped continuation line
          i++;
        } else {
          break;
        }
      }
      if (current !== null) items.push(current);
      const tag = ordered ? "ol" : "ul";
      out.push(
        `<${tag}>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</${tag}>`
      );
      continue;
    }

    // paragraph: gather consecutive plain lines
    const buf = [];
    while (
      i < lines.length &&
      !/^\s*$/.test(lines[i]) &&
      !/^\s*\|/.test(lines[i]) &&
      !/^#{1,6}\s/.test(lines[i]) &&
      !/^---\s*$/.test(lines[i]) &&
      !/^-\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i])
    ) {
      buf.push(lines[i]);
      i++;
    }
    flushParagraph(buf);
  }

  let html = out.join("\n");

  // rewrite .md links to published .html slugs
  for (const [md, slug] of Object.entries(linkRewrites || {})) {
    html = html.split(`href="${md}"`).join(`href="${slug}.html"`);
  }
  return html;
}

// ---------- page templates ----------

function escAttr(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function shell({ title, description, keywords, body, canonical, ogType = "website", jsonLd = "" }) {
  const metaKeywords = keywords && keywords.length
    ? `\n    <meta name="keywords" content="${escAttr(keywords.join(", "))}">`
    : "";
  const metaCanonical = canonical
    ? `\n    <link rel="canonical" href="${escAttr(canonical)}">\n    <meta property="og:url" content="${escAttr(canonical)}">`
    : "";
  const metaOg = `
    <meta property="og:site_name" content="${escAttr(CONFIG.title)}">
    <meta property="og:title" content="${escAttr(title)}">
    <meta property="og:description" content="${escAttr(description)}">
    <meta property="og:type" content="${escAttr(ogType)}">`;
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escAttr(title)}</title>
    <meta name="description" content="${escAttr(description)}">${metaKeywords}${metaCanonical}${metaOg}${jsonLd}
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header class="site-header">
      <div class="inner">
        <a class="site-name" href="index.html">${escAttr(CONFIG.title)}</a>
        <nav><a href="index.html">Guides</a></nav>
      </div>
    </header>
    <main>
${body}
    </main>
    <footer class="site-footer">
      <div class="inner">
        <p>This site provides general information about funeral costs and
        planning. We are not a funeral provider and do not arrange funerals,
        cremations, or burials.</p>
        <p>Nothing here is legal, medical, or financial advice. Consult a
        licensed professional for your situation.</p>
        <p>&copy; ${new Date().getFullYear()} ${escAttr(CONFIG.title)}</p>
      </div>
    </footer>
  </body>
</html>
`;
}

// Articles carry their title as front matter and the template renders it
// as the page <h1>. Markdown bodies also start with a matching "# Title"
// line; strip it so each page has exactly one h1 (no duplicate heading).
function stripLeadingH1(md) {
  return md.replace(/^\s*#\s+[^\n]*\n+/, "");
}

function articlePage(article) {
  const { meta, body } = article;
  const sources =
    meta.sources && meta.sources.length
      ? `
      <section class="sources">
        <h2>Sources</h2>
        <ul>${meta.sources.map((s) => `<li>${inline(s)}</li>`).join("")}</ul>
      </section>`
      : "";
  const dateLine = meta.date
    ? `<time datetime="${escAttr(meta.date)}">${escAttr(meta.date)}</time>`
    : "";
  const bodyHtml = `      <article>
        <h1>${inline(meta.title || "Untitled")}</h1>
        <p class="article-meta">${dateLine}</p>
        <div class="article-body">
${renderMarkdown(stripLeadingH1(body), article.linkRewrites)
    .split("\n")
    .map((l) => "          " + l)
    .join("\n")}
        </div>
${sources}
      </article>
      <p class="back-link"><a href="index.html">&larr; All guides</a></p>`;
  const canonical = CONFIG.url ? `${CONFIG.url}/${article.slug}.html` : "";
  const description = (meta.description && meta.description.length)
    ? meta.description
    : [meta.title, CONFIG.tagline].filter(Boolean).join(". ");
  // Article structured data (schema.org). \u003c keeps any "<" in content
  // from ever closing the script tag.
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: meta.title || "",
    description,
    datePublished: meta.date || undefined,
    dateModified: meta.date || undefined,
    mainEntityOfPage: canonical || undefined,
    publisher: {
      "@type": "Organization",
      name: CONFIG.title,
      url: CONFIG.url || undefined,
    },
  };
  const jsonLd = `\n    <script type="application/ld+json">${JSON.stringify(articleLd).replace(/</g, "\\u003c")}</script>`;
  return shell({
    title: `${meta.title} | ${CONFIG.title}`,
    description,
    keywords: meta.keywords,
    body: bodyHtml,
    canonical,
    ogType: "article",
    jsonLd,
  });
}

function emailCaptureHtml() {
  const ec = CONFIG.emailCapture || {};
  if (!ec.enabled || !ec.endpoint) return "";
  return `
      <section class="email-capture">
        <h2>Updates, when we have them</h2>
        <p>New guides and price research. No spam, unsubscribe anytime.</p>
        <form action="${escAttr(ec.endpoint)}" method="post">
          <input type="email" name="email" placeholder="you@example.com" required>
          <button type="submit">Subscribe</button>
        </form>
      </section>`;
}

function homePage(articles) {
  const list = articles
    .map(
      (a) => `        <li>
          <a href="${a.slug}.html">${inline(a.meta.title || "Untitled")}</a>
          <span class="when">${escAttr(a.meta.date || "")}</span>
        </li>`
    )
    .join("\n");
  const bodyHtml = `      <section class="hero">
        <h1>${escAttr(CONFIG.title)}</h1>
        <p class="tagline">${escAttr(CONFIG.tagline || "")}</p>
      </section>
      <ul class="article-list">
${list}
      </ul>
      <section class="about">
        <p>We research funeral prices and planning questions and explain
        them in plain language. We are not a funeral provider. Prices cited
        here are national medians with sources and dates; your local prices
        will differ.</p>
      </section>
${emailCaptureHtml()}`;
  const siteLd = CONFIG.url
    ? `\n    <script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: CONFIG.title,
        description: CONFIG.tagline,
        url: CONFIG.url,
      }).replace(/</g, "\\u003c")}</script>`
    : "";
  return shell({
    title: CONFIG.title,
    description: CONFIG.tagline,
    keywords: ["funeral cost", "funeral planning", "cremation cost", "burial cost"],
    body: bodyHtml,
    canonical: CONFIG.url || undefined,
    jsonLd: siteLd,
  });
}

// ---------- build ----------

function slugFromFilename(file) {
  return file.replace(/\.md$/, "").replace(/^\d+-/, "");
}

function build() {
  fs.rmSync(SITE_DIR, { recursive: true, force: true });
  fs.mkdirSync(SITE_DIR, { recursive: true });

  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();

  const articles = files.map((file) => {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
    const { meta, body } = parseFrontmatter(raw);
    const slug = slugFromFilename(file);
    return {
      file,
      slug,
      meta,
      body,
      linkRewrites: Object.fromEntries(files.map((f) => [f, slugFromFilename(f)])),
    };
  });

  // publish order: by date, then filename
  const ordered = [...articles].sort((a, b) =>
    String(a.meta.date || "").localeCompare(String(b.meta.date || "")) ||
    a.file.localeCompare(b.file)
  );

  for (const article of articles) {
    fs.writeFileSync(path.join(SITE_DIR, `${article.slug}.html`), articlePage(article));
  }
  fs.writeFileSync(path.join(SITE_DIR, "index.html"), homePage(ordered));
  fs.copyFileSync(path.join(__dirname, "style.css"), path.join(SITE_DIR, "style.css"));

  if (CONFIG.url) {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      `    <url><loc>${CONFIG.url}/</loc><lastmod>${today}</lastmod></url>`,
      ...ordered.map(
        (a) =>
          `    <url><loc>${CONFIG.url}/${a.slug}.html</loc><lastmod>${escAttr(a.meta.date || today)}</lastmod></url>`
      ),
    ].join("\n");
    fs.writeFileSync(
      path.join(SITE_DIR, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
    );
    fs.writeFileSync(
      path.join(SITE_DIR, "robots.txt"),
      `User-agent: *\nAllow: /\nSitemap: ${CONFIG.url}/sitemap.xml\n`
    );
  }

  console.log(`Built ${articles.length} articles + index into site/`);
  for (const a of ordered) console.log(`  - ${a.slug}.html  (${a.meta.date || "no date"})`);
}

build();