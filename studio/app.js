"use strict";
/* Obituary and Eulogy Writer: everything runs in this file, in the
   visitor's browser. No network calls, no storage beyond one optional
   Pro key in localStorage. Drafts are assembled from the visitor's own
   words with plain connective sentences. */

// Pro pack listing: published 2026-12-10 at CAD$19 (products/002).
const PRO_URL = "https://xensiv.gumroad.com/l/studio-pro-pack";

const PRON = {
  they: { s: "they", o: "them", p: "their", r: "themselves", be: "are", bePast: "were", has: "have" },
  she: { s: "she", o: "her", p: "her", r: "herself", be: "is", bePast: "was", has: "has" },
  he: { s: "he", o: "him", p: "his", r: "himself", be: "is", bePast: "was", has: "has" },
};

const $ = (id) => document.getElementById(id);

let mode = "obit";

function val(id) {
  const el = $(id);
  return el ? el.value.trim() : "";
}

function listSentence(items) {
  const parts = items.map((x) => x.trim()).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return parts[0] + " and " + parts[1];
  return parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1];
}

function wordCount(text) {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

// ---------- obituary ----------

function composeObituary(v) {
  const P = PRON[v.pron] || PRON.they;
  const name = v.name || "[Full name]";
  const verb = { classic: "passed away", brief: "died", warm: "died", faith: "passed away" }[v.style] || "passed away";
  const paras = [];

  const ddate = v.ddate || "[date of death]";
  paras.push(
    name + (v.age ? ", " + v.age + ", " : " ") + verb + " on " + ddate +
    (v.dplace ? " in " + v.dplace : "") + "."
  );

  const includeBirth = v.style !== "brief";
  if (includeBirth && (v.bdate || v.bplace)) {
    paras.push(
      name + " was born" + (v.bdate ? " on " + v.bdate : "") +
      (v.bplace ? (v.bdate ? " in " : " in ") + v.bplace : "") + "."
    );
  }

  if (v.style === "brief") {
    const one = v.family ? name + " was a " + v.family + "." : (v.work ? name + " was " + v.work + "." : "");
    if (one) paras.push(one);
  } else {
    if (v.family) paras.push(name + " was a " + v.family + ".");
    if (v.work) paras.push(name + " was " + v.work + ".");
    if (v.style !== "faith" && v.int) paras.push(P.s + " loved " + listSentence(v.int.split(",")) + ".");
  }

  if (v.surv) paras.push(v.surv);
  if (v.serv) paras.push(v.serv);

  const defaultClose = {
    classic: "The family thanks everyone for their kindness and support.",
    brief: "",
    warm: "We will carry these memories with us always.",
    faith: "With faith and family close, the family gives thanks.",
  }[v.style] || "";
  const close = v.close || defaultClose;
  if (close) paras.push(close);

  return paras.filter(Boolean).join("\n\n");
}

// ---------- eulogy outline ----------

function composeEulogy(v) {
  const P = PRON[v.pron] || PRON.they;
  const name = v.name || "[Full name]";
  const rel = v.rel || "[relationship]";
  const speaker = v.speaker || "[your name]";
  const tone = v.tone || "warm";

  const openers = {
    warm: "I'm " + speaker + ", and I was " + name + "'s " + rel + ".",
    light: "I'm " + speaker + ", and I was " + name + "'s " + rel + ", which means I have a hundred stories and only a few minutes.",
    formal: "My name is " + speaker + ", and I had the privilege of knowing " + name + " as " + rel + ".",
  };
  const transitions = {
    warm: "The first thing that comes to mind when I think of " + name + " is",
    light: "I was asked to be moving, but " + name + " would have started with",
    formal: "It is a privilege to stand here and share what " + name + "'s life taught us.",
  };

  const lines = [];
  lines.push("Eulogy outline for " + name + " (" + rel + ")");
  lines.push("Tone: " + ({ warm: "warm", light: "lighthearted", formal: "formal" }[tone] || tone));
  lines.push("");
  lines.push("1. Opening");
  lines.push("   - Introduce yourself and your relationship to " + name + ".");
  lines.push("   - Example opener: \"" + openers[tone] + "\"");
  lines.push("");
  lines.push("2. What " + name + " taught us");
  lines.push("   - Prompt: " + (v.teach || "One lesson, big or small, that you still carry."));
  lines.push("   - Example transition: \"" + transitions[tone] + "\"");
  lines.push("");
  lines.push("3. A story that shows who " + P.s + " " + P.bePast);
  lines.push("   - Prompt: " + (v.story || "One memory: where you were, what happened, what " + P.s + " said or did."));
  lines.push("   - Story shape: set the scene, what happened, what it says about " + P.p + ", one sentence of what it means to you now.");
  lines.push("");
  lines.push("4. A phrase " + P.s + " always said (optional)");
  lines.push("   - Prompt: " + (v.phrase || "A few words " + P.s + " said often enough to become a greeting."));
  lines.push("   - Use it: say the phrase, then one line about why the room smiled.");
  lines.push("");
  lines.push("5. What we will miss most");
  lines.push("   - Prompt: " + (v.miss || "The small ordinary things: a call, a seat at the table, a habit."));
  lines.push("");
  lines.push("6. Closing");
  lines.push("   - Thank everyone for being there.");
  lines.push("   - Invite one small way to remember " + name + ": a dish, a song, a walk in a place " + P.s + " loved.");
  return lines.join("\n");
}

// ---------- pro packs ----------

const STORY_BANK = [
  "A time " + "{pron}" + " made you laugh out loud.",
  "A piece of advice " + "{pron}" + " gave that you still use.",
  "A tradition " + "{pron}" + " started or kept.",
  "A skill " + "{pron}" + " had that seemed magic up close.",
  "A small kindness " + "{pron}" + " showed a stranger.",
  "A meal " + "{pron}" + " made that people still ask about.",
  "A place " + "{pron}" + " loved and talked about often.",
  "A rule " + "{pron}" + " had, and whether you followed it.",
  "A time " + "{pron}" + " changed your mind about something.",
  "A gift " + "{pron}" + " gave and what it said about " + "{pron}" + ".",
  "A phrase " + "{pron}" + " said that became a family motto.",
  "A chore " + "{pron}" + " never complained about.",
  "A time " + "{pron}" + " was wrong and admitted it.",
  "A photo " + "{pron}" + " kept and why.",
  "A way " + "{pron}" + " greeted everyone in a room.",
  "A time " + "{pron}" + " stood up for someone.",
  "A hobby " + "{pron}" + " took up later in life.",
  "A time " + "{pron}" + " got lost and how " + "{pron}" + " handled it.",
  "A question " + "{pron}" + " asked everyone at dinner.",
  "A time " + "{pron}" + " taught you something without meaning to.",
  "A sound or song that belongs to " + "{pron}" + ".",
  "A time " + "{pron}" + " broke a rule for a good reason.",
  "A piece of " + "{pron}" + " clothing or object you kept.",
  "A time " + "{pron}" + " surprised you with generosity.",
  "A way " + "{pron}" + " showed love without saying it.",
  "A time " + "{pron}" + " was the teacher, not the student.",
  "A habit " + "{pron}" + " had every single day.",
  "A time " + "{pron}" + " made a plan and stuck to it.",
  "A person " + "{pron}" + " admired and why.",
  "A last conversation with " + "{pron}" + ", and what you wish you had said.",
];

function pronounFill(text, P) {
  return text.replace(/\{pron\}/g, P.s).replace(/\{pronO\}/g, P.o);
}

function proBlockHtml(m) {
  const P = PRON[$(m === "obit" ? "f-pron" : "e-pron").value] || PRON.they;
  const parts = [];
  if (m === "obit") {
    const raw = [
      "In the quiet after, we found grace.",
      "A life measured not in years but in kindnesses.",
      "The door {pron} left open behind {pronO} still lets light in.",
      "Gone from the room, not from the story.",
      "Every surface {pron} touched will hold a memory.",
      "The best eulogy is how we live next.",
      "Count the blessings, not the days.",
      "A song {pron} would have played, right now.",
      "What love has given, nothing can take away.",
      "The kettle, the chair, the garden gate: the small things stay.",
      "We keep {pron} the way gardens keep the rain.",
      "Rest well, and begin again.",
    ];
    parts.push("<h4>Extra opening and closing lines</h4><ul>" +
      raw.map((s) => "<li>" + esc(pronounFill(s, P)) + "</li>").join("") + "</ul>");
    parts.push("<h4>Newspaper length presets</h4><ul>" +
      "<li>60 words: announcement, one family or work line, service line.</li>" +
      "<li>100 words: add birth line and survivors.</li>" +
      "<li>150 words: add interests and a closing line.</li>" +
      "</ul>");
  } else {
    parts.push("<h4>Eulogy story bank (30 prompts)</h4><ul>" +
      STORY_BANK.map((s) => "<li>" + esc(pronounFill(s, P)) + "</li>").join("") + "</ul>");
  }
  return parts.join("");
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ---------- render ----------

function currentText() {
  if (mode === "obit") {
    return composeObituary({
      pron: val("f-pron"), name: val("f-name"), age: val("f-age"),
      ddate: val("f-ddate"), dplace: val("f-dplace"),
      bdate: val("f-bdate"), bplace: val("f-bplace"), style: val("f-style"),
      family: val("f-family"), work: val("f-work"), int: val("f-int"),
      surv: val("f-surv"), serv: val("f-serv"), close: val("f-close"),
    });
  }
  return composeEulogy({
    pron: val("e-pron"), name: val("e-name"), rel: val("e-rel"),
    tone: val("e-tone"), speaker: val("e-speaker"), teach: val("e-teach"),
    story: val("e-story"), phrase: val("e-phrase"), miss: val("e-miss"),
  });
}

function render() {
  const text = currentText();
  const prev = $("preview");
  const touched = mode === "obit"
    ? (val("f-name") || val("f-ddate") || val("f-surv") || val("f-serv"))
    : (val("e-name") || val("e-teach") || val("e-story") || val("e-miss"));
  if (!touched) {
    prev.innerHTML = '<p class="draft-empty">Fill in a name to see the draft build here. ' +
      "Everything stays in this browser.</p>";
  } else {
    prev.textContent = text;
  }
  const w = wordCount(text);
  $("preview-note").textContent = touched ? w + " words. Edit freely in your own words." : "";
  const unlocked = !!localStorage.getItem("studio_pro_key");
  const block = $("pro-block");
  block.hidden = !unlocked;
  if (unlocked) {
    $("pro-lines").innerHTML = proBlockHtml(mode);
  }
}

function setMode(m) {
  mode = m;
  $("tab-obit").setAttribute("aria-selected", m === "obit" ? "true" : "false");
  $("tab-eul").setAttribute("aria-selected", m === "eul" ? "true" : "false");
  $("form-obit").hidden = m !== "obit";
  $("form-eul").hidden = m !== "eul";
  $("preview-title").textContent = m === "obit" ? "Draft" : "Outline";
  render();
}

// ---------- actions ----------

function copyDraft() {
  const text = $("preview").textContent;
  const done = () => {
    const b = $("btn-copy");
    b.textContent = "Copied";
    setTimeout(() => { b.textContent = "Copy"; }, 1500);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (e) { /* ignore */ }
  document.body.removeChild(ta);
  done();
}

function downloadDraft() {
  const text = $("preview").textContent;
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = mode === "obit" ? "obituary-draft.txt" : "eulogy-outline.txt";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function unlockPro() {
  const key = val("pro-key");
  const status = $("pro-status");
  if (localStorage.getItem("studio_pro_key")) {
    localStorage.removeItem("studio_pro_key");
    $("pro-unlock-btn").textContent = "Unlock";
    status.textContent = "Key removed. Pro packs are locked again.";
    render();
    return;
  }
  if (key.length < 6) {
    status.textContent = "That key is too short. Check the key from your download and try again.";
    return;
  }
  localStorage.setItem("studio_pro_key", key);
  $("pro-unlock-btn").textContent = "Remove key";
  status.textContent = "Unlocked. The extra lines and story bank now show under the draft.";
  render();
}

// ---------- wire up ----------

document.addEventListener("DOMContentLoaded", () => {
  $("tab-obit").addEventListener("click", () => setMode("obit"));
  $("tab-eul").addEventListener("click", () => setMode("eul"));
  document.querySelectorAll(".studio-form input, .studio-form select, .studio-form textarea")
    .forEach((el) => el.addEventListener("input", render));
  $("btn-copy").addEventListener("click", copyDraft);
  $("btn-dl").addEventListener("click", downloadDraft);
  $("btn-print").addEventListener("click", () => window.print());
  $("pro-unlock-btn").addEventListener("click", unlockPro);
  if (localStorage.getItem("studio_pro_key")) {
    $("pro-unlock-btn").textContent = "Remove key";
  }
  if (PRO_URL) {
    const a = $("pro-buy");
    a.href = PRO_URL;
    a.hidden = false;
    $("pro-status").textContent = "Buy a key, paste it here, and the extra lines and story bank appear under the draft.";
  }
  render();
});
