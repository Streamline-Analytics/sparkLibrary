"use strict";
const data = JSON.parse(document.getElementById("inventory").textContent);
const F = data.folders,
  local = data.local || [],
  recipes = "Recipes",
  all = "All folders",
  search = "Search results",
  companies = "Companies",
  onSpark = "Spark only";
const groups = [
    "Models",
    "Assistants",
    "Runtime",
    "Adapters",
    "Studio",
    "Metadata",
  ],
  colours = ["#b4a7fd", "#87dacf", "#7aa8ea", "#e4bb78", "#f19787", "#c9cdda"];
const el = (id) => document.getElementById(id),
  fmt = (n) => n.toLocaleString("en-AU"),
  esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  bytes = (n) =>
    n >= 1e12
      ? (n / 1e12).toFixed(2) + " TB"
      : n >= 1e9
        ? (n / 1e9).toFixed(2) + " GB"
        : n >= 1e6
          ? (n / 1e6).toFixed(2) + " MB"
          : n >= 1e3
            ? (n / 1e3).toFixed(1) + " KB"
            : n + " B",
  sum = (xs) => xs.reduce((v, x) => v + x.size, 0);
const shapes = {
  recipes: "M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M3 18h16M8 7h7M8 11h4",
  all: "M3 5h7l2 3h9v12H3z",
  Models: "M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10",
  Assistants:
    "M9 3c0 6-2 8-7 9 5 1 7 3 7 9 1-6 3-8 8-9-5-1-7-3-8-9M19 3v6M16 6h6",
  Runtime:
    "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3",
  Adapters: "M4 7h6m4 0h6M4 17h10m4 0h2M10 5h4v4h-4zM14 15h4v4h-4z",
  Studio: "M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h.1",
  Metadata: "M5 2h10l4 4v16H5zM9 11h6M9 15h6M9 7h2",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  list: "M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12",
  x: "M5 5l14 14M19 5 5 19",
  go: "M5 12h14M13 6l6 6-6 6",
  open: "M8 16 20 4M11 4h9v9M6 6H3v15h15v-3",
  menu: "M3 5h18M3 12h18M3 19h18",
  copy: "M8 8h13v13H8zM16 8V3H3v13h5",
  date: "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4",
};
const icon = (n) =>
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  shapes[n] +
  '"/></svg>';

shapes.companies =
  "M3 21h18M5 21V3h10v18M15 10h5v11M8 7h1m2 0h1M8 11h1m2 0h1M8 15h1m2 0h1";
shapes.spark = "M3 4h18v6H3zM3 14h18v6H3zM6 7h1M6 17h1M16 7h2M16 17h2";
const countFiles = (xs) => xs.reduce((n, x) => n + x.files.length, 0);
const storage = data.storage;
const companyNames = [
  ...new Set(
    [...F, ...local]
      .filter((x) => ["Assistants", "Models"].includes(x.cat))
      .map((x) => x.company),
  ),
].sort((a, b) =>
  a === "Unattributed" ? 1 : b === "Unattributed" ? -1 : a.localeCompare(b),
);
const colorFor = (company) => Math.max(0, companyNames.indexOf(company)) % 8;
const lookup = new Map();
for (const x of [...F, ...local]) {
  x.k = colorFor(x.company);
  x.members = [x];
  x.source = x.owner;
  x.subtitle = x.owner + "  /  " + x.cat;
  x.size = x.files.reduce((v, f) => v + f[1], 0);
  x.local = local.includes(x);
  lookup.set(x.id, x);
}
const R = data.recipes.map((r, index) => {
  const members = r.folders.map((id) => lookup.get(id));
  return {
    ...r,
    members,
    k: index,
    cat: recipes,
    files: members.flatMap((f) => f.files),
    size: sum(members),
  };
});
const isRecipe = (x) => x.cat === recipes;
const status = (x) =>
  x.local
    ? onSpark
    : x.replica
      ? "NAS + Spark"
      : x.members.length
        ? "On NAS"
        : "Missing";
const badge = (x) =>
  '<span class="pill ' +
  (x.local ? "local" : x.members.length ? "" : "miss") +
  '">' +
  status(x) +
  "</span>";
