"use strict";
const app = document.querySelector("#app"),
  $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const statKeys = ["hp", "atk", "def", "spa", "spd", "spe"],
  statNames = ["HP", "攻击", "防御", "特攻", "特防", "速度"];
const palette = {
  Grass: ["dcead6", "41613d"],
  Poison: ["eee0ef", "754681"],
  Fire: ["f7dfcf", "93472d"],
  Water: ["deebf5", "355f88"],
  Electric: ["f9edc4", "766020"],
  Bug: ["e6ebca", "566535"],
  Normal: ["e9e8e2", "626452"],
  Flying: ["e5ebf6", "485c8b"],
  Ground: ["f1e4cd", "7d572f"],
  Fairy: ["f7e0ef", "894873"],
  Fighting: ["f4dfd5", "873f2e"],
  Psychic: ["f4dce6", "89415f"],
  Rock: ["eae3cf", "6d5e38"],
  Steel: ["e0eaeb", "46616b"],
  Ice: ["def1ed", "316766"],
  Ghost: ["e8e4f1", "655282"],
  Dragon: ["e4e0f4", "624e88"],
  Dark: ["e5dfdb", "594c45"],
};
const num = (id) => String(id).padStart(4, "0");
function chip(t) {
  const [bg, fg] = palette[t] || palette.Normal;
  return (
    '<span class="chip" style="--tint:#' +
    bg +
    ";--ink:#" +
    fg +
    '">' +
    esc(DEX.types[t] || t) +
    "</span>"
  );
}
const speciesById = new Map(DEX.species.map((s) => [s.id, s]));
const homeState = { query: "", scroll: 0 };
let previous = "",
  cleanPage = () => {};
