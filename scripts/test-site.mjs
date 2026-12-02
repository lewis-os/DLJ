import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve("docs");
const base = "/DLJ/";
const edition = "editions/2026-q4";
const editionUrl = `${base}${edition}/`;
const top10Page = path.join(root, edition, "index.html");
const publicFiles = ["ARTICLE.md", "DLJ_Top_10.pdf", "SKILL.md", "cover.png", "index.html"];
const html = [];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(entry => {
  const file = path.join(d, entry.name);
  if (entry.isDirectory()) walk(file);
  else if (entry.name.endsWith(".html")) html.push(file);
});
walk(root);

for (const file of html) {
  const body = fs.readFileSync(file, "utf8");
  assert.match(body, /<title>/, file);
  assert.match(body, /<main(?:\s|>)/, file);
  if (file !== top10Page) assert.ok(body.includes("site.css"), file);

  for (const [, ref] of body.matchAll(/(?:src|href)="((?:\/DLJ\/|\.\/)[^"#?]*)"/g)) {
    const resolved = ref.startsWith(base)
      ? path.join(root, ref.slice(base.length))
      : path.resolve(path.dirname(file), ref);
    const target = ref.endsWith("/") ? path.join(resolved, "index.html") : resolved;
    assert.ok(target.startsWith(root + path.sep) && fs.existsSync(target), `${file} → ${ref}`);
  }
}

const output = path.join(root, edition);
assert.deepEqual(fs.readdirSync(output).sort(), publicFiles);
for (const name of publicFiles) {
  const source = fs.readFileSync(path.join("issues", "2026-q4", name));
  assert.deepEqual(fs.readFileSync(path.join(output, name)), source, name);
}
for (const file of ["index.html", "archive/index.html"]) {
  assert.ok(fs.readFileSync(path.join(root, file), "utf8").includes(`href="${editionUrl}"`), file);
}
const article = fs.readFileSync(path.join(output, "ARTICLE.md"), "utf8");
assert.equal([...article.matchAll(/^## (\d{2}) \|/gm)].length, 10);
for (const suffix of ["", "DLJ_Top_10.pdf", "SKILL.md"]) {
  assert.ok(article.includes(`(https://lewis-os.github.io${editionUrl}${suffix})`), suffix);
}
assert.equal(fs.readFileSync(path.join(output, "DLJ_Top_10.pdf")).subarray(0, 5).toString(), "%PDF-");
console.log(`Validated ${html.length} HTML pages, internal links and all five Top 10 files.`);