const palette = [
  ["#ded6ff", "#b29bf9", "#6446b5"],
  ["#ffe3c9", "#ffad7c", "#bb4d26"],
  ["#ccf4eb", "#79d9c8", "#167966"],
  ["#d2eaff", "#94c7fc", "#2363ac"],
  ["#ffeab3", "#ffd46b", "#a46909"],
  ["#ffdbea", "#ff99ae", "#b63662"],
  ["#dff5c3", "#b6df87", "#52772d"],
  ["#f1f3fa", "#d7daea", "#76809f"],
];
function art(i, badge = "", small = false) {
  const [p, q, c] = palette[i % palette.length];
  let lines = "";
  for (let n = 0; n < 28; n++) {
    let angle = (i * 28 + n * (3 + (i % 4))) % 360,
      tx = 210 + 32 * Math.cos(i * 1.6 + n / 8),
      ty = 62 + 16 * Math.sin(i + n / 8),
      rx = 42 + n * 1.77,
      ry = 19 + n * (1 + (i % 3) * 0.32);
    lines +=
      '<ellipse cx="' +
      tx.toFixed(2) +
      '" cy="' +
      ty.toFixed(2) +
      '" rx="' +
      rx +
      '" ry="' +
      ry +
      '" transform="rotate(' +
      angle +
      " " +
      tx.toFixed(2) +
      " " +
      ty.toFixed(2) +
      ')"/>';
  }
  return (
    '<div class="cover" style="--p:' +
    p +
    ";--q:" +
    q +
    '"><svg aria-hidden="true" viewBox="' +
    (small ? "150 5 114 114" : "0 0 320 124") +
    '" preserveAspectRatio="xMidYMid slice" class="art" fill="none" stroke="' +
    c +
    '" stroke-opacity=".76" stroke-width=".95">' +
    lines +
    "</svg>" +
    badge +
    "</div>"
  );
}

// Keep local-only models separate from the NAS inventory and storage totals.
const C = companyNames.map((title, k) => {
  const folders = F.filter(
    (f) => f.company === title && ["Assistants", "Models"].includes(f.cat),
  );
  const sparks = local.filter((f) => f.company === title);
  const models = [...folders.filter((f) => f.cat === "Models"), ...sparks];
  const families = [...new Set(models.map((f) => f.family || f.title))];
  const recipes = R.filter((x) => x.company === title);
  return {
    title,
    k,
    folders,
    sparks,
    models,
    recipes,
    files: [...folders, ...sparks].flatMap((x) => x.files),
    size: sum(folders) + sum(sparks),
    subtitle: families.join(" · "),
  };
});
let view = companies,
  selected = null,
  mode = "grid",
  filter = "All",
  opened = null,
  toastTimer;
const dataset = (v) =>
  v === companies
    ? C
    : v === recipes
      ? R
      : v === onSpark
        ? local
        : v === all
          ? F
          : F.filter((x) => x.cat === v);