function title(name, extra = "", count = "") {
  return (
    '<div class="heading"><h1>' +
    esc(name) +
    '</h1><span class="label">' +
    esc(extra) +
    '</span><span class="count">' +
    esc(count) +
    "</span></div>"
  );
}
function search(id, text, value = "") {
  return (
    '<label class="search"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><input type="search" id="' +
    id +
    '" aria-label="' +
    esc(text) +
    '" placeholder="' +
    esc(text) +
    '" value="' +
    esc(value) +
    '"></label>'
  );
}
function back(hash, text) {
  return '<a class="back" href="#' + hash + '">← ' + esc(text) + "</a>";
}
function empty() {
  return '<p class="empty">没有找到匹配结果。</p>';
}
function matches(s, q) {
  const raw = q.trim().toLowerCase().replace(/^#/, "");
  return (
    !raw ||
    (/^\d+$/.test(raw)
      ? Number(raw) === s.id
      : s.name.toLowerCase().includes(raw) || s.en.toLowerCase().includes(raw))
  );
}
function dexPage() {
  app.innerHTML =
    title(
      "全国图鉴",
      "NATIONAL POKÉDEX",
      "全国编号 0001 — " + num(DEX.species.length),
    ) +
    search("query", "输入宝可梦名称或全国图鉴编号", homeState.query) +
    '<div class="grid" id="entries"></div>';
  const draw = () => {
    let q = $("query").value;
    homeState.query = q;
    let list = DEX.species.filter((s) => matches(s, q));
    $("entries").innerHTML =
      list
        .map(
          (s, i) =>
            '<a class="entry" href="#pokemon/' +
            s.id +
            '"><div class="thumb" style="--tint:#' +
            (palette[s.types[0]] || palette.Normal)[0] +
            '"><img loading="' +
            (i < 12 ? "eager" : "lazy") +
            '" src="assets/' +
            s.id +
            '.webp" alt=""></div><div class="entryinfo"><small>No. ' +
            num(s.id) +
            "</small><strong>" +
            esc(s.name) +
            '</strong><div class="chips">' +
            s.types.map(chip).join("") +
            "</div></div></a>",
        )
        .join("") || empty();
  };
  draw();
  $("query").oninput = draw;
  window.scrollTo(0, homeState.scroll);
}
function defensePanel(form) {
  const groups = new Map([4, 2, 0.5, 0.25, 0].map((factor) => [factor, []]));
  for (const attack of Object.keys(DEX.types)) {
    const factor = form.types.reduce(
      (v, defense) => v * DEX.chart[attack][defense],
      1,
    );
    if (factor !== 1) groups.get(factor).push(attack);
  }
  return (
    '<section class="panel"><h2>受击属性倍率</h2><p class="hint">按' +
    esc(form.name) +
    '的属性计算。特性、道具和场地可进一步改变实战伤害。</p><div class="matchups">' +
    [...groups]
      .filter(([, types]) => types.length)
      .map(
        ([factor, types]) =>
          '<div class="matchrow"><b>' +
          factor +
          " 倍" +
          (factor === 0 ? " · 免疫" : "") +
          '</b><div class="chips">' +
          types.map(chip).join("") +
          "</div></div>",
      )
      .join("") +
    "</div></section>"
  );
}
function evoTree(p) {
  const family = new Set(p.family.concat(p.id));
  const members = [...family].map((id) => speciesById.get(id)).filter(Boolean);
  function branch(s, seen) {
    if (seen.has(s.id)) return "";
    const next = new Set([...seen, s.id]);
    const kids = s.evolvesTo.filter(
      (id) => family.has(id) && speciesById.has(id),
    );
    return (
      '<div class="evogroup"><a class="evonode ' +
      (s.id === p.id ? "current" : "") +
      '" href="#pokemon/' +
      s.id +
      '">' +
      '<img src="assets/' +
      s.id +
      '.webp" alt="" width="44" height="44"><span>' +
      esc(s.name) +
      "</span></a>" +
      (kids.length
        ? ' → <div class="branches">' +
          kids.map((id) => branch(speciesById.get(id), next)).join("") +
          "</div>"
        : "") +
      "</div>"
    );
  }
  return members
    .filter((s) => !family.has(s.prevo))
    .map((s) => branch(s, new Set()))
    .join("");
}
function dragRail(el) {
  let down = false,
    x = 0,
    start = 0;
  el.onpointerdown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    down = true;
    x = e.clientX;
    start = el.scrollLeft;
    el.setPointerCapture(e.pointerId);
    el.classList.add("drag");
  };
  el.onpointermove = (e) => {
    if (down) el.scrollLeft = start + x - e.clientX;
  };
  el.onlostpointercapture = () => {
    down = false;
    el.classList.remove("drag");
  };
}
function detailPage(p, formKey) {
  let f = DEX.forms[formKey];
  if (!f || f.id !== p.id) f = p;
  const arts = window.ART?.[p.id] || [];
  let variants = (p.forms || [])
    .map((k) => DEX.forms[k])
    .filter((x) => x && x.key !== p.key);
  app.innerHTML =
    back("dex", "全国图鉴") +
    title(p.name, p.en.toUpperCase(), "No. " + num(p.id)) +
    '<div class="chips">' +
    f.types.map(chip).join("") +
    '</div><section class="panel"><div class="sectionhead"><h2>形态与闪光</h2>' +
    (arts.length > 1
      ? '<div class="controls"><span class="hint">' +
        arts.length +
        ' 组</span><button id="left" aria-label="向左浏览">←</button><button id="right" aria-label="向右浏览">→</button></div>'
      : "") +
    '</div><div id="rail" class="rail" tabindex="0" aria-label="横向浏览形态图片">' +
    arts
      .map(
        (a) =>
          '<div class="formcard"><h3>' +
          esc(a.name) +
          '</h3><div class="pair">' +
          [
            ["普通", a.normal],
            ["闪光", a.shiny],
          ]
            .map(
              ([label, url]) =>
                "<figure>" +
                (url
                  ? '<img draggable="false" loading="lazy" alt="' +
                    esc(a.name + label) +
                    '" src="' +
                    esc(url) +
                    '">'
                  : '<span class="hint">暂无独立配图</span>') +
                "<figcaption>" +
                label +
                "</figcaption></figure>",
            )
            .join("") +
          "</div></div>",
      )
      .join("") +
    "</div></section>" +
    (variants.length
      ? '<label class="moveinput">对战资料形态<select id="variant"><option value="' +
        p.key +
        '">' +
        esc(p.name) +
        "</option>" +
        variants
          .map(
            (x) =>
              '<option value="' +
              x.key +
              '" ' +
              (f.key === x.key ? "selected" : "") +
              ">" +
              esc(x.name) +
              "</option>",
          )
          .join("") +
        "</select></label>"
      : "") +
    '<section class="panel abilities"><h2>特性</h2>' +
    Object.entries(f.abilities)
      .map(([slot, k]) => {
        let a = DEX.abilities[k];
        return a
          ? "<p><b>" +
              esc(a.name) +
              (slot === "H" ? "（隐藏特性）" : "") +
              "</b>" +
              esc(a.desc) +
              "</p>"
          : "";
      })
      .join("") +
    '</section><section class="panel sectionhead"><div><h2>招式列表</h2><span class="hint">历代可学招式 · ' +
    f.moves.length +
    ' 项</span></div><a class="button primary" href="#learn/' +
    p.id +
    "/" +
    f.key +
    '">查看招式 →</a></section><section class="panel"><div class="sectionhead"><h2>种族值</h2><small>合计 ' +
    statKeys.reduce((n, k) => n + f.stats[k], 0) +
    '</small></div><div class="bars">' +
    statKeys
      .map(
        (k, i) =>
          "<span>" +
          statNames[i] +
          '</span><div class="bar"><i style="width:' +
          (f.stats[k] / 255) * 100 +
          '%"></i></div><b>' +
          f.stats[k] +
          "</b>",
      )
      .join("") +
    "</div></section>" +
    defensePanel(f) +
    '<section class="panel"><h2>进化链</h2>' +
    evoTree(p) +
    "</section>";
  dragRail($("rail"));
  if ($("left"))
    for (let [id, step] of [
      ["left", -1],
      ["right", 1],
    ])
      $(id).onclick = () =>
        $("rail").scrollBy({ left: step * 325, behavior: "smooth" });
  if ($("variant"))
    $("variant").onchange = (e) =>
      (location.hash = "pokemon/" + p.id + "/" + e.target.value);
}
const libraryNames = {
  moves: "招式查询",
  abilities: "特性查询",
  items: "道具查询",
  natures: "性格修正",
  status: "异常状态",
  weather: "天气查询",
  terrain: "场地查询",
  chart: "属性克制表",
};
const symbols = ["✦", "◎", "◇", "±", "✧", "☀", "▤", "×"];
function library() {
  app.innerHTML =
    title("资料检索", "REFERENCE") +
    '<div class="toolgrid">' +
    Object.entries(libraryNames)
      .map(
        ([k, v], i) =>
          '<a class="tool" href="#ref/' +
          k +
          '"><span class="mark">' +
          symbols[i] +
          "</span>" +
          v +
          '<span class="arrow">→</span></a>',
      )
      .join("") +
    "</div>";
}
const notes = {
  status: [
    ["灼伤", "每回合结束损失最大 HP 的 1/16。通常会使物理招式造成的伤害减半。"],
    ["麻痹", "速度减半，每次行动有 25% 的概率无法行动。"],
    ["中毒", "每回合结束损失最大 HP 的 1/8。"],
    [
      "剧毒",
      "首回合损失最大 HP 的 1/16，此后每回合递增 1/16，换下后重新计数。",
    ],
    ["睡眠", "通常持续 1～3 回合。睡觉、梦话等招式有各自的特殊规则。"],
    ["冰冻", "通常在行动前有 20% 的概率解冻，部分招式可主动解冻。"],
    ["混乱（易变状态）", "通常有 1/3 的概率攻击自己，换下可解除。"],
  ],
  weather: [
    ["晴天", "火属性招式威力 ×1.5，水属性招式通常 ×0.5。日光束可直接发动。"],
    ["下雨", "水属性招式威力 ×1.5，火属性招式 ×0.5。打雷与暴风通常必中。"],
    [
      "沙暴",
      "岩石属性的特防 ×1.5。每回合结束，通常对岩石、地面、钢属性以外的宝可梦造成最大 HP 的 1/16 伤害。",
    ],
    ["下雪", "冰属性宝可梦的防御 ×1.5。暴风雪通常必中。"],
    [
      "大晴天／大雨",
      "强烈日照使水属性攻击招式失效，强降雨使火属性攻击招式失效。",
    ],
    ["乱流", "消除飞行属性自身带来的电、冰、岩石弱点。"],
  ],
  terrain: [
    [
      "电气场地",
      "接地宝可梦使用电属性招式时威力 ×1.3，接地宝可梦无法陷入睡眠。",
    ],
    [
      "青草场地",
      "接地宝可梦使用草属性招式时威力 ×1.3，每回合结束回复最大 HP 的 1/16。地震等招式对接地目标威力减半。",
    ],
    [
      "精神场地",
      "接地宝可梦使用超能力属性招式时威力 ×1.3，接地目标受到保护，通常免受对手先制招式影响。",
    ],
    [
      "薄雾场地",
      "接地目标受到的龙属性招式伤害减半，并免受新施加的主要异常状态及混乱影响。",
    ],
  ],
};
const cats = { Physical: "物理", Special: "特殊", Status: "变化" };
function table(headers, rows) {
  return (
    '<div class="tablewrap"><table><thead><tr>' +
    headers.map((x) => "<th>" + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function lookPage(k, p, f) {
  const heading = p ? p.name + "的招式" : libraryNames[k];
  app.innerHTML =
    (p
      ? back("pokemon/" + p.id + "/" + f.key, "返回" + p.name)
      : back("library", "资料检索")) +
    title(heading) +
    (p
      ? '<p class="hint lookup">历代可学招式合并展示。冠军赛事的可用招式另受当期规则限制。</p>'
      : "");
  if (k === "chart") {
    const ts = Object.keys(palette);
    app.insertAdjacentHTML(
      "beforeend",
      '<p class="hint">行是攻击属性，列是防守属性。双属性目标将两列倍率相乘。</p><div class="tablewrap"><table class="chart"><tr><th>攻 ↓ / 守 →</th>' +
        ts.map((t) => "<th>" + DEX.types[t] + "</th>").join("") +
        "</tr>" +
        ts
          .map(
            (t) =>
              "<tr><th>" +
              DEX.types[t] +
              "</th>" +
              ts
                .map((d) => {
                  let v = DEX.chart[t][d];
                  return (
                    '<td class="' +
                    ({ 2: "x2", 0: "zero", 0.5: "half" }[v] || "") +
                    '">' +
                    v +
                    "</td>"
                  );
                })
                .join("") +
              "</tr>",
          )
          .join("") +
        "</table></div>",
    );
    return;
  }
  app.insertAdjacentHTML(
    "beforeend",
    search("find", "输入名称或关键词") + '<div id="found"></div>',
  );
  const draw = () => {
    let q = $("find").value.toLowerCase().trim(),
      html = "";
    if (notes[k]) {
      let arr = notes[k].filter((a) => a.join(" ").includes(q));
      html = arr.length
        ? '<section class="panel">' +
          arr
            .map(
              ([n, d]) =>
                '<div class="refcard"><b>' + n + "</b>" + d + "</div>",
            )
            .join("") +
          "</section>"
        : "";
    } else {
      let arr = (
        p
          ? f.moves.map((key) => DEX.moves[key]).filter(Boolean)
          : Object.values(DEX[k])
      ).filter((x) =>
        [x.name, x.en, x.desc, DEX.types[x.type], x.id]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
      if (arr.length) {
        if (k === "moves")
          html = table(
            ["招式", "属性", "分类", "威力", "命中", "PP", "效果"],
            arr.map((x) => [
              esc(x.name),
              chip(x.type),
              cats[x.category] || "—",
              x.power || "—",
              x.accuracy == null ? "—" : x.accuracy,
              x.pp ?? "—",
              esc(x.desc),
            ]),
          );
        else if (k === "natures") {
          let label = (k) => statNames[statKeys.indexOf(k)] || "—";
          html = table(
            ["性格", "提升 ×1.1", "降低 ×0.9"],
            arr.map((x) => [esc(x.name), label(x.plus), label(x.minus)]),
          );
        } else
          html = table(
            ["名称", "效果"],
            arr.map((x) => [esc(x.name), esc(x.desc)]),
          );
      }
    }
    $("found").innerHTML = html || empty();
  };
  $("find").oninput = draw;
  draw();
}
function route() {
  const [path = "dex", id, key] = location.hash.slice(1).split("/");
  if (previous === "dex") homeState.scroll = window.scrollY;
  previous = path || "dex";
  cleanPage();
  cleanPage = () => {};
  window.scrollTo(0, 0);
  let tab =
    path === "teams" || path === "team"
      ? "teams"
      : path === "calc"
        ? "calc"
        : path === "library" || path === "ref"
          ? "library"
          : "dex";
  document.querySelectorAll("nav a").forEach((a) => {
    a.classList.toggle("active", a.hash === "#" + tab);
    if (a.hash === "#" + tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const p = speciesById.get(Number(id));
  if (path === "calc") calculatorPage();
  else if (path === "teams" || path === "team") teamPage(path, id, key);
  else if (path === "library") library();
  else if (path === "ref" && libraryNames[id]) lookPage(id);
  else if (path === "pokemon" && p) detailPage(p, key);
  else if (path === "learn" && p) {
    let f = DEX.forms[key];
    lookPage("moves", p, f?.id === p.id ? f : p);
  } else dexPage();
  document.title =
    (app.querySelector("h1")?.textContent || "全国图鉴") + " · 宝可梦百科";
}
window.addEventListener("hashchange", route);
