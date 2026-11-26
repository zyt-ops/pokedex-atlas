"use strict";
const teamArchive = window.TEAM_ARCHIVE;
const sortedRules = [...new Set(teamArchive.map((t) => t.rule))]
  .sort()
  .reverse();
function archivedName(group, key) {
  if (!key) return "未公开";
  return DEX[group][key]?.name || key;
}
const teamFormArt = {
  floetteeternal: "永恒",
  rotomwash: "清洗",
  arcaninehisui: "洗翠的样子",
  lycanrocdusk: "黄昏的样子",
  meowsticf: "雌性",
  basculegionf: "雌性",
  indeedeef: "雌性",
};
function teamMemberIcon(m) {
  const label = archivedName("forms", m.species);
  const item = archivedName("items", m.item);
  const forms = ART[DEX.forms[m.species].id];
  const art = forms.find(f => f.name === teamFormArt[m.species]) || forms[0];
  return `<span class="team-mon" title="${esc(label)} · ${esc(item)}"><img class="mon-icon" loading="lazy" src="${esc(art.normal)}" alt="${esc(label)}">${m.item ? `<img class="item-icon" loading="lazy" src="team-items/${esc(m.item)}.png" alt="${esc(item)}">` : ""}</span>`;
}
function teamDetail(team) {
  const link =
    "#teams/" +
    encodeURIComponent(team.rule) +
    "/" +
    encodeURIComponent(team.kind);
  const sources = team.sources
    .map(
      (s) =>
        `<a class="link" target="_blank" rel="noopener noreferrer" href="${esc(s.url)}">${esc(s.label)}</a>`,
    )
    .join("　");
  const members = team.members
    .map((m) => {
      const mon = DEX.forms[m.species];
      const heading = mon
        ? `<a href="#pokemon/${mon.id}/${mon.key}">${esc(mon.name)}</a>`
        : esc(m.species);
      const points = m.points
        ? `<dl class="spreads">${statKeys.map((k, i) => `<div><dt>${statNames[i]}</dt><dd>${m.points[k] ?? "—"}</dd></div>`).join("")}</dl>`
        : '<p class="hint">该成员的能力点尚未查到公开记录。</p>';
      return `<article class="panel setcard"><div class="sethead">${teamMemberIcon(m)}<h2>${heading}</h2></div><dl class="setdata"><dt>道具</dt><dd>${esc(archivedName("items", m.item))}</dd><dt>特性</dt><dd>${esc(archivedName("abilities", m.ability))}</dd><dt>性格</dt><dd>${esc(archivedName("natures", m.nature))}</dd></dl><h3>招式</h3><div class="setmoves">${m.moves.map((k) => `<span>${esc(archivedName("moves", k))}</span>`).join("")}</div><h3>冠军能力点</h3>${points}</article>`;
    })
    .join("");
  app.innerHTML =
    `<a class="back" href="${link}">返回${esc(team.rule)}队伍</a>` +
    title(team.player + "的队伍") +
    `<p>${esc(team.event)} · ${esc(team.rule)} · ${team.place ? "第 " + team.place + " 名" : "特色队伍"} · ${esc(team.date)}</p><section class="panel team-meta"><div><small>公开队伍码</small><strong>${team.code ? esc(team.code) : "尚未查到"}</strong></div>${team.code ? '<button id="copy-team">复制队伍码</button>' : ""}<div class="source-links">${sources}</div></section>${team.note ? `<p class="hint">${esc(team.note)}</p>` : ""}<div class="setgrid">${members}</div>`;
  const copy = $("copy-team");
  if (copy)
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(team.code);
        copy.textContent = "已复制";
      } catch {
        const r = document.createRange();
        r.selectNodeContents(document.querySelector(".team-meta strong"));
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(r);
        copy.textContent = "已选中，可手动复制";
      }
    };
}
function teamPage(path, rawRule, rawKind) {
  if (path === "team") {
    const team = teamArchive.find((t) => t.id === rawRule);
    if (team) {
      teamDetail(team);
      return;
    }
  }
  const rule = sortedRules.includes(rawRule) ? rawRule : sortedRules[0];
  const teams = teamArchive.filter((t) => t.rule === rule);
  const kinds = [...new Set(teams.map((t) => t.kind))];
  let selected;
  try {
    selected = decodeURIComponent(rawKind || "");
  } catch {
    selected = "";
  }
  const kind = kinds.includes(selected) ? selected : "";
  const filter = (text, hash, on) =>
    `<a class="filter-choice ${on ? "chosen" : ""}" ${on ? 'aria-current="true"' : ""} href="${hash}">${esc(text)}</a>`;
  app.innerHTML =
    title("双打队伍库", "", teamArchive.length + " 支队伍") +
    `<div class="panel team-filters"><div><b>对战规则</b>${sortedRules.map((r) => filter(r, "#teams/" + encodeURIComponent(r), r === rule)).join("")}</div><div><b>赛事类型</b>${["", ...kinds].map((k) => filter(k || "全部", "#teams/" + encodeURIComponent(rule) + "/" + encodeURIComponent(k), k === kind)).join("")}</div></div><label class="check"><input id="hascode" type="checkbox">只看有队伍码的队伍</label><label class="check"><input id="themefilter" type="checkbox">只看特色队伍</label><div id="event-list"></div>`;
  function draw() {
    const list = teams
      .filter(
        (t) =>
          (!kind || t.kind === kind) &&
          (!$("hascode").checked || t.code) &&
          (!$("themefilter").checked || t.theme),
      )
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || (a.place ?? 99) - (b.place ?? 99),
      );
    const events = new Map();
    for (const t of list) {
      const k = t.date + " · " + t.event;
      if (!events.has(k)) events.set(k, []);
      events.get(k).push(t);
    }
    $("event-list").innerHTML =
      [...events.values()]
        .map(
          (group) =>
            `<section class="team-event"><div class="sectionhead"><h2>${esc(group[0].event)}</h2><small>${esc(group[0].date)}</small></div><div class="teamgrid">${group.map((t) => `<a class="team-card" href="#team/${esc(t.id)}"><div class="sectionhead"><strong>${esc(t.player)}</strong><small>${t.place ? "第 " + t.place + " 名" : "特色队伍"}</small></div>${t.theme ? `<small>${esc(t.theme)}</small>` : ""}<div class="rental"><span>队伍码</span> ${esc(t.code || "尚未查到")}</div><div class="team-six">${t.members.map(teamMemberIcon).join("")}</div></a>`).join("")}</div></section>`,
        )
        .join("") || '<p class="empty">当前筛选下没有收录的队伍。</p>';
  }
  $("hascode").onchange = draw;
  $("themefilter").onchange = draw;
  draw();
}