function nav() {
  const links = [companies, recipes, all, ...groups, onSpark];
  el("nav").innerHTML = links
    .map(
      (v, i) =>
        (i === 0
          ? '<div class="caps section">Browse</div>'
          : i === 3
            ? '<div class="caps section">NAS folders</div>'
            : v === onSpark
              ? '<div class="caps section">On device</div>'
              : "") +
        '<button class="nav ' +
        (v === view ? "sel" : "") +
        '" data-view="' +
        v +
        '" ' +
        (v === view ? 'aria-current="page"' : "") +
        ">" +
        icon(
          ["companies", "recipes", "all"][i] || (v === onSpark ? "spark" : v),
        ) +
        v +
        '<span class="num">' +
        dataset(v).length +
        "</span></button>",
    )
    .join("");
  el("usage").innerHTML =
    '<div class="caps quiet">' +
    esc(storage) +
    "</div><h3>" +
    bytes(sum(F)) +
    '</h3><div class="bar">' +
    groups
      .filter((v) => dataset(v).length)
      .map(
        (v) =>
          '<i style="flex:' +
          sum(dataset(v)) +
          ";background:" +
          colours[groups.indexOf(v)] +
          '" title="' +
          v +
          " · " +
          bytes(sum(dataset(v))) +
          '"></i>',
      )
      .join("") +
    '</div><p class="small quiet">' +
    fmt(countFiles(F)) +
    " files in " +
    F.length +
    ' folders</p><p class="small quiet">Snapshot · ' +
    esc(data.date) +
    "</p>";
}
function companyCard(c, list) {
  const tag = c.folders.length
    ? c.sparks.length || c.folders.some((f) => f.replica)
      ? "NAS + Spark"
      : "On NAS"
    : "Spark only";
  const n = c.models.length;
  const button =
    '<button class="' +
    (list ? "row" : "card") +
    ' companyCard" data-company="' +
    c.k +
    '">';
  const caption = esc(c.subtitle);
  const total = bytes(c.size);
  if (list)
    return (
      button +
      art(c.k, "", true) +
      "<div><h3>" +
      esc(c.title) +
      "</h3><p>" +
      caption +
      " · " +
      tag +
      '</p></div><span class="num quiet files">' +
      n +
      ' models</span><span class="num">' +
      total +
      "</span>" +
      icon("go") +
      "</button>"
    );
  const counter =
    '<span class="companyCount"><b>' +
    n +
    "</b>" +
    (n === 1 ? "model" : "models") +
    "</span>";
  return (
    button +
    art(c.k, counter).replace('class="cover"', 'class="cover brandArt"') +
    '<div class="desc"><h2>' +
    esc(c.title) +
    "</h2><p>" +
    caption +
    '</p><div class="footer"><b>' +
    total +
    "</b><span>" +
    tag +
    "</span>" +
    icon("go") +
    "</div></div></button>"
  );
}
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
function matches(x, term) {
  if (!term) return true;
  return (
    plain(
      [
        x.title,
        x.subtitle,
        x.rack,
        x.git,
        x.rev,
        x.path,
        x.note,
        x.source,
        x.company,
        x.family,
        x.publisher,
        x.replica,
        ...x.members.map((m) => m.title),
      ].join(" "),
    ).includes(term) ||
    x.files.some(
      (f) =>
        plain(f[0]).includes(term) ||
        (term.length >= 8 && (f[2] || "").includes(term)),
    )
  );
}
function card(x, list) {
  let id = isRecipe(x)
      ? "r" + R.indexOf(x)
      : x.local
        ? "s" + local.indexOf(x)
        : "f" + F.indexOf(x),
    n = fmt(x.files.length),
    size = x.size ? bytes(x.size) : "Missing";
  let info = isRecipe(x)
    ? x.subtitle
    : [
        x.company,
        x.owner,
        x.local ? onSpark : x.replica ? "NAS + Spark" : x.cat,
      ]
        .filter(Boolean)
        .join("  /  ");
  let infoLine = esc(info) + (list && isRecipe(x) ? "  ·  " + esc(x.rack) : "");
  if (list)
    return (
      '<button class="row" data-id="' +
      id +
      '">' +
      art(x.k, "", true) +
      "<div><h3>" +
      esc(x.title) +
      "</h3><p>" +
      infoLine +
      '</p></div><span class="num quiet files">' +
      n +
      ' files</span><span class="num">' +
      size +
      "</span>" +
      icon("go") +
      "</button>"
    );
  return (
    '<button class="card" data-id="' +
    id +
    '">' +
    art(x.k, badge(x)) +
    '<div class="desc"><div class="byline">' +
    esc(x.company) +
    "</div><h2>" +
    esc(x.title) +
    "</h2><p>" +
    infoLine +
    '</p><div class="footer"><b>' +
    (x.size ? size : "Link only") +
    "</b><span>" +
    esc(x.rack) +
    "</span>" +
    icon("go") +
    "</div></div></button>"
  );
}

