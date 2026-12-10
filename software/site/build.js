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

// Plain text from an HTML fragment: drops tags, keeps wording, decodes the
// entities the markdown renderer can emit. Used for FAQPage schema text,
// which must be plain strings.
function htmlToText(html) {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|h[1-6]|li)>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Pull Q&A pairs out of a rendered article body. A section whose h2 reads
// "Frequently asked questions" (or "FAQ") contributes one pair per h3:
// question = h3 text, answer = the paragraphs until the next heading.
// Returns [] when the article has no FAQ section, so pages without one
// emit no FAQPage schema (Google requires schema to match visible content).
function extractFaq(bodyHtml) {
  const section = bodyHtml.match(
    /<h2[^>]*>\s*(?:Frequently asked questions|FAQ)\s*<\/h2>([\s\S]*?)(?=<h2|$)/i
  );
  if (!section) return [];
  const chunks = section[1].split(/<h3[^>]*>/i).slice(1);
  const pairs = [];
  for (const chunk of chunks) {
    const close = chunk.search(/<\/h3>/i);
    if (close < 0) continue;
    const question = htmlToText(chunk.slice(0, close));
    const answer = htmlToText(chunk.slice(close));
    if (question && answer) pairs.push([question, answer]);
  }
  return pairs;
}

// Auto-link bare domains and domain+paths (e.g. "cfb.ca.gov",
// "va.gov/burials-memorials/eligibility") so source citations are
// clickable without needing markdown link syntax in front-matter.
function linkifyDomains(s) {
  return s.replace(
    /\b((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,})(\/[^\s()<>;,]*)?/gi,
    (_m, domain, path) => {
      const shown = `${domain}${path || ""}`;
      return `<a href="https://${shown}" rel="noopener">${shown}</a>`;
    }
  );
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
      const dataRows = rows.filter((r) => !/^\|[\s:|-]+\|?$/.test(r));
      const tall = dataRows.length > 12; // tall tables get sticky header + first column
      let html = `<div class="table-wrap${tall ? " table-tall" : ""}"><table>`;
      if (dataRows.length) {
        const [head, ...rest] = dataRows;
        html += `<thead><tr>${cells(head)
          .map((c) => `<th>${inline(c)}</th>`)
          .join("")}</tr></thead><tbody>`;
        for (const r of rest) {
          html += `<tr>${cells(r)
            .map((c) => `<td>${inline(c)}</td>`)
            .join("")}</tr>`;
        }
        html += "</tbody>";
      }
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

    // blockquote (styled as a callout in article bodies)
    if (/^\s*>\s?/.test(line)) {
      const parts = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        parts.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote><p>${inline(parts.join(" ").trim())}</p></blockquote>`);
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
      !/^\s*>/.test(lines[i]) &&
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

// ---------- layout helpers ----------

// All articles, populated by build() before rendering; used by renderRelated.
let ALL_ARTICLES = [];

// Topic groups drive the home page sections and the header nav.
// New articles: add the slug to a group below, or it lands in "More guides".
const TOPICS = [
  {
    id: "costs",
    label: "Costs and choices",
    short: "Costs",
    slugs: [
      "how-much-does-a-funeral-cost",
      "cremation-vs-burial-cost",
      "direct-cremation-explained",
      "green-burial-explained",
    ],
  },
  {
    id: "states",
    label: "Funeral costs by state",
    short: "By state",
    slugs: ["funeral-cost-by-state"],
  },
  {
    id: "planning",
    label: "Planning ahead",
    short: "Planning",
    slugs: ["funeral-preplanning-checklist", "funeral-vs-memorial-service"],
  },
  {
    id: "paying",
    label: "Benefits and paying",
    short: "Paying",
    slugs: ["veteran-funeral-benefits", "va-burial-allowance",
            "how-to-pay-for-a-funeral",
            "cannot-afford-a-funeral", "funeral-loan-bad-credit",
            "funeral-insurance-vs-prepaid-plans"],
  },
  {
    id: "rights",
    label: "Your rights",
    short: "",
    nav: false,
    slugs: ["ftc-funeral-rule-prices"],
  },
  {
    id: "support",
    label: "Words and visits",
    short: "",
    nav: false,
    slugs: ["what-to-say-at-a-funeral", "how-to-write-a-eulogy",
            "what-to-wear-to-a-funeral"],
  },
];

const STATE_SLUG_RE = /-funeral-costs$/;

function topicFor(slug) {
  for (const t of TOPICS) {
    if (t.slugs.includes(slug)) return t;
  }
  if (STATE_SLUG_RE.test(slug)) {
    return TOPICS.find((t) => t.id === "states");
  }
  return { id: "more", label: "More guides", short: "", nav: false };
}

// ---------- funeral cost estimator (free tool page) ----------

// Parses the 50-state table out of content/009 so the tool and the
// article can never drift apart. The table lives in one place.
function parseStateCosts() {
  const file = path.join(CONTENT_DIR, "009-funeral-cost-by-state.md");
  let raw = "";
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch (e) {
    return [];
  }
  const rows = [];
  const num = (s) => Number(String(s).replace(/[^0-9.]/g, ""));
  let inTable = false;
  for (const line of raw.split("\n")) {
    if (/^\|\s*State\s*\|/.test(line)) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (/^\|[\s-|]+\|\s*$/.test(line)) continue;
    if (/^\|/.test(line)) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.length >= 6) {
        rows.push({
          state: cells[0],
          burial: num(cells[1]),
          cremService: num(cells[2]),
          directCrem: num(cells[3]),
          plot: num(cells[4]),
        });
      }
    } else if (line.trim() !== "") {
      inTable = false;
    }
  }
  return rows;
}

function estimatorPage(costs) {
  const dataJson = JSON.stringify(costs).replace(/</g, "\\u003c");
  const options = costs
    .map((c) => `        <option value="${escAttr(c.state)}">${esc(c.state)}</option>`)
    .join("\n");
  const body = `      <section class="hero">
        <h1>Funeral Cost Estimator</h1>
        <p class="tagline">Pick your state and the type of disposition to see the 2026 state average cost.</p>
      </section>
      <style>
        .estimator { max-width: 40rem; margin: 0 auto; padding: 0 1rem 2rem; }
        .estimator label { display: block; margin: 0.9rem 0 0.3rem; font-weight: 600; }
        .estimator select {
          width: 100%;
          font: inherit;
          background: var(--card);
          color: var(--fg);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 0.5rem 0.6rem;
        }
        .estimator input[type="checkbox"] { accent-color: var(--accent); }
        .est-out {
          margin-top: 1.4rem;
          padding: 1rem 1.1rem;
          border: 1px solid var(--border);
          background: var(--card);
          border-radius: 8px;
        }
        .est-out p { margin: 0; }
        .est-total { font-size: 1.6rem; font-weight: 700; margin: 0 0 0.4rem; color: var(--accent); }
        .est-note { color: var(--muted); font-size: 0.95rem; }
      </style>
      <div class="estimator">
        <label for="est-state">State</label>
        <select id="est-state">
${options}
        </select>
        <label for="est-method">Type of disposition</label>
        <select id="est-method">
          <option value="burial">Funeral with viewing and burial</option>
          <option value="cremService">Cremation with service</option>
          <option value="directCrem">Direct cremation</option>
        </select>
        <label for="est-plot"><input type="checkbox" id="est-plot"> Add a cemetery plot (burial only)</label>
        <div class="est-out" id="est-out" aria-live="polite"></div>
        <p class="est-note">These are state averages from the 2026 National Funeral Cost
        Index, published by Kiplinger on October 30, 2026. Averages are not quotes:
        local prices vary, and the funeral home you choose is often the single
        biggest factor in what you pay. Ask two or three funeral homes for itemized
        General Price Lists before you decide. See our
        <a href="funeral-cost-by-state.html">50-state comparison</a> for the full
        table and sources.</p>
      </div>
      <script>
        (function () {
          var COSTS = ${dataJson};
          var stateSel = document.getElementById("est-state");
          var methodSel = document.getElementById("est-method");
          var plotCb = document.getElementById("est-plot");
          var out = document.getElementById("est-out");
          var LABELS = {
            burial: "funeral with viewing and burial",
            cremService: "cremation with service",
            directCrem: "direct cremation"
          };
          function money(n) { return "$" + n.toLocaleString("en-US"); }
          function render() {
            var state = stateSel.value;
            var row = null;
            for (var i = 0; i < COSTS.length; i++) {
              if (COSTS[i].state === state) { row = COSTS[i]; break; }
            }
            if (!row) { out.innerHTML = ""; return; }
            var method = methodSel.value;
            var plotOn = method === "burial" && plotCb.checked;
            plotCb.disabled = method !== "burial";
            var total = row[method] + (plotOn ? row.plot : 0);
            var html = '<p class="est-total">' + money(total) + "</p>";
            html += "<p>" + escText(state) + " state average for a " + LABELS[method] + ".";
            if (plotOn) html += " Includes a " + money(row.plot) + " cemetery plot.";
            html += "</p>";
            out.innerHTML = html;
          }
          function escText(s) {
            var d = document.createElement("span");
            d.textContent = s;
            return d.innerHTML;
          }
          stateSel.addEventListener("change", render);
          methodSel.addEventListener("change", render);
          plotCb.addEventListener("change", render);
          render();
        })();
      </script>`;
  return shell({
    title: "Funeral Cost Estimator by State (2026)",
    description:
      "See the 2026 state average cost of a funeral with burial, cremation with service, or direct cremation, plus cemetery plot costs, for every U.S. state.",
    keywords: [
      "funeral cost calculator",
      "average funeral costs by state",
      "estimated cost of funeral",
      "funeral costs by state calculator",
    ],
    body,
    canonical: CONFIG.url ? `${CONFIG.url}/funeral-cost-estimator.html` : undefined,
  });
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatDate(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || "");
  const month = MONTHS[parseInt(m[2], 10) - 1];
  if (!month) return String(iso);
  return `${month} ${parseInt(m[3], 10)}, ${m[1]}`;
}

function readingTime(html) {
  const text = String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

// Adds stable ids to h2/h3 headings and collects them for the table of
// contents. Runs on rendered HTML after renderMarkdown().
function extractHeadings(html) {
  const headings = [];
  const seen = Object.create(null);
  const out = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (match, lvl, inner) => {
    const text = inner
      .replace(/<[^>]+>/g, "")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .trim();
    let id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (!id) id = "section";
    if (seen[id] !== undefined) {
      seen[id] += 1;
      id = `${id}-${seen[id]}`;
    } else {
      seen[id] = 0;
    }
    headings.push({ level: Number(lvl), text, id });
    return `<h${lvl} id="${id}">${inner}</h${lvl}>`;
  });
  return { html: out, headings };
}

function renderToc(headings) {
  if (headings.length < 2) return "";
  let html = '<nav class="toc" aria-label="On this page"><p class="toc-title">On this page</p><ol>';
  let inSubList = false;
  let sawH2 = false;
  for (const h of headings) {
    const level = !sawH2 && h.level === 3 ? 2 : h.level; // promote stray h3
    if (level === 2) {
      if (inSubList) {
        html += "</ol></li>";
        inSubList = false;
      }
      sawH2 = true;
      html += `<li><a href="#${h.id}">${esc(h.text)}</a></li>`;
    } else {
      if (!inSubList) {
        html += "<ol>";
        inSubList = true;
      }
      html += `<li><a href="#${h.id}">${esc(h.text)}</a></li>`;
    }
  }
  if (inSubList) html += "</ol></li>";
  html += "</ol></nav>";
  return html;
}

// "Keep reading" card list built from internal links in the article body.
function renderRelated(slug, bodyHtml) {
  const found = [];
  const re = /href="([a-z0-9-]+)\.html"/g;
  let m;
  while ((m = re.exec(bodyHtml)) !== null) {
    if (m[1] !== slug && !found.includes(m[1])) found.push(m[1]);
  }
  const items = found
    .map((s) => ALL_ARTICLES.find((a) => a.slug === s))
    .filter(Boolean)
    .slice(0, 5);
  if (!items.length) return "";
  const lis = items
    .map((a) => {
      const desc = a.meta.description
        ? `<span class="rel-desc">${esc(a.meta.description)}</span>`
        : "";
      return `<li><a href="${a.slug}.html">${esc(a.meta.title || a.slug)}</a>${desc}</li>`;
    })
    .join("");
  return `<section class="related" aria-label="Keep reading"><h2>Keep reading</h2><ul>${lis}</ul></section>`;
}

function headerNav() {
  const links = TOPICS.filter((t) => t.nav !== false && t.short)
    .map((t) => `<a href="index.html#${t.id}">${escAttr(t.short)}</a>`)
    .join("");
  return `${links}
        <a class="nav-cta" href="funeral-cost-estimator.html">Estimator</a>
        <a href="index.html">All guides</a>`;
}

// ---------- page templates ----------

function escAttr(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function shell({ title, description, keywords, body, canonical, ogType = "website", jsonLd = "", noindex = false }) {
  const metaKeywords = keywords && keywords.length
    ? `\n    <meta name="keywords" content="${escAttr(keywords.join(", "))}">`
    : "";
  const metaRobots = noindex ? `\n    <meta name="robots" content="noindex">` : "";
  const metaGsc = CONFIG.googleSiteVerification
    ? `\n    <meta name="google-site-verification" content="${escAttr(CONFIG.googleSiteVerification)}">`
    : "";
  const analyticsScript =
    CONFIG.analytics && CONFIG.analytics.goatcounterCode
      ? `\n    <script data-goatcounter="https://${escAttr(CONFIG.analytics.goatcounterCode)}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>`
      : "";
  const metaCanonical = canonical
    ? `\n    <link rel="canonical" href="${escAttr(canonical)}">\n    <meta property="og:url" content="${escAttr(canonical)}">`
    : "";
  const metaOg = `
    <meta property="og:site_name" content="${escAttr(CONFIG.title)}">
    <meta property="og:title" content="${escAttr(title)}">
    <meta property="og:description" content="${escAttr(description)}">
    <meta property="og:type" content="${escAttr(ogType)}">`;
  const rssLink = `\n    <link rel="alternate" type="application/rss+xml" title="${escAttr(CONFIG.title)}" href="feed.xml">`;
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escAttr(title)}</title>
    <meta name="description" content="${escAttr(description)}">${metaKeywords}${metaRobots}${metaGsc}${metaCanonical}${metaOg}${rssLink}${jsonLd}
    <link rel="stylesheet" href="style.css">${analyticsScript}
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="inner">
        <a class="site-name" href="index.html">${escAttr(CONFIG.title)}</a>
        <nav aria-label="Main">${headerNav()}</nav>
      </div>
    </header>
    <main id="main">
${body}
    </main>
    <footer class="site-footer">
      <div class="inner">
        <p>This site provides general information about funeral costs and
        planning. We are not a funeral provider and do not arrange funerals,
        cremations, or burials.</p>
        <p>Nothing here is legal, medical, or financial advice. Consult a
        licensed professional for your situation.</p>
        <nav class="footer-nav" aria-label="Footer">
          <a href="index.html">All guides</a>
          <a href="funeral-cost-estimator.html">Cost estimator</a>
          <a href="sitemap.xml">Sitemap</a>
          <a href="feed.xml">RSS feed</a>
        </nav>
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
        <ul>${meta.sources.map((s) => `<li>${linkifyDomains(inline(s))}</li>`).join("")}</ul>
      </section>`
      : "";
  const dateLine = meta.date
    ? `<time datetime="${escAttr(meta.date)}">${escAttr(formatDate(meta.date))}</time>`
    : "";
  let rendered = renderMarkdown(stripLeadingH1(body), article.linkRewrites);
  const { html: bodyHtmlRaw, headings } = extractHeadings(rendered);
  const topic = topicFor(article.slug);
  const minutes = readingTime(bodyHtmlRaw);
  const toc = renderToc(headings);
  const metaBits = [dateLine, minutes > 0 ? `<span>${minutes} min read</span>` : ""]
    .filter(Boolean)
    .join('<span class="dot" aria-hidden="true">&middot;</span>');
  const breadcrumbs = `      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <p><a href="index.html">Home</a><span class="sep" aria-hidden="true">/</span>${esc(meta.title || "Untitled")}</p>
      </nav>`;
  const bodyHtml = `${breadcrumbs}      <article>
        <h1>${inline(meta.title || "Untitled")}</h1>
        <p class="article-meta">${metaBits}</p>
${toc ? `        ${toc}\n` : ""}        <div class="article-body">
${bodyHtmlRaw
    .split("\n")
    .map((l) => "          " + l)
    .join("\n")}
        </div>
${sources}${
    // Skip the auto "Keep reading" block when the article already has its
    // own related section, to avoid duplication.
    headings.some((h) => /^related/i.test(h.text))
      ? ""
      : renderRelated(article.slug, bodyHtmlRaw)
  }
      </article>`;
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
  const ldScript = (obj) =>
    `\n    <script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
  // FAQPage schema only on pages that actually show the Q&A block, so the
  // structured data always matches visible content.
  const faq = extractFaq(bodyHtmlRaw);
  const jsonLd =
    ldScript(articleLd) +
    (faq.length
      ? ldScript({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map(([name, text]) => ({
            "@type": "Question",
            name,
            acceptedAnswer: { "@type": "Answer", text },
          })),
        })
      : "");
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

function homePage(ordered) {
  const renderCard = (a) => {
    const desc = a.meta.description
      ? `<span class="card-desc">${esc(a.meta.description)}</span>`
      : "";
    const when = a.meta.date ? formatDate(a.meta.date) : "";
    return `        <li class="card">
          <a href="${a.slug}.html"><span class="card-title">${inline(a.meta.title || "Untitled")}</span>${desc}</a>
          ${when ? `<span class="when">${esc(when)}</span>` : ""}
        </li>`;
  };
  const sections = TOPICS.map((t) => {
    const items = ordered.filter((a) => topicFor(a.slug).id === t.id);
    if (!items.length) return "";
    return `      <section class="topic" id="${t.id}">
        <h2>${esc(t.label)}</h2>
        <ul class="card-list">
${items.map(renderCard).join("\n")}
        </ul>
      </section>`;
  }).join("\n");
  const leftovers = ordered.filter((a) => topicFor(a.slug).id === "more");
  const moreSection = leftovers.length
    ? `      <section class="topic" id="more">
        <h2>More guides</h2>
        <ul class="card-list">
${leftovers.map(renderCard).join("\n")}
        </ul>
      </section>`
    : "";
  const bodyHtml = `      <section class="hero">
        <h1>${esc(CONFIG.title)}</h1>
        <p class="tagline">${esc(CONFIG.tagline || "")}</p>
        <a class="hero-cta" href="funeral-cost-estimator.html">Estimate what a funeral costs in your state</a>
      </section>
      <section class="topic" id="tools">
        <h2>Free tool</h2>
        <ul class="card-list">
          <li class="card tool-card">
            <a href="funeral-cost-estimator.html"><span class="card-title">Funeral cost estimator</span><span class="card-desc">See the 2026 average cost for your state, by disposition type. Free, no signup.</span></a>
          </li>
        </ul>
      </section>
${sections}
${moreSection}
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

function notFoundPage() {
  const bodyHtml = `      <section class="hero">
        <h1>Page not found</h1>
        <p class="tagline">That page does not exist or has moved. The guide you
        want is probably on the list below.</p>
      </section>
      <p><a href="index.html">Go to all guides</a></p>`;
  return shell({
    title: `Page not found | ${CONFIG.title}`,
    description: "Page not found.",
    keywords: [],
    body: bodyHtml,
    noindex: true,
  });
}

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

  const articles = files
    .map((file) => {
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
    })
    // status: draft articles stay out of the built site, index, sitemap,
    // and feed until their status flips to published.
    .filter((a) => String(a.meta.status || "").toLowerCase() !== "draft");

  // publish order: by date, then filename
  const ordered = [...articles].sort((a, b) =>
    String(a.meta.date || "").localeCompare(String(b.meta.date || "")) ||
    a.file.localeCompare(b.file)
  );

  ALL_ARTICLES = ordered;

  for (const article of ordered) {
    fs.writeFileSync(path.join(SITE_DIR, `${article.slug}.html`), articlePage(article));
  }
  const costs = parseStateCosts();
  if (costs.length) {
    fs.writeFileSync(
      path.join(SITE_DIR, "funeral-cost-estimator.html"),
      estimatorPage(costs)
    );
  }
  fs.writeFileSync(path.join(SITE_DIR, "index.html"), homePage(ordered));
  fs.writeFileSync(path.join(SITE_DIR, "404.html"), notFoundPage());
  fs.copyFileSync(path.join(__dirname, "style.css"), path.join(SITE_DIR, "style.css"));

  // IndexNow key file(s): public by design, named <key>.txt at the site
  // root so search engines can verify ownership of this host+path.
  for (const f of fs.readdirSync(__dirname)) {
    if (/^[0-9a-f]{32}\.txt$/.test(f)) {
      fs.copyFileSync(path.join(__dirname, f), path.join(SITE_DIR, f));
    }
  }

  // Optional Search Console HTML-file verification (googleXXXX.html style).
  const vf = CONFIG.googleVerificationFile;
  if (vf && vf.name && vf.content) {
    fs.writeFileSync(path.join(SITE_DIR, vf.name), vf.content);
  }

  // RSS feed (RFC 822 dates, newest first).
  const rfc = (iso) => {
    const d = new Date(`${iso}T00:00:00Z`);
    return Number.isNaN(d.getTime()) ? "" : d.toUTCString();
  };
  const feedItems = ordered
    .slice()
    .reverse()
    .map((a) => {
      const url = CONFIG.url ? `${CONFIG.url}/${a.slug}.html` : `/${a.slug}.html`;
      const desc = a.meta.description || a.meta.title || "";
      return `    <item>
      <title>${escAttr(a.meta.title || a.slug)}</title>
      <link>${escAttr(url)}</link>
      <guid isPermaLink="true">${escAttr(url)}</guid>
      ${a.meta.date ? `<pubDate>${rfc(a.meta.date)}</pubDate>` : ""}
      <description>${escAttr(desc)}</description>
    </item>`;
    })
    .join("\n");
  fs.writeFileSync(
    path.join(SITE_DIR, "feed.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escAttr(CONFIG.title)}</title>
    <link>${escAttr(CONFIG.url || "")}</link>
    <description>${escAttr(CONFIG.tagline || "")}</description>
${feedItems}
  </channel>
</rss>
`
  );

  if (CONFIG.url) {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      `    <url><loc>${CONFIG.url}/</loc><lastmod>${today}</lastmod></url>`,
      `    <url><loc>${CONFIG.url}/funeral-cost-estimator.html</loc><lastmod>${today}</lastmod></url>`,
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