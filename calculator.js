"use strict";
let calcDraft = null;
function calculatorPage() {
  const engine = window.DamageEngine;
  if (!engine) {
    app.innerHTML =
      title("伤害计算器") +
      '<p class="panel">伤害引擎未载入，请重新打开完整的离线文件夹。</p>';
    return;
  }
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  const catalogs = {
    species: [...DEX.species, ...Object.values(DEX.forms)],
    moves: Object.values(DEX.moves),
    abilities: Object.values(DEX.abilities),
    items: Object.values(DEX.items),
    natures: Object.values(DEX.natures),
  };
  const options = {},
    reverse = {};
  for (const group of Object.keys(catalogs)) {
    const byEn = new Map(catalogs[group].map((x) => [norm(x.en), x]));
    const labels = new Set();
    options[group] = [];
    reverse[group] = new Map();
    for (const en of engine.list[group]) {
      if (
        !en ||
        en === "(No Move)" ||
        en === "(No Ability)" ||
        en === "(No Item)"
      )
        continue;
      const x = byEn.get(norm(en));
      let label = x?.name || en;
      if (labels.has(label)) label += " · " + en;
      labels.add(label);
      options[group].push([en, label]);
      reverse[group].set(label.toLowerCase(), en);
      reverse[group].set(en.toLowerCase(), en);
    }
  }
  const local = (group, en) =>
    options[group].find((v) => v[0] === en)?.[1] || en;
  const lookup = (group, v) =>
    reverse[group].get(String(v).trim().toLowerCase());
  const dl = (group) =>
    '<datalist id="choices-' +
    group +
    '">' +
    options[group]
      .map(([, label]) => '<option value="' + esc(label) + '"></option>')
      .join("") +
    "</datalist>";
  const textField = (id, label, group, value = "", placeholder = "") =>
    "<label>" +
    label +
    '<input id="' +
    id +
    '" list="choices-' +
    group +
    '" value="' +
    esc(value) +
    '" placeholder="' +
    esc(placeholder) +
    '" autocomplete="off"></label>';
  const selectField = (id, label, opts, selected = "") =>
    "<label>" +
    label +
    '<select id="' +
    id +
    '">' +
    opts
      .map(
        ([value, name]) =>
          '<option value="' +
          value +
          '" ' +
          (value === selected ? "selected" : "") +
          ">" +
          name +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const toggle = (id, label) =>
    '<label class="check"><input type="checkbox" id="' +
    id +
    '">' +
    label +
    "</label>";
  const statInputs = (side, kind) =>
    '<div class="effort">' +
    statKeys
      .filter((k) => kind === "sp" || k !== "hp")
      .map(
        (k) =>
          "<label>" +
          statNames[statKeys.indexOf(k)] +
          '<input type="number" id="' +
          side +
          "-" +
          kind +
          "-" +
          k +
          '" min="' +
          (kind === "sp" ? 0 : -6) +
          '" max="' +
          (kind === "sp" ? 32 : 6) +
          '" step="1" value="0"></label>',
      )
      .join("") +
    "</div>";
  const side = (id, name, pkm) =>
    '<section class="panel"><h2>' +
    name +
    '</h2><div class="inputs">' +
    textField(id + "name", "宝可梦", "species", local("species", pkm)) +
    selectField(id + "nature", "性格", options.natures, "Hardy") +
    textField(id + "ability", "特性", "abilities", "", "自动使用第一特性") +
    textField(id + "item", "道具", "items", "", "无道具") +
    selectField(id + "gender", "性别", [
      ["", "默认"],
      ["M", "雄性"],
      ["F", "雌性"],
      ["N", "无性别"],
    ]) +
    selectField(id + "status", "异常状态", [
      ["", "正常"],
      ["brn", "灼伤"],
      ["par", "麻痹"],
      ["psn", "中毒"],
      ["tox", "剧毒"],
      ["slp", "睡眠"],
      ["frz", "冰冻"],
    ]) +
    '<label>当前 HP（%）<input type="number" min="1" max="100" id="' +
    id +
    'hp" value="100"></label></div>' +
    toggle(id + "on", "特性已触发") +
    '<div class="sectionhead gap"><b>能力点</b><small id="' +
    id +
    'spent"></small></div>' +
    statInputs(id, "sp") +
    '<div class="gap"><b>能力等级</b></div>' +
    statInputs(id, "stage") +
    '<div class="hint gap" id="' +
    id +
    'stats"></div></section>';
  app.innerHTML =
    title("伤害计算器", "DAMAGE CALCULATOR") +
    '<p class="hint">《宝可梦 冠军》Lv.50 · 每项最多 32 点，每只合计最多 66 点。候选列表采用冠军计算引擎收录的数据。</p><form id="calcform"><div class="calcgrid">' +
    side("a", "攻击方", "Pikachu") +
    side("d", "防守方", "Gyarados") +
    '</div><section class="panel"><h2>招式与场地</h2><div class="inputs">' +
    textField(
      "attackmove",
      "使用招式",
      "moves",
      local("moves", "Thunderbolt"),
    ) +
    selectField("mode", "对战形式", [
      ["Doubles", "双打"],
      ["Singles", "单打"],
    ]) +
    selectField("weather", "天气", [
      ["", "无天气"],
      ["Sun", "晴天"],
      ["Rain", "下雨"],
      ["Sand", "沙暴"],
      ["Snow", "下雪"],
    ]) +
    selectField("terrain", "场地", [
      ["", "无场地"],
      ["Electric", "电气场地"],
      ["Grassy", "青草场地"],
      ["Psychic", "精神场地"],
      ["Misty", "薄雾场地"],
    ]) +
    '<label>连续攻击次数<select id="hits"><option value="">招式默认</option>' +
    [2, 3, 4, 5, 6, 7, 8, 9, 10]
      .map((v) => "<option>" + v + "</option>")
      .join("") +
    '</select></label></div><div class="gap">' +
    [
      ["crit", "击中要害"],
      ["help", "攻击方受帮助"],
      ["atail", "攻击方顺风"],
      ["dtail", "防守方顺风"],
      ["reflect", "防守方反射壁"],
      ["screen", "防守方光墙"],
      ["veil", "防守方极光幕"],
      ["guard", "防守方友情防守"],
      ["gravity", "重力"],
      ["magic", "魔法空间"],
      ["wonder", "奇妙空间"],
      ["charge", "攻击方充电"],
      ["protected", "防守方守住"],
      ["power", "攻击方能量点"],
      ["battery", "攻击方蓄电池"],
      ["sword", "灾祸之剑"],
      ["beads", "灾祸之玉"],
      ["tablets", "灾祸之简"],
      ["vessel", "灾祸之鼎"],
    ]
      .map((a) => toggle(...a))
      .join("") +
    '</div></section><section id="damage" class="panel result" aria-live="polite"></section></form>' +
    Object.keys(options).map(dl).join("");
  const form = $("calcform"),
    msg = $("damage");
  if (calcDraft)
    for (const [id, v] of Object.entries(calcDraft)) {
      if ($(id)) {
        if ($(id).type === "checkbox") $(id).checked = v;
        else $(id).value = v;
      }
    }
  const value = (id) => $(id).value,
    yes = (id) => $(id).checked;
  function number(id, min, max, label) {
    let v = value(id),
      n = Number(v);
    if (v === "" || !Number.isInteger(n) || n < min || n > max)
      throw Error(label + "须为 " + min + " 至 " + max + " 的整数。");
    return n;
  }
  function chosen(id, group, label, optional = false) {
    let raw = value(id);
    if (!raw.trim() && optional) return undefined;
    const val = lookup(group, raw);
    if (!val) throw Error("请从候选列表选择" + label + "。");
    return val;
  }
  function readSide(id) {
    let points = {},
      boosts = {};
    for (const k of statKeys) {
      points[k] = number(id + "-sp-" + k, 0, 32, "单项能力点");
      if (k !== "hp") boosts[k] = number(id + "-stage-" + k, -6, 6, "能力等级");
    }
    if (Object.values(points).reduce((a, b) => a + b, 0) > 66)
      throw Error((id === "a" ? "攻击方" : "防守方") + "能力点总数超过 66。");
    return {
      abilityOn: yes(id + "on"),
      gender: value(id + "gender") || undefined,
      name: chosen(id + "name", "species", "宝可梦"),
      nature: value(id + "nature"),
      ability: chosen(id + "ability", "abilities", "特性", true),
      item: chosen(id + "item", "items", "道具", true),
      status: value(id + "status"),
      hpPercent: number(id + "hp", 1, 100, "当前 HP 百分比"),
      points,
      boosts,
    };
  }
  function compute() {
    for (const id of ["a", "d"]) {
      $(id + "spent").textContent =
        statKeys.reduce((n, k) => n + Number(value(id + "-sp-" + k)), 0) +
        " / 66";
      $(id + "stats").textContent = "";
    }
    calcDraft = Object.fromEntries(
      [...form.querySelectorAll("input,select")].map((el) => [
        el.id,
        el.type === "checkbox" ? el.checked : el.value,
      ]),
    );
    try {
      let result = engine.calculate({
        attacker: readSide("a"),
        defender: readSide("d"),
        move: chosen("attackmove", "moves", "招式"),
        critical: yes("crit"),
        hits: value("hits") ? Number(value("hits")) : undefined,
        field: {
          gameType: value("mode"),
          weather: value("weather") || undefined,
          terrain: value("terrain") || undefined,
          isGravity: yes("gravity"),
          isMagicRoom: yes("magic"),
          isWonderRoom: yes("wonder"),
          isSwordOfRuin: yes("sword"),
          isBeadsOfRuin: yes("beads"),
          isTabletsOfRuin: yes("tablets"),
          isVesselOfRuin: yes("vessel"),
          attackerSide: {
            isCharge: yes("charge"),
            isPowerSpot: yes("power"),
            isBattery: yes("battery"),
            isHelpingHand: yes("help"),
            isTailwind: yes("atail"),
          },
          defenderSide: {
            isProtected: yes("protected"),
            isTailwind: yes("dtail"),
            isReflect: yes("reflect"),
            isLightScreen: yes("screen"),
            isAuroraVeil: yes("veil"),
            isFriendGuard: yes("guard"),
          },
        },
      });
      msg.className = "panel result";
      msg.innerHTML =
        "<b>预计伤害 · 占防守方最大 HP</b><strong>" +
        Number(result.minPercent).toFixed(1) +
        "% – " +
        Number(result.maxPercent).toFixed(1) +
        "%</strong><p>" +
        result.min +
        " – " +
        result.max +
        " HP ／ 防守方最大 HP " +
        result.maxHP +
        "</p>";
      for (const [id, stats] of [
        ["a", result.attackerStats],
        ["d", result.defenderStats],
      ])
        if (stats)
          $(id + "stats").textContent =
            "实数值　" +
            statKeys.map((k, i) => statNames[i] + " " + stats[k]).join(" · ");
    } catch (e) {
      msg.className = "panel result error";
      msg.textContent = e.message || "请检查输入";
    }
  }
  form.oninput = compute;
  form.onsubmit = (e) => {
    e.preventDefault();
    compute();
  };
  compute();
}