function sortRows(xs) {
  const choice = el("sort").value;
  if (choice === "default") return xs;
  return [...xs].sort((a, b) =>
    choice === "name"
      ? a.title.localeCompare(b.title)
      : choice === "size"
        ? b.size - a.size
        : b.files.length - a.files.length,
  );
}
function companyDetails(c) {
  const sections = [
    ["Recipes", c.recipes, true],
    ["Models on NAS", c.folders.filter((x) => x.cat === "Models")],
    ["Assistants on NAS", c.folders.filter((x) => x.cat === "Assistants")],
    [onSpark, c.sparks],
  ];
  return sections
    .filter(([, xs]) => xs.length)
    .map(
      ([label, xs, grid]) =>
        '<section class="ownerSection"><h2 class="contentsHeader">' +
        label +
        "<span>" +
        xs.length +
        '</span></h2><div class="' +
        (grid ? "grid" : "list") +
        '">' +
        sortRows(xs)
          .map((x) => card(x, !grid))
          .join("") +
        "</div></section>",
    )
    .join("");
}
function render() {
  const q = el("query").value.trim(),
    query = plain(q),
    isSearch = !!q,
    inRecipes = view === recipes && !isSearch;
  const inCompanies = view === companies && !isSearch,
    active = inCompanies && selected;
  let allRows = isSearch
    ? [...R, ...F, ...local].filter((x) => matches(x, query))
    : dataset(view);
  let filters = inRecipes
    ? ["All", "On NAS", "Missing"]
    : isSearch
      ? ["All", "Recipes", "Folders", onSpark]
      : [];
  const filt = (x, f) =>
    f === "All" ||
    (f === "Recipes"
      ? isRecipe(x)
      : f === "Folders"
        ? !isRecipe(x) && !x.local
        : status(x) === f);
  if (!filters.includes(filter)) filter = "All";
  let rows = sortRows(allRows.filter((x) => filt(x, filter)));
  el("eyebrow").textContent = isSearch
    ? "Across the library"
    : active
      ? "Model library  /  Companies"
      : inCompanies
        ? "Model library  /  DGX Spark"
        : inRecipes
          ? "Recipe index  /  DGX Spark"
          : view === onSpark
            ? "Local storage"
            : storage;
  el("title").textContent = isSearch ? search : active ? active.title : view;
  el("sub").textContent = isSearch
    ? rows.length + " matches for “" + q + "”"
    : active
      ? active.models.length +
        " model folders  ·  " +
        active.recipes.length +
        " recipes  ·  " +
        bytes(active.size)
      : inCompanies
        ? "Browse by original model developer. Each card includes the matching assistants."
        : inRecipes
          ? R.filter((r) => r.members.length).length +
            " of " +
            R.length +
            " recipes have weights on the NAS."
          : rows.length +
            " folders  ·  " +
            fmt(countFiles(rows)) +
            " files  ·  " +
            bytes(sum(rows));
  const hint = inCompanies
    ? '<span class="small quiet">' +
      C.length +
      " groups  ·  " +
      dataset("Models").length +
      " NAS models  ·  " +
      local.length +
      " Spark only</span>"
    : '<span class="small quiet">Select a folder to inspect its files</span>';
  el("tabs").innerHTML = active
    ? "<button data-owners>← All companies</button>"
    : filters.length
      ? filters
          .map(
            (v) =>
              '<button class="' +
              (filter === v ? "sel" : "") +
              '" data-filter="' +
              v +
              '" aria-pressed="' +
              (filter === v) +
              '">' +
              v +
              "<span>" +
              allRows.filter((x) => filt(x, v)).length +
              "</span></button>",
          )
          .join("")
      : hint;
  if (isSearch)
    el("tabs").innerHTML += "<button data-clear>Clear search</button>";
  const switchable = (inCompanies && !active) || inRecipes;
  let layout = switchable ? mode : "list";
  for (let v of ["grid", "list"]) {
    el(v).hidden = !switchable;
    el(v).setAttribute("aria-pressed", String(layout === v));
  }
  el("results").className = active ? "sections" : layout;
  el("results").innerHTML = active
    ? companyDetails(active)
    : rows
        .map((x) => (inCompanies ? companyCard : card)(x, layout === "list"))
        .join("") ||
      '<div class="empty"><h2>No matches</h2><p class="quiet">Try another filter, model name or revision.</p><button class="action" data-clear>Clear filters</button></div>';
  el("end").textContent = inCompanies
    ? "Company totals include model and assistant folders. Shared assets and runtime caches are listed separately. Select a company to see the publishers of individual versions."
    : inRecipes
      ? "On NAS means the listed weights were found. This snapshot does not report live serving status."
      : isSearch
        ? "Recipes group related folders. The same file can appear in both recipe and folder results."
        : view === onSpark
          ? "Spark-only files are excluded from NAS totals."
          : "Each file counts once. Folder totals use decimal units and exclude recipe archives and catalogue documents.";
}

function external(url, label) {
  return (
    '<a class="action" target="_blank" rel="noopener noreferrer" href="' +
    esc(url) +
    '">' +
    label +
    icon("open") +
    "</a>"
  );
}
function copyPath(path, label = "Copy path") {
  return (
    '<button class="action" data-copy="' +
    esc(path) +
    '">' +
    icon("copy") +
    label +
    "</button>"
  );
}
function folder(f, i) {
  let hf = f.rev
    ? external(
        "https://huggingface.co/" + f.owner + "/" + f.title + "/tree/" + f.rev,
        "Hugging Face",
      )
    : "";
  return (
    '<div class="box"><strong>' +
    esc(f.title) +
    '</strong><div class="small quiet">' +
    esc(f.owner) +
    "  ·  " +
    fmt(f.files.length) +
    " files  ·  " +
    bytes(f.size) +
    '</div><div class="path">' +
    esc(f.path) +
    '</div><div class="flex">' +
    copyPath(f.path) +
    hf +
    "</div></div>"
  );
}

function files(q = "") {
  let html = "",
    total = 0;
  for (const f of opened.members) {
    const a = f.files.filter(
      ([name, n, h]) =>
        !q || name.toLowerCase().includes(q) || (h && h.includes(q)),
    );
    total += a.length;
    if (a.length)
      html +=
        '<div class="small quiet" style="overflow-wrap:anywhere;margin:16px 0 8px">' +
        esc(f.title) +
        "</div>";
    for (const [name, n, h] of a) {
      html +=
        '<div class="file"><div class="flex split"><b>' +
        esc(name) +
        '</b><span class="num">' +
        bytes(n) +
        "</span></div><details><summary>" +
        (h ? "SHA-256" : "File path") +
        "</summary>" +
        (h ? '<div class="sha">' + esc(h) + "</div>" : "") +
        '<div class="flex wrap">' +
        (h ? copyPath(h, "Copy hash") : "") +
        copyPath(f.path + "/" + name, "Copy file path") +
        "</div></details></div>";
    }
  }
  el("filecount").textContent =
    fmt(total) + " of " + fmt(opened.files.length) + " files";
  el("files").innerHTML =
    html || '<p class="quiet">No files match this filter.</p>';
}
function show(x) {
  opened = x;
  const isR = isRecipe(x);
  el("kind").textContent = isR
    ? "Recipe"
    : x.local
      ? "Spark folder"
      : "NAS folder";
  let body =
    art(x.k, badge(x)) +
    '<div class="byline">' +
    esc(x.company) +
    '</div><h2 id="entry">' +
    esc(x.title) +
    '</h2><p class="quiet">' +
    esc(x.subtitle) +
    (isR ? "  ·  " + esc(x.rack) : "") +
    "</p>";
  if (x.note) body += '<div class="note">' + esc(x.note) + "</div>";
  if (x.replica) {
    body +=
      '<div class="box"><strong>Also on Spark</strong><div class="path">' +
      esc(x.replica) +
      "</div>" +
      copyPath(x.replica, "Copy Spark location") +
      "</div>";
  }
  if (isR) {
    body +=
      '<h3>Recipe source</h3><div class="box"><strong>' +
      esc(x.source) +
      '</strong><div class="sha">' +
      esc(x.git) +
      (x.rev ? " · " + esc(x.rev.slice(0, 12)) : "") +
      "</div>";
    let git = "https://github.com/" + x.git + (x.rev ? "/tree/" + x.rev : "");
    if (x.checkout) body += '<div class="path">' + esc(x.checkout) + "</div>";
    body +=
      '<div class="flex">' +
      external(git, "View on GitHub") +
      (x.checkout ? copyPath(x.checkout, "Copy source path") : "") +
      "</div>";
    if (x.archive)
      body +=
        '<details><summary>NAS recipe archive</summary><div class="path">' +
        esc(x.archive.path) +
        '</div><div class="sha">SHA-256 · ' +
        esc(x.archive.hash) +
        "</div>" +
        copyPath(x.archive.path) +
        "</details>";
    body += "</div>";
  }
  if (x.members.length) {
    body +=
      "<h3>" +
      (x.local ? "Spark" : "NAS") +
      " storage  ·  " +
      bytes(x.size) +
      "</h3>" +
      x.members.map(folder).join("");
    const pins = [...new Set(x.members.map((f) => f.pin).filter(Boolean))];
    if (pins.length)
      body +=
        '<details><summary>Catalogue verification</summary><p class="quiet small">Checksums are from the verified inventory, captured ' +
        esc(data.date) +
        ".</p>" +
        pins
          .map(
            (p) =>
              '<div class="sha">catalog.json · SHA-256<br>' + esc(p) + "</div>",
          )
          .join("") +
        "</details>";
    body +=
      '<h3 id="filecount"></h3><label class="search">' +
      icon("search") +
      '<input type="search" id="filefilter" placeholder="Filter files or SHA-256" aria-label="Filter files"></label><div id="files"></div>';
  }
  el("pane").innerHTML = body;
  if (x.members.length) {
    files();
    el("filefilter").oninput = (e) =>
      files(e.target.value.trim().toLowerCase());
  }
  el("panel").showModal();
  el("panel").scrollTop = 0;
  el("close").focus();
}
function flash(s) {
  clearTimeout(toastTimer);
  el("toast").textContent = s;
  toastTimer = setTimeout(() => (el("toast").textContent = ""), 2100);
}
async function copy(s) {
  try {
    await navigator.clipboard.writeText(s);
    flash("Copied");
    return;
  } catch {}
  let a = document.createElement("textarea");
  a.value = s;
  el("pane").append(a);
  a.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {}
  if (ok) {
    a.remove();
    flash("Copied");
  } else {
    flash("Copy the selected text");
  }
}
function change(v, c = null) {
  view = v;
  selected = c;
  filter = "All";
  el("query").value = "";
  document.body.classList.remove("drawer");
  nav();
  render();
  window.scrollTo(0, 0);
}
el("nav").onclick = (e) => {
  let b = e.target.closest("button");
  if (b) change(b.dataset.view);
};
el("results").onclick = (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-clear")) return change(view);
  if (b.hasAttribute("data-company"))
    return change(companies, C[Number(b.dataset.company)]);
  let id = b.dataset.id;
  show((id[0] === "r" ? R : id[0] === "s" ? local : F)[Number(id.slice(1))]);
};
el("tabs").onclick = (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-clear")) return change(view);
  if (b.hasAttribute("data-owners")) return change(companies);
  filter = b.dataset.filter;
  render();
};
el("query").oninput = () => {
  filter = "All";
  render();
};
el("sort").onchange = render;
for (let v of ["grid", "list"]) {
  el(v).innerHTML = icon(v);
  el(v).onclick = () => {
    mode = v;
    render();
  };
}
el("pane").onclick = (e) => {
  let b = e.target.closest("[data-copy]");
  if (b) copy(b.dataset.copy);
};
el("menu").onclick = () => document.body.classList.add("drawer");
el("shade").onclick = () => document.body.classList.remove("drawer");
el("glass").innerHTML = icon("search");
el("menu").innerHTML = icon("menu");
el("stamp").innerHTML =
  icon("date") +
  '<span class="quiet">Snapshot</span><b>' +
  esc(data.date) +
  "</b>";
el("close").innerHTML = icon("x");
el("close").onclick = () => el("panel").close();
el("panel").onclick = (e) => {
  if (
    e.target === el("panel") &&
    e.clientX < el("panel").getBoundingClientRect().left
  )
    el("panel").close();
};
el("panel").onclose = () => {
  el("pane").replaceChildren();
  el("toast").textContent = "";
  opened = null;
};
document.onkeydown = (e) => {
  if (el("panel").open) {
    if (e.key === "Escape") {
      e.preventDefault();
      el("panel").close();
    }
    return;
  }
  if (e.key === "Escape") {
    document.body.classList.remove("drawer");
    if (el("query").value) change(view);
  }
  if (e.key === "/" && e.target.tagName !== "INPUT") {
    e.preventDefault();
    el("query").focus();
  }
};
nav();
render();
