(function () {
  const mplusDb = window.WOW_PORTAL_DB;
  const raidDb = window.WOW_RAID_DB;
  if (!mplusDb || !mplusDb.runs || !mplusDb.runs.length) return;

  let activeMode = "mplus"; // mplus | raid
  function getDb() {
    return activeMode === "raid" && raidDb && raidDb.runs && raidDb.runs.length ? raidDb : mplusDb;
  }

  let activeRunId = mplusDb.runs[0].id;
  let activeHubFilter = "16+"; // M+: 16+ | 13-15 | 12- | ALL ; Raid: ALL | <bossName>
  let activeRoleTab = "dps"; // dps | tank | heal
  let activeDpsKey = "dps0";
  let activeTankKey = "tank0";
  let activeHealKey = "heal0";
  let activeDmgMode = "total"; // total | boss | trash
  let activeBreakdownKind = "dmg"; // dmg | heal (for tank/heal view)
  let activeBurstIdx = null; // index into d.burstWindows
  let activeBossIdx = 0;
  let hofRoleTab = "dps"; // dps | tank | heal
  let showAllMode = true;
  let currentTimeSec = 0;
  let playTimer = null;
  let visibleEnts = { boss: true, tank: true, heal: true, dps0: true, dps1: true, dps2: true };

  // Support deep link hash like #mode=raid&run=raid-h-kexis&dps=dps0
  function readHash() {
    const h = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(h);
    const md = params.get("mode");
    if (md === "raid" && raidDb && raidDb.runs && raidDb.runs.length) {
      activeMode = "raid";
    }
    const dbCur = getDb();
    const rid = params.get("run");
    const dk = params.get("dps");
    if (rid && dbCur.runs.some((r) => r.id === rid)) {
      activeRunId = rid;
      if (dk && dk.startsWith("tank")) {
        activeRoleTab = "tank";
        activeTankKey = dk;
        activeBreakdownKind = "dmg";
      } else if (dk && dk.startsWith("heal")) {
        activeRoleTab = "heal";
        activeHealKey = dk;
        activeBreakdownKind = "heal";
      } else if (dk) {
        activeRoleTab = "dps";
        activeDpsKey = dk;
      }
    } else {
      activeRunId = dbCur.runs[0].id;
    }
  }
  readHash();

  const fmtM = (n) => (n / 1e6).toFixed(1) + "M";
  const fmtK = (n) => (n / 1e3).toFixed(1) + "k";

  function getRun() {
    const dbCur = getDb();
    return dbCur.runs.find((r) => r.id === activeRunId) || dbCur.runs[0];
  }

  function getRunTanks(run) {
    if (run.tanks && run.tanks.length) return run.tanks;
    return run.tank ? [run.tank] : [];
  }

  function getRunHeals(run) {
    if (run.heals && run.heals.length) return run.heals;
    return run.heal ? [run.heal] : [];
  }

  function stopPlay() {
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
      const btn = document.getElementById("pos-play-btn");
      if (btn) btn.textContent = "▶ 播放走位";
    }
  }

  function selectRun(runId, dpsKey = "dps0", scrollTargetId = null) {
    stopPlay();
    activeRunId = runId;
    const run = getRun();
    const tanks = getRunTanks(run);
    const heals = getRunHeals(run);
    if (dpsKey && dpsKey.startsWith("tank") && tanks.length) {
      activeRoleTab = "tank";
      activeTankKey = tanks.some((t) => t.key === dpsKey) ? dpsKey : tanks[0].key;
      activeBreakdownKind = "dmg";
    } else if (dpsKey && dpsKey.startsWith("heal") && heals.length) {
      activeRoleTab = "heal";
      activeHealKey = heals.some((h) => h.key === dpsKey) ? dpsKey : heals[0].key;
      activeBreakdownKind = "heal";
    } else {
      activeRoleTab = "dps";
      activeBreakdownKind = "dmg";
      activeDpsKey = run.dps.some((d) => d.key === dpsKey) ? dpsKey : (run.dps[0] ? run.dps[0].key : "dps0");
    }
    activeBurstIdx = null;
    activeBossIdx = 0;
    showAllMode = true;
    currentTimeSec = 0;
    visibleEnts = { boss: true, tank: true, heal: true, dps0: true, dps1: true, dps2: true };

    renderDungeonHub();
    renderActiveRun();
    renderHallOfFame();

    if (scrollTargetId) {
      const el = document.getElementById(scrollTargetId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ===== 1. Dungeon / Raid Hub Selector (with Tier / Boss Filter) =====
  function isOvertime(r) {
    return !r.isRaid && !r.uncompleted && (Number(r.score) || 0) <= 320;
  }

  function matchHubFilter(r) {
    if (activeHubFilter === "ALL") return true;
    if (r.isRaid) return r.dungeon === activeHubFilter;
    const lv = Number(r.level) || 0;
    if (activeHubFilter === "16+") return lv >= 16;
    if (activeHubFilter === "13-15") return lv >= 13 && lv <= 15;
    if (activeHubFilter === "12-") return lv <= 12;
    return true;
  }

  function renderHubFilters() {
    const wrap = document.getElementById("hub-filter-tabs");
    if (!wrap) return;
    const dbCur = getDb();
    let pills = [];
    if (activeMode === "raid") {
      const bossCounts = new Map();
      dbCur.runs.forEach((r) => bossCounts.set(r.dungeon, (bossCounts.get(r.dungeon) || 0) + 1));
      pills = [
        { k: "ALL", label: `全部王戰 (${dbCur.runs.length})` },
        ...Array.from(bossCounts.entries()).map(([b, c]) => ({ k: b, label: `${b} (${c})` })),
      ];
      if (!pills.some((p) => p.k === activeHubFilter)) activeHubFilter = "ALL";
    } else {
      const c16 = dbCur.runs.filter((r) => Number(r.level) >= 16).length;
      const c13 = dbCur.runs.filter((r) => Number(r.level) >= 13 && Number(r.level) <= 15).length;
      const c12 = dbCur.runs.filter((r) => Number(r.level) <= 12).length;
      pills = [
        { k: "16+", label: `🔥 16 以上 (${c16})` },
        { k: "13-15", label: `⚔️ 13–15 (${c13})` },
        { k: "12-", label: `🌱 12 以下 (${c12})` },
        { k: "ALL", label: `全部 (${dbCur.runs.length})` },
      ];
      if (!pills.some((p) => p.k === activeHubFilter)) activeHubFilter = "16+";
    }

    wrap.innerHTML = pills
      .map((p) => `<button type="button" class="role-cat-btn ${activeHubFilter === p.k ? "active" : ""}" data-hf="${p.k}">${p.label}</button>`)
      .join("");
    wrap.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeHubFilter = btn.dataset.hf;
        renderHubFilters();
        renderDungeonHub();
      });
    });
  }

  function renderDungeonHub() {
    renderHubFilters();
    const dbCur = getDb();
    const filtered = dbCur.runs.filter(matchHubFilter).sort((a, b) => {
      if (a.isRaid || b.isRaid) return 0;
      if (b.level !== a.level) return b.level - a.level;
      const rank = (x) => (x.uncompleted ? 0 : isOvertime(x) ? 1 : 2);
      if (rank(b) !== rank(a)) return rank(b) - rank(a);
      return b.score - a.score;
    });
    const grid = document.getElementById("dungeon-hub-grid");
    if (!filtered.length) {
      grid.innerHTML = `<div class="panel" style="grid-column:1/-1;text-align:center;color:var(--text-muted)">此分類目前無紀錄</div>`;
      return;
    }
    grid.innerHTML = filtered
      .map((r) => {
        const isActive = r.id === activeRunId;
        const dots = r.dps
          .slice(0, 6)
          .map(
            (d) =>
              `<span class="hub-dot" title="${d.player} (${d.classZh} ${fmtK(d.overallDps)})" style="background:${d.color}"></span>`
          )
          .join("");
        const top = r.dps[0];
        const ot = isOvertime(r);
        const keyPill = r.isRaid ? `${r.level}` : `+${r.level}`;
        const scoreTag = r.isRaid
          ? `${r.size} 人團`
          : r.uncompleted
          ? `<span class="tag-uncompleted">未通關</span>`
          : ot
          ? `<span class="tag-overtime">超時 · ${r.score.toFixed(1)} 分</span>`
          : `${r.score.toFixed(1)} 分`;
        const subLine = r.isRaid
          ? `擊殺 ${r.clearTime} · ${r.dps.length} DPS · ${r.date.slice(5, 16)}`
          : `${r.uncompleted ? "實戰 " + r.clearTime : ot ? "超時 " + r.clearTime : r.clearTime} · ${r.bosses.length} 王 · ${r.date.slice(5, 16)}`;
        return `
        <button type="button" class="dungeon-card ${isActive ? "active" : ""}" data-run="${r.id}">
          <div class="dungeon-card-top">
            <span class="key-pill">${keyPill}</span>
            <span class="dungeon-score">${scoreTag}</span>
          </div>
          <div class="dungeon-name">${r.dungeon}</div>
          <div class="dungeon-sub">${subLine}</div>
          <div class="dungeon-card-foot">
            <div class="hub-dots">${dots}</div>
            <span class="hub-top-dps" style="color:${top.color}">${top.player} ${fmtK(top.overallDps)}</span>
          </div>
        </button>`;
      })
      .join("");

    grid.querySelectorAll(".dungeon-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectRun(btn.dataset.run, "dps0", "run-overview");
      });
    });
  }

  // ===== 2. Active Run Overview =====
  function renderActiveRun() {
    const run = getRun();

    // Banner
    document.getElementById("active-run-banner").innerHTML = run.isRaid
      ? `
      <div class="banner-left">
        <span class="key-pill key-pill-lg">${run.level}</span>
        <div>
          <div class="banner-title">${run.dungeon} <span class="banner-en">${run.dungeonEn}</span></div>
          <div class="banner-sub">記錄時間：${run.date} · 擊殺耗時 ${run.clearTime} · 陣容 ${run.dps.length} DPS / ${getRunTanks(run).length} 坦 / ${getRunHeals(run).length} 補</div>
        </div>
      </div>
      <div class="banner-score">
        <div class="banner-score-num">${run.size}人</div>
        <div class="banner-score-lbl">英雄團本通關</div>
      </div>`
      : `
      <div class="banner-left">
        <span class="key-pill key-pill-lg">+${run.level}</span>
        <div>
          <div class="banner-title">${run.dungeon} <span class="banner-en">${run.dungeonEn}</span></div>
          <div class="banner-sub">記錄時間：${run.date} · ${run.uncompleted ? "未通關（實戰截取 " + run.clearTime + "）" : isOvertime(run) ? "超時完賽 " + run.clearTime : "限時通關 " + run.clearTime} · 王戰總計 ${Math.floor(run.bossDurSec / 60)}m ${Math.round(run.bossDurSec % 60)}s</div>
        </div>
      </div>
      <div class="banner-score">
        <div class="banner-score-num" ${isOvertime(run) ? 'style="color:#f59e0b"' : ""}>${run.uncompleted ? "未通關" : run.score.toFixed(1)}</div>
        <div class="banner-score-lbl">${run.uncompleted ? "實戰樣本" : isOvertime(run) ? "超時完賽分數" : "限時分數"}</div>
      </div>`;

    // DPS Overview Cards (top 6 for Raid, all 3 for M+)
    const cardsEl = document.getElementById("overview-dps-cards");
    const displayDps = run.isRaid ? run.dps.slice(0, 6) : run.dps;
    cardsEl.innerHTML = displayDps
      .map(
        (d) => `
      <article class="dps-card ${d.key === activeDpsKey ? "selected" : ""}" style="--spec-color:${d.color}" data-dkey="${d.key}">
        <div class="dps-card-top">
          <div>
            <div class="dps-player">${d.player}</div>
            <div class="dps-spec-label">${d.classZh} · ${d.heroTalent}${d.ilvl ? ` · 裝等 ${d.ilvl}` : ""}</div>
          </div>
          <div class="dps-big">
            <div class="dps-big-num">${fmtK(d.overallDps)}</div>
            <div class="dps-big-sub">總傷 ${fmtM(d.totalDmg)}</div>
          </div>
        </div>
        <div class="dps-mini-stats">
          <div><span>Boss DPS</span><strong>${fmtK(d.bossDps)}</strong></div>
          <div><span>王 / 小怪</span><strong>${d.bossPct}% / ${d.trashPct}%</strong></div>
          <div><span>斷法 / 死亡</span><strong>${d.interrupts} / ${d.deaths}</strong></div>
        </div>
      </article>`
      )
      .join("");

    cardsEl.querySelectorAll(".dps-card").forEach((c) => {
      c.addEventListener("click", () => {
        activeRoleTab = "dps";
        activeBreakdownKind = "dmg";
        activeDpsKey = c.dataset.dkey;
        activeBurstIdx = null;
        renderRoleCategoryTabs();
        renderSpecTabs();
        renderSpecContent();
        document.getElementById("spec-deep-dive").scrollIntoView({ behavior: "smooth" });
      });
    });

    // Support (Tank & Healer) Overview Cards — separated from DPS!
    const supEl = document.getElementById("overview-support-cards");
    if (supEl) {
      const supCards = [];
      getRunTanks(run).forEach((t) => {
        supCards.push(`
          <article class="dps-card ${activeRoleTab === "tank" && activeTankKey === t.key ? "selected" : ""}" style="--spec-color:${t.color}" data-role="tank" data-rkey="${t.key}">
            <div class="dps-card-top">
              <div>
                <div class="dps-player"><span class="role-badge is-tank">🛡️ 坦克</span>${t.player}</div>
                <div class="dps-spec-label">${t.classZh} · ${t.heroTalent}${t.ilvl ? ` · 裝等 ${t.ilvl}` : ""}</div>
              </div>
              <div class="dps-big">
                <div class="dps-big-num">${fmtK(t.overallDps)}</div>
                <div class="dps-big-sub">DPS · 自療 ${fmtK(t.hps)}</div>
              </div>
            </div>
            <div class="dps-mini-stats">
              <div><span>承傷 DTPS</span><strong>${fmtK(t.dtps)}</strong></div>
              <div><span>自療總量</span><strong>${fmtM(t.totalHeal)}</strong></div>
              <div><span>斷法 / 死亡</span><strong>${t.interrupts} / ${t.deaths}</strong></div>
            </div>
          </article>`);
      });
      getRunHeals(run).forEach((hl) => {
        supCards.push(`
          <article class="dps-card ${activeRoleTab === "heal" && activeHealKey === hl.key ? "selected" : ""}" style="--spec-color:${hl.color}" data-role="heal" data-rkey="${hl.key}">
            <div class="dps-card-top">
              <div>
                <div class="dps-player"><span class="role-badge is-heal">💚 治療</span>${hl.player}</div>
                <div class="dps-spec-label">${hl.classZh} · ${hl.heroTalent}${hl.ilvl ? ` · 裝等 ${hl.ilvl}` : ""}</div>
              </div>
              <div class="dps-big">
                <div class="dps-big-num">${fmtK(hl.hps)}</div>
                <div class="dps-big-sub">有效 HPS · 過量 ${hl.overhealPct}%</div>
              </div>
            </div>
            <div class="dps-mini-stats">
              <div><span>Boss HPS</span><strong>${fmtK(hl.bossHps)}</strong></div>
              <div><span>補師 DPS</span><strong>${fmtK(hl.overallDps)}</strong></div>
              <div><span>斷法 / 死亡</span><strong>${hl.interrupts} / ${hl.deaths}</strong></div>
            </div>
          </article>`);
      });
      supEl.innerHTML = supCards.join("");
      supEl.querySelectorAll(".dps-card").forEach((c) => {
        c.addEventListener("click", () => {
          activeRoleTab = c.dataset.role;
          if (activeRoleTab === "tank") activeTankKey = c.dataset.rkey;
          if (activeRoleTab === "heal") activeHealKey = c.dataset.rkey;
          activeBreakdownKind = activeRoleTab === "heal" ? "heal" : "dmg";
          activeBurstIdx = null;
          renderRoleCategoryTabs();
          renderSpecTabs();
          renderSpecContent();
          document.getElementById("spec-deep-dive").scrollIntoView({ behavior: "smooth" });
        });
      });
    }

    // Boss Compare Chart (for Raid, show top 8 DPS for that boss)
    const chartDps = run.isRaid ? run.dps.slice(0, 8) : run.dps;
    const allBossDps = run.bosses.flatMap((b) => Object.values(b.dps));
    const maxDps = Math.max(...allBossDps, 1);
    const shortLabels = ["一王", "二王", "三王", "尾王"];
    document.getElementById("boss-compare-chart").innerHTML = run.bosses
      .map((b, i) => {
        const bars = chartDps
          .map((d) => {
            const val = b.dps[d.key] || 0;
            const pct = Math.max(5, (val / maxDps) * 100);
            return `
            <div class="boss-bar-line">
              <span style="color:${d.color};font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${d.player}</span>
              <div class="bar-track">
                <div class="bar-fill" style="width:${pct.toFixed(1)}%;background:${d.color}"></div>
              </div>
              <span class="mono-right">${fmtK(val)}</span>
            </div>`;
          })
          .join("");
        return `
        <div class="boss-row">
          <div class="boss-row-head">
            <div>${run.isRaid ? `英雄 · ${b.name}` : `${shortLabels[i] || `Boss ${i + 1}`} · ${b.name}`}</div>
            <span>${Math.round(b.dur)}s</span>
          </div>
          <div class="boss-bars">${bars}</div>
        </div>`;
      })
      .join("");

    // Bloodlust & Roster
    const lustHtml = run.lusts.length
      ? run.lusts
          .map(
            (l) => `
          <div class="timeline-item">
            <span class="time-pill">${l.time}</span>
            <div><strong>${l.spell}</strong> — ${l.label}</div>
          </div>`
          )
          .join("")
      : `<div class="timeline-item">本場未偵測到嗜血施放紀錄</div>`;

    const rosterOrder = ["tank", "heal", "dps0", "dps1", "dps2"];
    const rosterChips = rosterOrder
      .filter((k) => run.entities[k])
      .map((k) => {
        const e = run.entities[k];
        return `<span class="roster-chip"><span class="legend-swatch" style="background:${e.color}"></span><strong style="color:${e.color}">${e.name}</strong> <span style="color:#98a2b3">(${e.role}·${e.classZh})</span></span>`;
      })
      .join("");

    document.getElementById("lust-roster-panel").innerHTML = `
      <div class="timeline-list">${lustHtml}</div>
      <div class="pi-box">
        <strong>本場 5 人陣容（官方職業色）</strong>
        <div class="roster-chips-wrap">${rosterChips}</div>
      </div>`;

    const runLabel = run.isRaid ? `${run.level} ${run.dungeon}` : `+${run.level} ${run.dungeon}`;
    document.getElementById("spec-section-title").textContent = `二、${runLabel} — 角色深度拆解（輸出 / 坦克 / 治療分類）`;
    document.getElementById("pos-section-title").textContent = `三、${runLabel} — Boss 戰 2D 站位與距離分析`;

    renderRoleCategoryTabs();
    renderSpecTabs();
    renderSpecContent();
    renderBossTabs();
    renderPositioning();
  }

  // ===== 3. Spec Deep Dive (Role-Separated: DPS / Tank / Heal) =====
  function renderRoleCategoryTabs() {
    const run = getRun();
    const tanks = getRunTanks(run);
    const heals = getRunHeals(run);
    const wrap = document.getElementById("role-category-tabs");
    if (!wrap) return;
    const btns = [
      { k: "dps", label: `⚔️ 輸出 DPS (${run.dps.length})`, ok: run.dps.length > 0 },
      { k: "tank", label: tanks.length > 1 ? `🛡️ 坦克 (${tanks.length})` : (tanks[0] ? `🛡️ 坦克 · ${tanks[0].player}` : "🛡️ 坦克"), ok: tanks.length > 0 },
      { k: "heal", label: heals.length > 1 ? `💚 治療 (${heals.length})` : (heals[0] ? `💚 治療 · ${heals[0].player}` : "💚 治療"), ok: heals.length > 0 },
    ].filter((x) => x.ok);

    wrap.innerHTML = btns
      .map(
        (b) =>
          `<button type="button" class="role-cat-btn ${activeRoleTab === b.k ? "active" : ""}" data-rcat="${b.k}">${b.label}</button>`
      )
      .join("");
    wrap.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeRoleTab = btn.dataset.rcat;
        activeBreakdownKind = activeRoleTab === "heal" ? "heal" : "dmg";
        activeBurstIdx = null;
        renderRoleCategoryTabs();
        renderSpecTabs();
        renderSpecContent();
      });
    });
  }

  function renderSpecTabs() {
    const run = getRun();
    const tabsEl = document.getElementById("spec-tabs");
    const list =
      activeRoleTab === "tank"
        ? getRunTanks(run)
        : activeRoleTab === "heal"
        ? getRunHeals(run)
        : run.dps;
    if (activeRoleTab !== "dps" && list.length <= 1) {
      tabsEl.innerHTML = "";
      tabsEl.style.display = "none";
      return;
    }
    const curKey = activeRoleTab === "tank" ? activeTankKey : activeRoleTab === "heal" ? activeHealKey : activeDpsKey;
    tabsEl.style.display = "";
    tabsEl.innerHTML = list
      .map(
        (d) => `
      <button type="button" class="spec-tab-btn ${d.key === curKey ? "active" : ""}"
        style="--tab-color:${d.color};--tab-bg:${hexToRgba(d.color, 0.14)}" data-dkey="${d.key}" role="tab">
        <span class="tab-dot"></span>
        <span>${d.player} · ${d.classZh} (${activeRoleTab === "heal" ? fmtK(d.hps) + " HPS" : fmtK(d.overallDps)})</span>
      </button>`
      )
      .join("");

    tabsEl.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (activeRoleTab === "tank") activeTankKey = btn.dataset.dkey;
        else if (activeRoleTab === "heal") activeHealKey = btn.dataset.dkey;
        else activeDpsKey = btn.dataset.dkey;
        activeBurstIdx = null;
        renderSpecTabs();
        renderSpecContent();
      });
    });
  }

  function renderSpecContent() {
    const run = getRun();
    const tanks = getRunTanks(run);
    const heals = getRunHeals(run);
    const d =
      activeRoleTab === "tank"
        ? tanks.find((x) => x.key === activeTankKey) || tanks[0]
        : activeRoleTab === "heal"
        ? heals.find((x) => x.key === activeHealKey) || heals[0]
        : run.dps.find((x) => x.key === activeDpsKey) || run.dps[0];
    if (!d) return;
    const isTank = activeRoleTab === "tank";
    const isHeal = activeRoleTab === "heal";
    const useHealList = (isTank || isHeal) && activeBreakdownKind === "heal" && d.healBreakdown && d.healBreakdown.length > 0;
    const activeList = useHealList ? d.healBreakdown : d.breakdown;

    const st = d.stats || { crit: 0, haste: 0, mastery: 0, vers: 0 };
    const maxStat = Math.max(st.crit || 0, st.haste || 0, st.mastery || 0, st.vers || 0, 1);
    const statList = [
      { label: "致命一擊", val: st.crit || 0, col: "#fbbf24" },
      { label: "加速", val: st.haste || 0, col: "#3fc7eb" },
      { label: "精通", val: st.mastery || 0, col: "#a374ff" },
      { label: "臨機應變", val: st.vers || 0, col: "#4ade80" }
    ];

    const sortedDmg = [...(activeList || [])].sort((a, b) => b[activeDmgMode] - a[activeDmgMode]).slice(0, 12);
    const maxPct = Math.max(...sortedDmg.map((x) => x[activeDmgMode]), 1);

    // Auto-generated concise tactical takeaways from real numbers
    const top1 = (activeList || [])[0];
    const topBoss = [...(activeList || [])].sort((a, b) => b.boss - a.boss)[0];
    const topTrash = [...(activeList || [])].sort((a, b) => b.trash - a.trash)[0];
    const autoTips = isHeal
      ? [
          top1 ? `全程最大有效治療來源為「${top1.name}」（${top1.total}%），Boss 戰主力為「${topBoss.name}」（${topBoss.boss}%），小怪群抬主力為「${topTrash.name}」（${topTrash.trash}%）。` : "",
          `本場有效治療 ${fmtM(d.totalHeal)}（全程 ${fmtK(d.hps)} HPS，Boss 戰 ${fmtK(d.bossHps)} HPS，過量治療 ${d.overhealPct}%），同時貢獻 ${fmtK(d.overallDps)} DPS、${d.interrupts} 次斷法、陣亡 ${d.deaths} 次。`,
          `副屬性偏向：${[...statList].sort((a, b) => b.val - a.val).map((x) => `${x.label} ${x.val}`).join(" > ")}。`
        ].filter(Boolean)
      : isTank
      ? [
          top1 ? `全程最大${useHealList ? "自療" : "傷害"}來源為「${top1.name}」（${top1.total}%），Boss 戰核心為「${topBoss.name}」（${topBoss.boss}%），小怪波次為「${topTrash.name}」（${topTrash.trash}%）。` : "",
          `本場輸出 ${fmtK(d.overallDps)} DPS、自療 ${fmtK(d.hps)} HPS（過量 ${d.overhealPct}%）、承傷 ${fmtK(d.dtps)} DTPS，貢獻 ${d.interrupts} 次斷法、陣亡 ${d.deaths} 次。`,
          `副屬性偏向：${[...statList].sort((a, b) => b.val - a.val).map((x) => `${x.label} ${x.val}`).join(" > ")}。`
        ].filter(Boolean)
      : [
          top1 ? `全程最大傷來源為「${top1.name}」（${top1.total}%），單體 Boss 戰核心則為「${topBoss.name}」（${topBoss.boss}%），小怪 AoE 主力為「${topTrash.name}」（${topTrash.trash}%）。` : "",
          `本場總傷 ${fmtM(d.totalDmg)}（全程 ${fmtK(d.overallDps)} DPS，Boss 戰 ${fmtK(d.bossDps)} DPS），貢獻 ${d.interrupts} 次有效斷法、陣亡 ${d.deaths} 次。`,
          `副屬性偏向：${[...statList].sort((a, b) => b.val - a.val).map((x) => `${x.label} ${x.val}`).join(" > ")}。`
        ].filter(Boolean);

    const heroSub = isHeal
      ? `${d.heroTalent}${d.ilvl ? ` · 裝等 ${d.ilvl}` : ""} · +${run.level} ${run.dungeon}（${run.date}）· 有效 ${fmtK(d.hps)} HPS · 過量 ${d.overhealPct}% · 補師 ${fmtK(d.overallDps)} DPS`
      : isTank
      ? `${d.heroTalent}${d.ilvl ? ` · 裝等 ${d.ilvl}` : ""} · +${run.level} ${run.dungeon}（${run.date}）· ${fmtK(d.overallDps)} DPS · 自療 ${fmtK(d.hps)} HPS · 承傷 ${fmtK(d.dtps)} DTPS`
      : `${d.heroTalent}${d.ilvl ? ` · 裝等 ${d.ilvl}` : ""} · +${run.level} ${run.dungeon}（${run.date}）· 全程 ${fmtK(d.overallDps)} DPS · Boss ${d.bossPct}% / 小怪 ${d.trashPct}%`;

    const kindToggleHtml =
      (isTank || isHeal) && d.healBreakdown && d.healBreakdown.length
        ? `<div class="pill-toggle" id="breakdown-kind-toggle" style="margin-right:6px">
             <button type="button" data-kind="heal" class="${useHealList ? "active" : ""}">${isTank ? "自療占比" : "治療占比"}</button>
             <button type="button" data-kind="dmg" class="${!useHealList ? "active" : ""}">傷害占比</button>
           </div>`
        : "";

    const contentEl = document.getElementById("spec-content");
    contentEl.innerHTML = `
      <div class="spec-hero" style="--spec-color:${d.color}">
        <div>
          <h3>${isTank ? '<span class="role-badge is-tank">🛡️ 坦克</span>' : isHeal ? '<span class="role-badge is-heal">💚 治療</span>' : ""}${d.player} — ${d.classZh}</h3>
          <div class="spec-hero-sub">${heroSub}</div>
          <ul class="tips-list" style="margin-bottom:10px">
            ${autoTips.map((t) => `<li>${t}</li>`).join("")}
          </ul>
          <div class="cast-pill-list">
            ${d.topCasts.slice(0, 8).map((c) => `<span class="cast-pill">${c.name} ${c.count}次 (${c.cpm}/m)</span>`).join("")}
          </div>
        </div>
        <div>
          <div class="stat-bars">
            ${statList
              .map(
                (s) => `
              <div class="stat-row">
                <span>${s.label}</span>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${((s.val / maxStat) * 100).toFixed(1)}%;background:${s.col}"></div>
                </div>
                <span class="mono-right">${s.val}</span>
              </div>`
              )
              .join("")}
          </div>
          <div class="stat-note">第三屬性：迴避 ${st.avoidance || 0} · 汲取 ${st.leech || 0}</div>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="panel">
          <div class="panel-header">
            <h3>${useHealList ? (isTank ? "核心自療占比明細" : "核心治療占比明細") : "核心傷害占比明細"}</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              ${kindToggleHtml}
              <div class="pill-toggle" id="dmg-mode-toggle">
                <button type="button" data-mode="total" class="${activeDmgMode === "total" ? "active" : ""}">全程</button>
                <button type="button" data-mode="boss" class="${activeDmgMode === "boss" ? "active" : ""}">Boss</button>
                <button type="button" data-mode="trash" class="${activeDmgMode === "trash" ? "active" : ""}">小怪</button>
              </div>
            </div>
          </div>
          <div class="dmg-table">
            ${sortedDmg
              .map((item) => {
                const val = item[activeDmgMode];
                const width = Math.max(3, (val / maxPct) * 100);
                const extra = useHealList
                  ? `過量 ${(item.overheal || 0).toFixed(0)}% · 致命 ${item.crit.toFixed(0)}%`
                  : `致命 ${item.crit.toFixed(0)}% · 均 ${fmtK(item.avg)}`;
                return `
                <div class="dmg-row">
                  <div class="dmg-name" title="${item.name}">${item.name}</div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${width.toFixed(1)}%;background:${d.color}"></div>
                  </div>
                  <div class="dmg-pct">${val.toFixed(1)}%</div>
                  <div class="dmg-extra">${extra}</div>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h3>${isTank ? "全場減傷／主大招手順" : isHeal ? "全場抬血主大招手順" : "全場主爆發手順（點擊下方任一王/波次切換）"}</h3>
            <span class="badge-muted">主大招：${d.primaryCd || "—"}</span>
          </div>
          ${renderBurstPanel(d)}
        </div>
      </div>`;

    contentEl.querySelectorAll("#breakdown-kind-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBreakdownKind = btn.dataset.kind;
        renderSpecContent();
      });
    });

    contentEl.querySelectorAll("#dmg-mode-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDmgMode = btn.dataset.mode;
        renderSpecContent();
      });
    });

    contentEl.querySelectorAll(".cd-tl-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBurstIdx = Number(btn.dataset.widx);
        renderSpecContent();
      });
    });
  }

  function renderBurstPanel(d) {
    const wins = d.burstWindows || [];
    if (!wins.length) {
      return `<div class="burst-context-box">本場未偵測到該職業的主大招施放紀錄</div>`;
    }
    const selIdx = activeBurstIdx !== null && wins.some((w) => w.idx === activeBurstIdx)
      ? activeBurstIdx
      : (d.defaultBurstIdx ?? wins[0].idx);
    const win = wins.find((w) => w.idx === selIdx) || wins[0];

    const tlHtml = `
      <div class="cd-timeline-block" style="margin-top:0;padding-top:0;border-top:none;margin-bottom:14px">
        <div class="cd-timeline-title">選擇要檢視的爆發（共 ${wins.length} 次 — 金邊為 Boss 戰，點任意一場即時切換手順）：</div>
        <div class="cd-timeline-chips">
          ${wins
            .map(
              (ev) => `
            <button type="button" class="cd-tl-chip ${ev.isBoss ? "is-boss" : ""} ${ev.idx === win.idx ? "selected" : ""}" data-widx="${ev.idx}">
              <strong>${ev.time}</strong> ${ev.where}${ev.paired.length ? ` <em>+${ev.paired.length}同步</em>` : ""}
            </button>`
            )
            .join("")}
        </div>
      </div>`;

    const contextHtml = `
      <div class="burst-context-box">
        <div>
          <strong>主大招：${win.cdName}</strong>
          <span class="burst-where">發動於 ${win.where}（副本 ${win.time}）</span>
        </div>
        ${win.paired && win.paired.length ? `<div class="burst-paired">同步開啟：${win.paired.map((p) => `<span>${p}</span>`).join("")}</div>` : ""}
      </div>`;

    const legendHtml = `
      <div class="phase-legend">
        <span class="phase-dot prep">前置鋪墊（開大前 5s）</span>
        <span class="phase-dot cd">主大招 / 飾品 / 藥水啟動（0.0s）</span>
        <span class="phase-dot cast">爆發窗口內傾瀉（+14s）</span>
      </div>`;

    const flowHtml = `
      <div class="cast-flow" style="margin-bottom:0">
        ${win.steps
          .map(
            (st, idx) => `
          <div class="cast-step phase-${st.phase}">
            <span class="cast-time">${st.t}</span>
            <span class="cast-skill">${st.skill}</span>
          </div>
          ${idx < win.steps.length - 1 ? '<span class="cast-arrow">→</span>' : ""}`
          )
          .join("")}
      </div>`;

    return tlHtml + contextHtml + legendHtml + flowHtml;
  }

  // ===== 4. Boss 2D Positioning Analysis =====
  const svgEl = document.getElementById("pos-svg");
  const scrubber = document.getElementById("pos-scrubber");
  const secText = document.getElementById("pos-sec-text");
  const timeLabel = document.getElementById("pos-time-label");
  const playBtn = document.getElementById("pos-play-btn");
  const allBtn = document.getElementById("pos-all-btn");

  function getPtAtTime(track, t) {
    if (!track || !track.length) return null;
    let best = track[0];
    for (let i = 0; i < track.length; i++) {
      if (track[i][0] <= t) best = track[i];
      else break;
    }
    return best;
  }

  function renderBossTabs() {
    const run = getRun();
    const shortNames = ["一王", "二王", "三王", "尾王"];
    const el = document.getElementById("pos-boss-tabs");
    el.innerHTML = run.bosses
      .map(
        (b, idx) => `
      <button type="button" class="spec-tab-btn ${idx === activeBossIdx ? "active" : ""}"
        style="--tab-color:#e2b765;--tab-bg:rgba(226,183,101,0.14)" data-bidx="${idx}">
        <span>${shortNames[idx] || `Boss ${idx + 1}`} · ${b.name} (${Math.round(b.dur)}s)</span>
      </button>`
      )
      .join("");
    el.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopPlay();
        activeBossIdx = Number(btn.dataset.bidx);
        showAllMode = true;
        currentTimeSec = 0;
        renderBossTabs();
        renderPositioning();
      });
    });
  }

  function renderLegend() {
    const run = getRun();
    const order = ["boss", "tank", "heal", "dps0", "dps1", "dps2"].filter((k) => run.entities[k]);
    document.getElementById("pos-legend").innerHTML = order
      .map((k) => {
        const e = run.entities[k];
        return `
        <button type="button" class="legend-chip ${visibleEnts[k] ? "" : "off"}" data-ek="${k}">
          <span class="legend-swatch" style="background:${e.color}"></span>
          <span style="color:${e.color};font-weight:700">${e.name}</span>
          <span style="color:#98a2b3;font-size:11px">(${e.role})</span>
        </button>`;
      })
      .join("");

    document.querySelectorAll("#pos-legend .legend-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.ek;
        visibleEnts[k] = !visibleEnts[k];
        renderLegend();
        drawMap();
      });
    });
  }

  function drawMap() {
    const run = getRun();
    const b = run.bosses[activeBossIdx];
    if (!b) return;
    const [minX, maxX, minY, maxY] = b.bounds;
    const W = 600, H = 440, PAD = 44;
    const spanX = Math.max(10, maxX - minX);
    const spanY = Math.max(10, maxY - minY);
    const scale = Math.min((W - PAD * 2) / spanX, (H - PAD * 2) / spanY);
    const offX = (W - spanX * scale) / 2;
    const offY = (H - spanY * scale) / 2;

    const toX = (x) => offX + (x - minX) * scale;
    const toY = (y) => H - (offY + (y - minY) * scale);

    let parts = [];
    const gridStepPx = 10 * scale;
    if (gridStepPx >= 18) {
      for (let gx = offX % gridStepPx; gx < W; gx += gridStepPx) {
        parts.push(`<line x1="${gx.toFixed(1)}" y1="0" x2="${gx.toFixed(1)}" y2="${H}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>`);
      }
      for (let gy = offY % gridStepPx; gy < H; gy += gridStepPx) {
        parts.push(`<line x1="0" y1="${gy.toFixed(1)}" x2="${W}" y2="${gy.toFixed(1)}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>`);
      }
    }

    const barPx = 10 * scale;
    parts.push(`<line x1="18" y1="${H - 18}" x2="${(18 + barPx).toFixed(1)}" y2="${H - 18}" stroke="#e2b765" stroke-width="2"/>`);
    parts.push(`<text x="${(24 + barPx).toFixed(1)}" y="${H - 14}" fill="#98a2b3" font-size="11" font-family="JetBrains Mono, monospace">10 碼</text>`);

    const drawOrder = ["tank", "heal", "dps0", "dps1", "dps2", "boss"].filter((k) => run.entities[k]);
    drawOrder.forEach((k) => {
      if (!visibleEnts[k]) return;
      const track = b.tracks[k];
      if (!track || !track.length) return;
      const e = run.entities[k];

      if (showAllMode) {
        const ptsStr = track.map((p) => `${toX(p[1]).toFixed(1)},${toY(p[2]).toFixed(1)}`).join(" ");
        parts.push(`<polyline fill="none" stroke="${e.color}" stroke-opacity="${k === "boss" ? 0.55 : 0.35}" stroke-width="${k === "boss" ? 2.5 : 1.6}" ${k === "boss" ? 'stroke-dasharray="5 4"' : ""} points="${ptsStr}"/>`);
        track.forEach((p, idx) => {
          const cx = toX(p[1]).toFixed(1);
          const cy = toY(p[2]).toFixed(1);
          const isEnd = idx === track.length - 1;
          parts.push(`<circle cx="${cx}" cy="${cy}" r="${isEnd ? 5.2 : 2.6}" fill="${e.color}" fill-opacity="${isEnd ? 0.95 : 0.6}"/>`);
        });
        const avgX = track.reduce((s, p) => s + p[1], 0) / track.length;
        const avgY = track.reduce((s, p) => s + p[2], 0) / track.length;
        parts.push(`<text x="${(toX(avgX) + 7).toFixed(1)}" y="${(toY(avgY) - 6).toFixed(1)}" fill="${e.color}" font-size="11.5" font-weight="700" stroke="#0b0e14" stroke-width="3" paint-order="stroke">${e.name}</text>`);
      } else {
        const trail = track.filter((p) => p[0] <= currentTimeSec && p[0] >= currentTimeSec - 24);
        if (trail.length > 1) {
          const ptsStr = trail.map((p) => `${toX(p[1]).toFixed(1)},${toY(p[2]).toFixed(1)}`).join(" ");
          parts.push(`<polyline fill="none" stroke="${e.color}" stroke-opacity="0.55" stroke-width="2" points="${ptsStr}"/>`);
        }
        const cur = getPtAtTime(track, currentTimeSec);
        if (cur) {
          const cx = toX(cur[1]).toFixed(1);
          const cy = toY(cur[2]).toFixed(1);
          if (k === "boss") {
            parts.push(`<polygon points="${cx},${Number(cy)-9} ${Number(cx)+9},${cy} ${cx},${Number(cy)+9} ${Number(cx)-9},${cy}" fill="${e.color}" stroke="#0b0e14" stroke-width="2"/>`);
          } else {
            parts.push(`<circle cx="${cx}" cy="${cy}" r="6.5" fill="${e.color}" stroke="#0b0e14" stroke-width="2"/>`);
          }
          parts.push(`<text x="${(Number(cx) + 9).toFixed(1)}" y="${(Number(cy) + 4).toFixed(1)}" fill="${e.color}" font-size="11.5" font-weight="700" stroke="#0b0e14" stroke-width="3" paint-order="stroke">${e.name}</text>`);
        }
      }
    });

    svgEl.innerHTML = parts.join("");
    allBtn.classList.toggle("active", showAllMode);
    timeLabel.textContent = showAllMode ? "全程軌跡" : `時間點 ${currentTimeSec}s / ${Math.round(b.dur)}s`;
    secText.textContent = showAllMode ? "全程" : `${currentTimeSec}s`;
  }

  function renderPositioning() {
    const run = getRun();
    const b = run.bosses[activeBossIdx];
    if (!b) return;
    document.getElementById("pos-map-title").textContent = `${b.name} — 真實 2D 站位分布`;
    scrubber.max = Math.max(2, Math.floor(b.dur));
    scrubber.value = showAllMode ? 0 : currentTimeSec;

    const order = ["dps0", "dps1", "dps2", "tank", "heal"].filter((k) => run.entities[k] && b.metrics[k]);
    const rows = order
      .map((k) => {
        const e = run.entities[k];
        const m = b.metrics[k];
        return `
        <tr>
          <td><strong style="color:${e.color}">${e.name}</strong> <span style="color:#98a2b3;font-size:11px">(${e.role})</span></td>
          <td class="num">${m.avgBossDist !== null ? m.avgBossDist.toFixed(1) : "—"}</td>
          <td class="num">${m.avgTankDist !== null ? m.avgTankDist.toFixed(1) : "—"}</td>
          <td class="num">${m.movePerMin.toFixed(1)}</td>
          <td class="num">${m.spreadRadius.toFixed(1)}</td>
        </tr>`;
      })
      .join("");

    document.getElementById("pos-metrics-table").innerHTML = `
      <table class="pos-table">
        <thead>
          <tr>
            <th>玩家</th>
            <th class="num">距王(碼)</th>
            <th class="num">距坦(碼)</th>
            <th class="num">移動/分</th>
            <th class="num">活動半徑</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;

    // Generate data-driven positioning insights for this boss
    const spanX = Math.round(b.bounds[1] - b.bounds[0]);
    const spanY = Math.round(b.bounds[3] - b.bounds[2]);
    const dpsKeys = ["dps0", "dps1", "dps2"].filter((k) => b.metrics[k]);
    const calmest = [...dpsKeys].sort((a, c) => b.metrics[a].movePerMin - b.metrics[c].movePerMin)[0];
    const farthest = [...dpsKeys]
      .filter((k) => b.metrics[k].avgBossDist !== null)
      .sort((a, c) => b.metrics[c].avgBossDist - b.metrics[a].avgBossDist)[0];

    const tips = [
      `本王實戰交戰區域約 ${spanX} × ${spanY} 碼（時長 ${Math.round(b.dur)} 秒），${Math.max(spanX, spanY) > 75 ? "屬於大範圍轉場戰，跟緊大團走位最關鍵。" : "屬於中小型場地交戰，保持清晰近遠分層與地板空間即可。"}`,
      calmest ? `最省走位 DPS：${run.entities[calmest].name}（每分鐘僅移動 ${b.metrics[calmest].movePerMin} 碼，活動半徑 ${b.metrics[calmest].spreadRadius} 碼），有效降低讀條與輸出損耗。` : "",
      farthest ? `站位最遠 DPS：${run.entities[farthest].name}（平均距王 ${b.metrics[farthest].avgBossDist} 碼、距坦 ${b.metrics[farthest].avgTankDist ?? "—"} 碼），拉開角度避免與近戰重疊吃技能。` : ""
    ].filter(Boolean);

    document.getElementById("pos-tips-list").innerHTML = tips.map((t) => `<li>${t}</li>`).join("");
    renderLegend();
    drawMap();
  }

  scrubber.addEventListener("input", () => {
    stopPlay();
    showAllMode = false;
    currentTimeSec = Number(scrubber.value);
    drawMap();
  });

  allBtn.addEventListener("click", () => {
    stopPlay();
    showAllMode = true;
    scrubber.value = 0;
    drawMap();
  });

  playBtn.addEventListener("click", () => {
    if (playTimer) {
      stopPlay();
      return;
    }
    const b = getRun().bosses[activeBossIdx];
    if (!b) return;
    if (showAllMode || currentTimeSec >= Math.floor(b.dur)) currentTimeSec = 0;
    showAllMode = false;
    playBtn.textContent = "⏸ 暫停";
    playTimer = setInterval(() => {
      currentTimeSec += 2;
      if (currentTimeSec > Math.floor(b.dur)) {
        stopPlay();
        return;
      }
      scrubber.value = currentTimeSec;
      drawMap();
    }, 220);
  });

  // ===== 5. Hall of Fame (Role-Separated: DPS / Tank / Heal) =====
  function renderHallOfFame() {
    const dbCur = getDb();
    const tabWrap = document.getElementById("hof-role-tabs");
    const dpsList = dbCur.hallOfFame || [];
    const tankList = dbCur.tankHallOfFame || [];
    const healList = dbCur.healHallOfFame || [];

    if (tabWrap) {
      tabWrap.innerHTML = [
        { k: "dps", label: `⚔️ 輸出 DPS (${dpsList.length} 專精)` },
        { k: "tank", label: `🛡️ 坦克 Tank (${tankList.length} 專精)` },
        { k: "heal", label: `💚 治療 Healer (${healList.length} 專精)` },
      ]
        .map((b) => `<button type="button" class="role-cat-btn ${hofRoleTab === b.k ? "active" : ""}" data-hof="${b.k}">${b.label}</button>`)
        .join("");
      tabWrap.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          hofRoleTab = btn.dataset.hof;
          renderHallOfFame();
        });
      });
    }

    const list = hofRoleTab === "tank" ? tankList : hofRoleTab === "heal" ? healList : dpsList;
    const grid = document.getElementById("hall-of-fame-grid");
    grid.innerHTML = list
      .map((h) => {
        const isCurrent =
          h.runId === activeRunId &&
          ((hofRoleTab === "dps" && activeRoleTab === "dps" && h.dpsKey === activeDpsKey) ||
            (hofRoleTab === "tank" && activeRoleTab === "tank") ||
            (hofRoleTab === "heal" && activeRoleTab === "heal"));
        const bigNum = hofRoleTab === "heal" ? fmtK(h.hps) : fmtK(h.overallDps);
        const bigSub =
          hofRoleTab === "heal"
            ? `有效 HPS · 過量 ${h.overhealPct}%`
            : hofRoleTab === "tank"
            ? `DPS · 自療 ${fmtK(h.hps)}`
            : `總傷 ${fmtM(h.totalDmg)}`;
        const hiLine =
          hofRoleTab === "heal"
            ? `核心治療：${h.topSpell}（${h.topSpellPct}%）· 補師 ${fmtK(h.overallDps)} DPS`
            : hofRoleTab === "tank"
            ? `核心傷害：${h.topSpell}（${h.topSpellPct}%）· 承傷 ${fmtK(h.dtps)} DTPS`
            : `核心大傷：${h.topSpell}（${h.topSpellPct}%）· Boss ${h.bossPct}%`;
        return `
        <article class="standout-card ${isCurrent ? "active" : ""}"
          style="--s-color:${h.color};--s-bg:${hexToRgba(h.color, 0.13)}"
          data-run="${h.runId}" data-dps="${h.dpsKey}">
          <div class="standout-top">
            <div>
              <div class="standout-name">${h.player}</div>
              <div class="standout-meta">${h.classZh} · ${h.heroTalent}${h.ilvl ? ` · ${h.ilvl} 裝等` : ""}</div>
            </div>
            <div class="standout-dps">
              ${bigNum}
              <div class="standout-meta">${bigSub}</div>
            </div>
          </div>
          <div class="standout-highlight">${hiLine}</div>
          <div class="standout-foot">
            <div class="standout-tags">
              <span class="standout-tag">${h.dungeon} · ${h.date.slice(5, 10)}</span>
              <span class="standout-tag">死 ${h.deaths} / 斷 ${h.interrupts}</span>
            </div>
            <span class="jump-cta">進副本看表現 ↗</span>
          </div>
        </article>`;
      })
      .join("");

    grid.querySelectorAll(".standout-card").forEach((card) => {
      card.addEventListener("click", () => {
        const rid = card.dataset.run;
        const dk = card.dataset.dps;
        history.replaceState(null, "", `#run=${rid}&dps=${dk}`);
        selectRun(rid, dk, "spec-deep-dive");
      });
    });
  }

  function renderPrinciples() {
    const dbCur = getDb();
    document.getElementById("principles-grid").innerHTML = dbCur.corePrinciples
      .map(
        (p) => `
      <div class="principle-card">
        <div class="principle-num">${p.num}</div>
        <h3>${p.title}</h3>
        <p>${p.desc}</p>
      </div>`
      )
      .join("");
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16) || 255;
    const g = parseInt(clean.slice(2, 4), 16) || 255;
    const b = parseInt(clean.slice(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // ===== 6. Cross-Run Player vs Player Comparator (Role-Separated) =====
  let entriesByRole = { dps: [], tank: [], heal: [] };
  function rebuildCompareEntries() {
    entriesByRole = { dps: [], tank: [], heal: [] };
    getDb().runs.forEach((r) => {
      r.dps.forEach((d) => {
        entriesByRole.dps.push({ uid: `${r.id}::${d.key}`, runId: r.id, dpsKey: d.key, run: r, d });
      });
      getRunTanks(r).forEach((t) => {
        entriesByRole.tank.push({ uid: `${r.id}::${t.key}`, runId: r.id, dpsKey: t.key, run: r, d: t });
      });
      getRunHeals(r).forEach((h) => {
        entriesByRole.heal.push({ uid: `${r.id}::${h.key}`, runId: r.id, dpsKey: h.key, run: r, d: h });
      });
    });
  }
  rebuildCompareEntries();

  let cmpRoleTab = "dps"; // dps | tank | heal
  let cmpSpecFilter = "ALL";
  let cmpUidA = null;
  let cmpUidB = null;
  let cmpCpmMode = "activeCpm"; // activeCpm | cpm
  let cmpDmgMode = "total"; // total | boss | trash
  let cmpDiagTarget = "AUTO"; // AUTO (lower main metric) | A | B

  // Modal picker state
  let cmpModalSide = null; // "A" | "B" | null
  let cmpModalQuery = "";
  let cmpModalSpec = "ALL";
  let cmpModalDungeon = "ALL";
  let cmpModalRunId = "ALL";
  let cmpModalSort = "metric"; // metric | date | level | ilvl
  let cmpModalView = "grouped"; // grouped | flat
  const cmpExpandedGroups = new Set();

  function getRoleEntries() {
    return entriesByRole[cmpRoleTab] || [];
  }

  function cmpMainMetric(e) {
    return cmpRoleTab === "heal" ? (e.d.hps || 0) : (e.d.overallDps || 0);
  }

  function cmpMetricText(e) {
    return cmpRoleTab === "heal" ? `${fmtK(e.d.hps || 0)} HPS` : `${fmtK(e.d.overallDps || 0)} DPS`;
  }

  function cmpRunLabel(r) {
    const prefix = r.isRaid ? `${r.level} ` : `+${r.level} `;
    const tag = r.uncompleted ? " [未通關]" : isOvertime(r) ? " [超時]" : "";
    return `${prefix}${r.dungeon}${tag}`;
  }

  function renderQuickMatch() {
    const wrap = document.getElementById("cmp-quick-match");
    if (!wrap) return;
    const roleList = getRoleEntries();
    const entA = roleList.find((e) => e.uid === cmpUidA);
    if (!entA) {
      wrap.innerHTML = "";
      return;
    }
    const isRaid = activeMode === "raid";
    const sameSpecBest = roleList
      .filter((e) => e.d.specId === entA.d.specId && e.uid !== entA.uid)
      .sort((x, y) => cmpMainMetric(y) - cmpMainMetric(x))[0];
    const sameDungeonSpecBest = roleList
      .filter((e) => e.d.specId === entA.d.specId && e.run.dungeon === entA.run.dungeon && e.uid !== entA.uid)
      .sort((x, y) => cmpMainMetric(y) - cmpMainMetric(x))[0];
    const teammates = roleList.filter((e) => e.runId === entA.runId && e.uid !== entA.uid);

    wrap.innerHTML = `
      <span class="cmp-filter-label">快捷對照（以 A 為基準）：</span>
      <button type="button" class="cmp-quick-btn" id="cmp-qm-spec" ${sameSpecBest ? "" : "disabled"} title="${sameSpecBest ? `${sameSpecBest.d.player} · ${cmpRunLabel(sameSpecBest.run)} (${cmpMetricText(sameSpecBest)})` : "無其他同專精紀錄"}">⚡ 同專精最高</button>
      <button type="button" class="cmp-quick-btn" id="cmp-qm-dungeon" ${sameDungeonSpecBest ? "" : "disabled"} title="${sameDungeonSpecBest ? `${sameDungeonSpecBest.d.player} · ${cmpRunLabel(sameDungeonSpecBest.run)} (${cmpMetricText(sameDungeonSpecBest)})` : `無同${isRaid ? "王" : "副本"}同專精紀錄`}">🗺️ 同${isRaid ? "王" : "副本"}同專精最高</button>
      <button type="button" class="cmp-quick-btn" id="cmp-qm-team" ${teammates.length ? "" : "disabled"}>👥 同場隊友 (${teammates.length})</button>
    `;

    const btnSpec = document.getElementById("cmp-qm-spec");
    const btnDung = document.getElementById("cmp-qm-dungeon");
    const btnTeam = document.getElementById("cmp-qm-team");
    if (btnSpec && sameSpecBest) {
      btnSpec.addEventListener("click", () => {
        cmpUidB = sameSpecBest.uid;
        cmpDiagTarget = "AUTO";
        renderCompare();
      });
    }
    if (btnDung && sameDungeonSpecBest) {
      btnDung.addEventListener("click", () => {
        cmpUidB = sameDungeonSpecBest.uid;
        cmpDiagTarget = "AUTO";
        renderCompare();
      });
    }
    if (btnTeam && teammates.length) {
      btnTeam.addEventListener("click", () => {
        openCompareModal("B", { runId: entA.runId });
      });
    }
  }

  function openCompareModal(side, preset = {}) {
    const modal = document.getElementById("cmp-picker-modal");
    if (!modal) return;
    cmpModalSide = side;
    cmpModalQuery = "";
    cmpModalSpec = preset.specId || "ALL";
    cmpModalDungeon = preset.dungeon || "ALL";
    cmpModalRunId = preset.runId || "ALL";
    cmpExpandedGroups.clear();

    const titleEl = document.getElementById("cmp-modal-title");
    if (titleEl) {
      titleEl.innerHTML = side === "A"
        ? `選擇 <span style="color:#3fc7eb">玩家 A（藍 · 基準）</span>`
        : `選擇 <span style="color:#f59e0b">玩家 B（橘 · 對照）</span>`;
    }

    const searchInput = document.getElementById("cmp-modal-search");
    if (searchInput) searchInput.value = "";

    // Populate spec & dungeon selects
    const roleList = getRoleEntries();
    const specCounts = new Map();
    const dungCounts = new Map();
    roleList.forEach((e) => {
      if (!specCounts.has(e.d.specId)) specCounts.set(e.d.specId, { id: e.d.specId, name: e.d.classZh, count: 0 });
      specCounts.get(e.d.specId).count++;
      dungCounts.set(e.run.dungeon, (dungCounts.get(e.run.dungeon) || 0) + 1);
    });

    const specSel = document.getElementById("cmp-modal-spec");
    if (specSel) {
      const specs = Array.from(specCounts.values()).sort((a, b) => b.count - a.count);
      specSel.innerHTML = `<option value="ALL">全部專精 (${roleList.length})</option>` +
        specs.map((s) => `<option value="${s.id}">${s.name} (${s.count})</option>`).join("");
      specSel.value = cmpModalSpec;
    }

    const dungSel = document.getElementById("cmp-modal-dungeon");
    if (dungSel) {
      const isRaid = activeMode === "raid";
      const dungs = Array.from(dungCounts.entries()).sort((a, b) => b[1] - a[1]);
      dungSel.innerHTML = `<option value="ALL">全部${isRaid ? "團本王" : "副本"} (${dungs.length})</option>` +
        dungs.map(([name, cnt]) => `<option value="${name}">${name} (${cnt})</option>`).join("");
      dungSel.value = cmpModalDungeon;
    }

    const sortSel = document.getElementById("cmp-modal-sort");
    if (sortSel) sortSel.value = cmpModalSort;

    document.querySelectorAll("#cmp-modal-view-toggle button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === cmpModalView);
    });

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    renderCompareModal();
    if (searchInput) setTimeout(() => searchInput.focus(), 40);
  }

  function closeCompareModal() {
    const modal = document.getElementById("cmp-picker-modal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    cmpModalSide = null;
  }

  function selectCompareEntry(uid) {
    if (cmpModalSide === "A") cmpUidA = uid;
    else if (cmpModalSide === "B") cmpUidB = uid;
    cmpDiagTarget = "AUTO";
    closeCompareModal();
    renderCompare();
  }

  function renderCompareModal() {
    const listEl = document.getElementById("cmp-modal-list");
    const subEl = document.getElementById("cmp-modal-sub");
    const ctxEl = document.getElementById("cmp-modal-context");
    const clearBtn = document.getElementById("cmp-modal-search-clear");
    if (!listEl) return;

    if (clearBtn) clearBtn.style.visibility = cmpModalQuery ? "visible" : "hidden";

    const roleList = getRoleEntries();
    const curUid = cmpModalSide === "A" ? cmpUidA : cmpUidB;
    const oppUid = cmpModalSide === "A" ? cmpUidB : cmpUidA;
    const opp = roleList.find((e) => e.uid === oppUid);
    const isRaid = activeMode === "raid";

    // Context quick-filter chips based on opponent
    if (ctxEl) {
      if (opp) {
        const oppSideLbl = cmpModalSide === "A" ? "B" : "A";
        const teammatesCnt = roleList.filter((e) => e.runId === opp.runId && e.uid !== opp.uid).length;
        const hasFilter = cmpModalSpec !== "ALL" || cmpModalDungeon !== "ALL" || cmpModalRunId !== "ALL" || cmpModalQuery.trim() !== "";
        ctxEl.innerHTML = `
          <span class="cmp-ctx-label">對手 ${oppSideLbl}：<strong style="color:${opp.d.color}">${opp.d.player}</strong>（${opp.d.classZh} · ${cmpRunLabel(opp.run)}）</span>
          <div class="cmp-ctx-chips">
            <button type="button" class="cmp-ctx-chip ${cmpModalSpec === opp.d.specId ? "active" : ""}" data-ctx="spec">🎯 只看同專精</button>
            <button type="button" class="cmp-ctx-chip ${cmpModalDungeon === opp.run.dungeon ? "active" : ""}" data-ctx="dungeon">🗺️ 只看同${isRaid ? "王" : "副本"}</button>
            ${teammatesCnt ? `<button type="button" class="cmp-ctx-chip ${cmpModalRunId === opp.runId ? "active" : ""}" data-ctx="run">👥 同場隊友 (${teammatesCnt})</button>` : ""}
            ${hasFilter ? `<button type="button" class="cmp-ctx-chip is-reset" data-ctx="reset">↺ 清除篩選</button>` : ""}
          </div>`;
        ctxEl.querySelectorAll("button").forEach((btn) => {
          btn.addEventListener("click", () => {
            const act = btn.dataset.ctx;
            if (act === "spec") {
              cmpModalSpec = cmpModalSpec === opp.d.specId ? "ALL" : opp.d.specId;
              const specSel = document.getElementById("cmp-modal-spec");
              if (specSel) specSel.value = cmpModalSpec;
            } else if (act === "dungeon") {
              cmpModalDungeon = cmpModalDungeon === opp.run.dungeon ? "ALL" : opp.run.dungeon;
              const dungSel = document.getElementById("cmp-modal-dungeon");
              if (dungSel) dungSel.value = cmpModalDungeon;
            } else if (act === "run") {
              cmpModalRunId = cmpModalRunId === opp.runId ? "ALL" : opp.runId;
            } else if (act === "reset") {
              cmpModalSpec = "ALL";
              cmpModalDungeon = "ALL";
              cmpModalRunId = "ALL";
              cmpModalQuery = "";
              const si = document.getElementById("cmp-modal-search");
              const sp = document.getElementById("cmp-modal-spec");
              const dg = document.getElementById("cmp-modal-dungeon");
              if (si) si.value = "";
              if (sp) sp.value = "ALL";
              if (dg) dg.value = "ALL";
            }
            renderCompareModal();
          });
        });
      } else {
        ctxEl.innerHTML = "";
      }
    }

    const q = cmpModalQuery.trim().toLowerCase();
    let filtered = roleList.filter((e) => {
      if (cmpModalSpec !== "ALL" && e.d.specId !== cmpModalSpec) return false;
      if (cmpModalDungeon !== "ALL" && e.run.dungeon !== cmpModalDungeon) return false;
      if (cmpModalRunId !== "ALL" && e.runId !== cmpModalRunId) return false;
      if (q) {
        const hay = `${e.d.player} ${e.d.classZh} ${e.d.heroTalent || ""} ${e.run.dungeon} ${e.run.dungeonEn || ""} +${e.run.level} ${e.run.date}`.toLowerCase();
        return q.split(/\s+/).every((tok) => hay.includes(tok));
      }
      return true;
    });

    const sortFn = (a, b) => {
      if (cmpModalSort === "date") return b.run.date.localeCompare(a.run.date) || (cmpMainMetric(b) - cmpMainMetric(a));
      if (cmpModalSort === "level") {
        const la = Number(a.run.level) || 0;
        const lb = Number(b.run.level) || 0;
        return (lb - la) || (cmpMainMetric(b) - cmpMainMetric(a));
      }
      if (cmpModalSort === "ilvl") return ((b.d.ilvl || 0) - (a.d.ilvl || 0)) || (cmpMainMetric(b) - cmpMainMetric(a));
      return cmpMainMetric(b) - cmpMainMetric(a);
    };
    filtered.sort(sortFn);

    const uniquePlayers = new Set(filtered.map((e) => `${e.d.player}::${e.d.specId}`)).size;
    if (subEl) {
      subEl.textContent = `符合條件：${filtered.length} 筆紀錄（${uniquePlayers} 位玩家）`;
    }

    if (!filtered.length) {
      listEl.innerHTML = `<div class="cmp-modal-empty">找不到符合條件的紀錄，請放寬搜尋關鍵字或清除篩選條件。</div>`;
      return;
    }

    const badgeHtml = (uid) => {
      if (uid === curUid) return `<span class="cmp-entry-tag is-cur">目前選擇</span>`;
      if (uid === oppUid) return `<span class="cmp-entry-tag is-opp">對手 ${cmpModalSide === "A" ? "B" : "A"}</span>`;
      return "";
    };

    if (cmpModalView === "grouped") {
      const groupMap = new Map();
      filtered.forEach((e) => {
        const gk = `${e.d.player}::${e.d.specId}`;
        if (!groupMap.has(gk)) {
          groupMap.set(gk, { key: gk, player: e.d.player, specId: e.d.specId, classZh: e.d.classZh, heroTalent: e.d.heroTalent, color: e.d.color, entries: [] });
        }
        groupMap.get(gk).entries.push(e);
      });
      const groups = Array.from(groupMap.values());
      const autoExpand = groups.length <= 3 || cmpModalRunId !== "ALL";

      listEl.innerHTML = groups
        .slice(0, 120)
        .map((g) => {
          const best = g.entries[0];
          const maxIlvl = Math.max(...g.entries.map((x) => x.d.ilvl || 0));
          const isSingle = g.entries.length === 1;
          const isOpen = !isSingle && (autoExpand || cmpExpandedGroups.has(g.key));
          const hasCur = g.entries.some((x) => x.uid === curUid);

          if (isSingle) {
            return `
              <button type="button" class="cmp-pick-row ${best.uid === curUid ? "is-selected" : ""}" data-uid="${best.uid}">
                <div class="cmp-pick-main">
                  <span class="hub-dot" style="background:${g.color}"></span>
                  <strong class="cmp-pick-name" style="color:${g.color}">${g.player}</strong>
                  <span class="cmp-pick-spec">${g.classZh}${g.heroTalent ? ` · ${g.heroTalent}` : ""}</span>
                  ${badgeHtml(best.uid)}
                </div>
                <div class="cmp-pick-meta">
                  <span>${cmpRunLabel(best.run)}</span>
                  <span>${best.run.date.slice(5, 16)}</span>
                  ${best.d.ilvl ? `<span>${best.d.ilvl}裝</span>` : ""}
                  <strong class="cmp-pick-metric">${cmpMetricText(best)}</strong>
                </div>
              </button>`;
          }

          const subRows = isOpen
            ? `<div class="cmp-group-runs">
                ${g.entries
                  .map(
                    (e) => `
                  <button type="button" class="cmp-sub-row ${e.uid === curUid ? "is-selected" : ""}" data-uid="${e.uid}">
                    <div class="cmp-sub-left">
                      <span class="cmp-sub-run">${cmpRunLabel(e.run)}</span>
                      <span class="cmp-sub-date">${e.run.date.slice(5, 16)}（${e.run.clearTime}）</span>
                      ${badgeHtml(e.uid)}
                    </div>
                    <div class="cmp-sub-right">
                      ${e.d.ilvl ? `<span class="cmp-sub-ilvl">${e.d.ilvl}裝</span>` : ""}
                      <strong class="cmp-pick-metric">${cmpMetricText(e)}</strong>
                    </div>
                  </button>`
                  )
                  .join("")}
              </div>`
            : "";

          return `
            <div class="cmp-group-card ${isOpen ? "is-open" : ""} ${hasCur ? "has-selected" : ""}">
              <div class="cmp-group-head" data-gkey="${g.key}">
                <div class="cmp-pick-main">
                  <span class="cmp-chevron">${isOpen ? "▾" : "▸"}</span>
                  <span class="hub-dot" style="background:${g.color}"></span>
                  <strong class="cmp-pick-name" style="color:${g.color}">${g.player}</strong>
                  <span class="cmp-pick-spec">${g.classZh}${g.heroTalent ? ` · ${g.heroTalent}` : ""}</span>
                  <span class="cmp-group-cnt">${g.entries.length} 場</span>
                </div>
                <div class="cmp-group-actions">
                  ${maxIlvl ? `<span class="cmp-sub-ilvl">最高 ${maxIlvl}裝</span>` : ""}
                  <strong class="cmp-pick-metric">${cmpMetricText(best)}</strong>
                  <button type="button" class="cmp-pick-best-btn" data-uid="${best.uid}" title="直接選擇此玩家排名第一的場次">選最佳</button>
                </div>
              </div>
              ${subRows}
            </div>`;
        })
        .join("") + (groups.length > 120 ? `<div class="cmp-modal-more">共 ${groups.length} 位玩家，僅顯示前 120 位，請輸入關鍵字縮小範圍。</div>` : "");

      listEl.querySelectorAll(".cmp-group-head").forEach((head) => {
        head.addEventListener("click", (ev) => {
          if (ev.target.closest(".cmp-pick-best-btn")) return;
          const k = head.dataset.gkey;
          if (cmpExpandedGroups.has(k)) cmpExpandedGroups.delete(k);
          else cmpExpandedGroups.add(k);
          renderCompareModal();
        });
      });
      listEl.querySelectorAll("[data-uid]").forEach((btn) => {
        btn.addEventListener("click", () => selectCompareEntry(btn.dataset.uid));
      });
    } else {
      const cap = 150;
      listEl.innerHTML = filtered
        .slice(0, cap)
        .map(
          (e, idx) => `
          <button type="button" class="cmp-pick-row ${e.uid === curUid ? "is-selected" : ""}" data-uid="${e.uid}">
            <div class="cmp-pick-main">
              <span class="cmp-flat-rank">#${idx + 1}</span>
              <span class="hub-dot" style="background:${e.d.color}"></span>
              <strong class="cmp-pick-name" style="color:${e.d.color}">${e.d.player}</strong>
              <span class="cmp-pick-spec">${e.d.classZh}</span>
              ${badgeHtml(e.uid)}
            </div>
            <div class="cmp-pick-meta">
              <span>${cmpRunLabel(e.run)}</span>
              <span>${e.run.date.slice(5, 16)}</span>
              ${e.d.ilvl ? `<span>${e.d.ilvl}裝</span>` : ""}
              <strong class="cmp-pick-metric">${cmpMetricText(e)}</strong>
            </div>
          </button>`
        )
        .join("") + (filtered.length > cap ? `<div class="cmp-modal-more">共 ${filtered.length} 筆紀錄，僅顯示前 ${cap} 筆，請輸入關鍵字或篩選條件縮小範圍。</div>` : "");

      listEl.querySelectorAll("[data-uid]").forEach((btn) => {
        btn.addEventListener("click", () => selectCompareEntry(btn.dataset.uid));
      });
    }
  }

  function initCompare() {
    const roleWrap = document.getElementById("cmp-role-tabs");

    function pickDefaults() {
      const roleList = getRoleEntries();
      if (!roleList.length) return;
      const validA = roleList.some((x) => x.uid === cmpUidA);
      const validB = roleList.some((x) => x.uid === cmpUidB);
      if (validA && validB) return;

      // Prefer a spec with >= 2 entries (prefer Frost DK 251 in DPS if available, else most common spec)
      const specMap = new Map();
      roleList.forEach((e) => {
        if (!specMap.has(e.d.specId)) specMap.set(e.d.specId, []);
        specMap.get(e.d.specId).push(e);
      });
      let pool = roleList;
      if (cmpRoleTab === "dps" && (specMap.get("251") || []).length >= 2) {
        pool = specMap.get("251");
      } else {
        const topSpec = Array.from(specMap.values()).filter((arr) => arr.length >= 2).sort((a, b) => b.length - a.length)[0];
        if (topSpec) pool = topSpec;
      }
      const sorted = [...pool].sort((a, b) => cmpMainMetric(b) - cmpMainMetric(a));
      cmpUidA = sorted[0].uid;
      const diffPlayer = sorted.find((x) => x.d.player !== sorted[0].d.player);
      cmpUidB = (diffPlayer || sorted[sorted.length > 1 ? 1 : 0]).uid;
    }

    function renderCmpRoleTabs() {
      if (!roleWrap) return;
      roleWrap.innerHTML = [
        { k: "dps", label: `⚔️ 輸出比對 (${entriesByRole.dps.length})` },
        { k: "tank", label: `🛡️ 坦克比對 (${entriesByRole.tank.length})` },
        { k: "heal", label: `💚 治療比對 (${entriesByRole.heal.length})` },
      ]
        .map((b) => `<button type="button" class="role-cat-btn ${cmpRoleTab === b.k ? "active" : ""}" data-cr="${b.k}">${b.label}</button>`)
        .join("");
      roleWrap.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          cmpRoleTab = btn.dataset.cr;
          cmpUidA = null;
          cmpUidB = null;
          cmpDiagTarget = "AUTO";
          renderCmpRoleTabs();
          pickDefaults();
          renderCompare();
        });
      });
    }

    renderCmpRoleTabs();
    pickDefaults();
    renderCompare();
  }

  function renderCompare() {
    const body = document.getElementById("cmp-body");
    if (!body) return;
    const roleList = getRoleEntries();
    const entA = roleList.find((e) => e.uid === cmpUidA);
    const entB = roleList.find((e) => e.uid === cmpUidB);
    if (!entA || !entB) return;

    const a = entA.d;
    const b = entB.d;
    const isCmpTank = cmpRoleTab === "tank";
    const isCmpHeal = cmpRoleTab === "heal";
    const colA = "#3fc7eb";
    const colB = "#f59e0b";

    const fmtDiff = (va, vb, unit = "", lowerBetter = false) => {
      const diff = va - vb;
      if (Math.abs(diff) < 0.05) return `<span class="cmp-diff neutral">持平</span>`;
      const good = lowerBetter ? diff < 0 : diff > 0;
      const sign = diff > 0 ? "+" : "";
      let txt = `${sign}${Number.isInteger(diff) ? diff : diff.toFixed(1)}${unit}`;
      if (unit === "k") txt = `${sign}${(diff / 1e3).toFixed(1)}k`;
      if (unit === "M") txt = `${sign}${(diff / 1e6).toFixed(1)}M`;
      return `<span class="cmp-diff ${good ? "pos" : "neg"}">A ${txt}</span>`;
    };

    const kpiRows = isCmpHeal
      ? [
          { label: "裝備等級 (ilvl)", va: a.ilvl || 0, vb: b.ilvl || 0, fa: a.ilvl ? `${a.ilvl}` : "—", fb: b.ilvl ? `${b.ilvl}` : "—", unit: "裝" },
          { label: "有效 HPS", va: a.hps || 0, vb: b.hps || 0, fa: fmtK(a.hps || 0), fb: fmtK(b.hps || 0), unit: "k" },
          { label: "Boss 戰 HPS", va: a.bossHps || 0, vb: b.bossHps || 0, fa: fmtK(a.bossHps || 0), fb: fmtK(b.bossHps || 0), unit: "k" },
          { label: "過量治療率", va: a.overhealPct || 0, vb: b.overhealPct || 0, fa: `${(a.overhealPct || 0).toFixed(1)}%`, fb: `${(b.overhealPct || 0).toFixed(1)}%`, unit: "%", lowerBetter: true },
          { label: "補師輸出 DPS", va: a.overallDps, vb: b.overallDps, fa: fmtK(a.overallDps), fb: fmtK(b.overallDps), unit: "k" },
          { label: "有效戰鬥時間占比", va: a.activePct || 0, vb: b.activePct || 0, fa: `${(a.activePct || 0).toFixed(1)}%`, fb: `${(b.activePct || 0).toFixed(1)}%`, unit: "%" },
          { label: "戰鬥中總 CPM", va: a.activeCpm || 0, vb: b.activeCpm || 0, fa: `${(a.activeCpm || 0).toFixed(1)}/m`, fb: `${(b.activeCpm || 0).toFixed(1)}/m`, unit: "/m" },
          { label: "斷法 / 死亡", va: a.interrupts, vb: b.interrupts, fa: `${a.interrupts} 斷`, fb: `${b.interrupts} 斷`, unit: "次" },
          { label: "陣亡次數", va: a.deaths, vb: b.deaths, fa: `${a.deaths} 次`, fb: `${b.deaths} 次`, unit: "次", lowerBetter: true },
        ]
      : isCmpTank
      ? [
          { label: "裝備等級 (ilvl)", va: a.ilvl || 0, vb: b.ilvl || 0, fa: a.ilvl ? `${a.ilvl}` : "—", fb: b.ilvl ? `${b.ilvl}` : "—", unit: "裝" },
          { label: "全程 DPS", va: a.overallDps, vb: b.overallDps, fa: fmtK(a.overallDps), fb: fmtK(b.overallDps), unit: "k" },
          { label: "自療 HPS", va: a.hps || 0, vb: b.hps || 0, fa: fmtK(a.hps || 0), fb: fmtK(b.hps || 0), unit: "k" },
          { label: "承傷 DTPS", va: a.dtps || 0, vb: b.dtps || 0, fa: fmtK(a.dtps || 0), fb: fmtK(b.dtps || 0), unit: "k", lowerBetter: true },
          { label: "有效戰鬥時間占比", va: a.activePct || 0, vb: b.activePct || 0, fa: `${(a.activePct || 0).toFixed(1)}%`, fb: `${(b.activePct || 0).toFixed(1)}%`, unit: "%" },
          { label: "戰鬥中總 CPM", va: a.activeCpm || 0, vb: b.activeCpm || 0, fa: `${(a.activeCpm || 0).toFixed(1)}/m`, fb: `${(b.activeCpm || 0).toFixed(1)}/m`, unit: "/m" },
          { label: "有效斷法次數", va: a.interrupts, vb: b.interrupts, fa: `${a.interrupts} 次`, fb: `${b.interrupts} 次`, unit: "次" },
          { label: "陣亡次數", va: a.deaths, vb: b.deaths, fa: `${a.deaths} 次`, fb: `${b.deaths} 次`, unit: "次", lowerBetter: true },
        ]
      : [
          { label: "裝備等級 (ilvl)", va: a.ilvl || 0, vb: b.ilvl || 0, fa: a.ilvl ? `${a.ilvl}` : "—", fb: b.ilvl ? `${b.ilvl}` : "—", unit: "裝" },
          { label: "全程 DPS", va: a.overallDps, vb: b.overallDps, fa: fmtK(a.overallDps), fb: fmtK(b.overallDps), unit: "k" },
          { label: "Boss 戰 DPS", va: a.bossDps, vb: b.bossDps, fa: fmtK(a.bossDps), fb: fmtK(b.bossDps), unit: "k" },
          { label: "總傷害量", va: a.totalDmg, vb: b.totalDmg, fa: fmtM(a.totalDmg), fb: fmtM(b.totalDmg), unit: "M" },
          { label: "有效戰鬥時間占比", va: a.activePct || 0, vb: b.activePct || 0, fa: `${(a.activePct || 0).toFixed(1)}%`, fb: `${(b.activePct || 0).toFixed(1)}%`, unit: "%" },
          { label: "戰鬥中總 CPM", va: a.activeCpm || 0, vb: b.activeCpm || 0, fa: `${(a.activeCpm || 0).toFixed(1)}/m`, fb: `${(b.activeCpm || 0).toFixed(1)}/m`, unit: "/m" },
          { label: "全程總 CPM", va: a.wholeCpm || 0, vb: b.wholeCpm || 0, fa: `${(a.wholeCpm || 0).toFixed(1)}/m`, fb: `${(b.wholeCpm || 0).toFixed(1)}/m`, unit: "/m" },
          { label: "有效斷法次數", va: a.interrupts, vb: b.interrupts, fa: `${a.interrupts} 次`, fb: `${b.interrupts} 次`, unit: "次" },
          { label: "陣亡次數", va: a.deaths, vb: b.deaths, fa: `${a.deaths} 次`, fb: `${b.deaths} 次`, unit: "次", lowerBetter: true },
        ];

    const kpiHtml = kpiRows
      .map((row) => {
        const mx = Math.max(row.va, row.vb, 1);
        const wa = Math.max(3, (row.va / mx) * 100);
        const wb = Math.max(3, (row.vb / mx) * 100);
        return `
        <div class="cmp-dual-row">
          <div class="cmp-metric-lbl">${row.label}</div>
          <div class="cmp-dual-bars">
            <div class="cmp-side-a">
              <span class="mono-right" style="color:${colA}">${row.fa}</span>
              <div class="bar-track cmp-track-rev"><div class="bar-fill" style="width:${wa.toFixed(1)}%;background:${colA}"></div></div>
            </div>
            <div class="cmp-side-b">
              <div class="bar-track"><div class="bar-fill" style="width:${wb.toFixed(1)}%;background:${colB}"></div></div>
              <span class="mono-right" style="color:${colB}">${row.fb}</span>
            </div>
          </div>
          <div class="cmp-diff-col">${fmtDiff(row.va, row.vb, row.unit, row.lowerBetter)}</div>
        </div>`;
      })
      .join("");

    // Stats comparison
    const stA = a.stats || {};
    const stB = b.stats || {};
    const statDefs = [
      { k: "crit", label: "致命一擊" },
      { k: "haste", label: "加速" },
      { k: "mastery", label: "精通" },
      { k: "vers", label: "臨機應變" },
      { k: "avoidance", label: "迴避" },
      { k: "leech", label: "汲取" },
    ];
    const maxStatVal = Math.max(...statDefs.flatMap((s) => [stA[s.k] || 0, stB[s.k] || 0]), 1);
    const statsHtml = statDefs
      .map((s) => {
        const va = stA[s.k] || 0;
        const vb = stB[s.k] || 0;
        return `
        <div class="cmp-stat-row">
          <span class="cmp-stat-name">${s.label}</span>
          <div class="cmp-stat-bars">
            <div class="cmp-stat-line"><div class="bar-track"><div class="bar-fill" style="width:${((va / maxStatVal) * 100).toFixed(1)}%;background:${colA}"></div></div><span class="mono-right" style="color:${colA}">${va}</span></div>
            <div class="cmp-stat-line"><div class="bar-track"><div class="bar-fill" style="width:${((vb / maxStatVal) * 100).toFixed(1)}%;background:${colB}"></div></div><span class="mono-right" style="color:${colB}">${vb}</span></div>
          </div>
          <div class="cmp-diff-col">${fmtDiff(va, vb)}</div>
        </div>`;
      })
      .join("");

    // Burst alignment summary
    const burstSummary = (dObj) => {
      const wins = dObj.burstWindows || [];
      const synced = wins.filter((w) => w.paired && w.paired.length > 0).length;
      const pct = wins.length ? Math.round((synced / wins.length) * 100) : 0;
      return { cd: dObj.primaryCd || "—", count: wins.length, synced, pct };
    };
    const bA = burstSummary(a);
    const bB = burstSummary(b);

    // ===== Auto-Diagnosis Coaching Summary =====
    const diagSide = cmpDiagTarget === "AUTO" ? (a.overallDps <= b.overallDps ? "A" : "B") : cmpDiagTarget;
    const meEnt = diagSide === "A" ? entA : entB;
    const refEnt = diagSide === "A" ? entB : entA;
    const me = meEnt.d;
    const ref = refEnt.d;
    const meBurst = diagSide === "A" ? bA : bB;
    const refBurst = diagSide === "A" ? bB : bA;
    const sameSpec = me.specId === ref.specId;

    const strengths = [];
    const improves = [];

    if (meEnt.uid === refEnt.uid) {
      strengths.push("目前玩家 A 與玩家 B 為同一筆紀錄，請切換其中一方以產生差異診斷。");
    } else {
      // 1. Active CPM vs Active Time %
      const actCpmDiff = (me.activeCpm || 0) - (ref.activeCpm || 0);
      const actPctDiff = (me.activePct || 0) - (ref.activePct || 0);
      if (actCpmDiff >= -2.0 && actPctDiff <= -5.0) {
        strengths.push(`戰鬥中手速達 <strong>${(me.activeCpm || 0).toFixed(1)}/m</strong>，幾乎追平 ${ref.player}（${(ref.activeCpm || 0).toFixed(1)}/m），操作節奏沒問題。`);
        improves.push(`全程 CPM 偏低主因是「有效戰鬥時間占比」少了 <strong>${Math.abs(actPctDiff).toFixed(1)}%</strong>（${(me.activePct || 0).toFixed(1)}% vs ${(ref.activePct || 0).toFixed(1)}%），減少跑路/轉場空窗或更緊跟坦克接戰即可拉高全程輸出。`);
      } else if (actCpmDiff < -3.0) {
        improves.push(`戰鬥中總 CPM 落後 <strong>${Math.abs(actCpmDiff).toFixed(1)}/m</strong>（${(me.activeCpm || 0).toFixed(1)} vs ${(ref.activeCpm || 0).toFixed(1)}），交戰時有明顯 GCD 空轉，建議優先把核心循環按滿。`);
      } else if (actCpmDiff > 2.0) {
        strengths.push(`戰鬥中按鍵節奏極積極（<strong>${(me.activeCpm || 0).toFixed(1)}/m</strong>，高於對照 ${ref.player} 的 ${(ref.activeCpm || 0).toFixed(1)}/m），GCD 利用率很緊。`);
      } else {
        strengths.push(`戰鬥中操作節奏穩定（<strong>${(me.activeCpm || 0).toFixed(1)}/m</strong>，有效接戰 ${(me.activePct || 0).toFixed(1)}%）。`);
      }

      // 2. Boss vs Overall DPS
      if (me.overallDps > ref.overallDps) {
        strengths.push(`全程 DPS 領先 <strong>+${fmtK(me.overallDps - ref.overallDps)}</strong>（${fmtK(me.overallDps)} vs ${fmtK(ref.overallDps)}）。`);
      }
      if (me.bossDps >= ref.bossDps * 0.98 && me.bossDps > 0) {
        strengths.push(`Boss 單體輸出亮眼（<strong>${fmtK(me.bossDps)}</strong>，持平或超越對照的 ${fmtK(ref.bossDps)}），王戰單體循環掌握佳。`);
      } else if (me.bossDps < ref.bossDps * 0.86 && ref.bossDps > 0) {
        improves.push(`Boss 單體 DPS 落後 <strong>${fmtK(ref.bossDps - me.bossDps)}</strong>（${fmtK(me.bossDps)} vs ${fmtK(ref.bossDps)}），建議對照 ${ref.player} 的 Boss 爆發起手軸與單體技能占比。`);
      }

      // 3. Same-spec spell CPM gap
      if (sameSpec) {
        const meCastMap = new Map((me.topCasts || []).map((c) => [c.name, c.activeCpm ?? c.cpm]));
        const gaps = (ref.topCasts || [])
          .map((c) => ({ name: c.name, refV: c.activeCpm ?? c.cpm, meV: meCastMap.get(c.name) || 0, diff: (c.activeCpm ?? c.cpm) - (meCastMap.get(c.name) || 0) }))
          .filter((x) => x.diff >= 1.3 && x.refV >= 2.0)
          .sort((x, y) => y.diff - x.diff)
          .slice(0, 3);
        if (gaps.length) {
          const gapTxt = gaps.map((g) => `「${g.name}」少 ${g.diff.toFixed(1)}/m（${g.meV.toFixed(1)} vs ${g.refV.toFixed(1)}）`).join("、");
          improves.push(`同專精核心招式（戰鬥中 CPM）落差：${gapTxt}，可檢查是否有資源溢出或優先順序偏移。`);
        }

        // Same-spec top damage skill difference
        const meDmgMap = new Map((me.breakdown || []).map((x) => [x.name, x.total]));
        const dmgGaps = (ref.breakdown || [])
          .map((x) => ({ name: x.name, refP: x.total, meP: meDmgMap.get(x.name) || 0, diff: x.total - (meDmgMap.get(x.name) || 0) }))
          .filter((x) => x.diff >= 3.0)
          .sort((x, y) => y.diff - x.diff)
          .slice(0, 2);
        if (dmgGaps.length) {
          const dTxt = dmgGaps.map((g) => `「${g.name}」占比 ${g.meP.toFixed(1)}%（對照 ${g.refP.toFixed(1)}%）`).join("、");
          improves.push(`傷害結構差異：${dTxt}，代表該招覆蓋率或爆發增傷覆蓋還有提升空間。`);
        }
      }

      // 4. Burst CD frequency & alignment
      const meDurM = Math.max(1, (me.activeSec || 600) / 60);
      const refDurM = Math.max(1, (ref.activeSec || 600) / 60);
      if (meBurst.count > 0) {
        if (meBurst.pct >= 70 || meBurst.pct >= refBurst.pct) {
          strengths.push(`主爆發「${meBurst.cd}」與飾品／藥水／嗜血同步率達 <strong>${meBurst.pct}%</strong>（${meBurst.synced}/${meBurst.count} 次），大招對齊紀律良好。`);
        } else if (refBurst.pct - meBurst.pct >= 15) {
          improves.push(`主爆發「${meBurst.cd}」資源同步率僅 <strong>${meBurst.pct}%</strong>（對照 ${refBurst.pct}%），建議將主動飾品綁定巨集與主爆發同步開啟。`);
        }
        if (sameSpec && (meBurst.count / meDurM) < (refBurst.count / refDurM) * 0.85) {
          improves.push(`主大招「${meBurst.cd}」開啟頻率偏保守（每分鐘 ${(meBurst.count / meDurM).toFixed(2)} 次 vs 對照 ${(refBurst.count / refDurM).toFixed(2)} 次），小怪波次可更大膽開大減少空轉。`);
        }
      }

      // 5. Survival & Interrupts
      if (me.deaths === 0) {
        strengths.push(`全程 <strong>0 死亡</strong>，高層生存紀律滿分，沒有因倒地損失輸出與爆發軸。`);
      } else if (me.deaths > ref.deaths + 1) {
        improves.push(`本場陣亡 <strong>${me.deaths} 次</strong>（對照 ${ref.deaths} 次），每次倒地約損耗 20–30 秒輸出，建議提早預交減傷保命。`);
      }

      if (me.interrupts >= ref.interrupts && me.interrupts >= 10) {
        strengths.push(`團隊斷法貢獻積極（<strong>${me.interrupts} 次</strong>，對照 ${ref.interrupts} 次）。`);
      } else if (ref.interrupts - me.interrupts >= 6) {
        improves.push(`斷法偏少（<strong>${me.interrupts} 次</strong> vs 對照 ${ref.interrupts} 次），多斷法除了減壓，部分職業還能順便賺取額外資源。`);
      }

      // 6. Item level & same-spec gear stat note
      if (me.ilvl && ref.ilvl) {
        const ilvlDiff = me.ilvl - ref.ilvl;
        if (ilvlDiff <= -2.5) {
          improves.push(`裝備等級差距：目前 <strong>${me.ilvl}</strong> 裝等（比 ${ref.player} 的 ${ref.ilvl} 低 ${Math.abs(ilvlDiff).toFixed(1)} 裝等），部分基礎 DPS 落差來自裝備強度，時間點與裝等提升後差距會縮小。`);
        } else if (ilvlDiff >= 2.5) {
          strengths.push(`裝備等級優勢：目前 <strong>${me.ilvl}</strong> 裝等（高於 ${ref.player} 的 ${ref.ilvl}，+${ilvlDiff.toFixed(1)} 裝等）。`);
        }
      }
      if (sameSpec) {
        const sMe = me.stats || {};
        const sRef = ref.stats || {};
        const statNotes = [
          { k: "crit", l: "致命" },
          { k: "haste", l: "加速" },
          { k: "mastery", l: "精通" },
          { k: "vers", l: "臨機" },
        ]
          .map((x) => ({ l: x.l, diff: (sMe[x.k] || 0) - (sRef[x.k] || 0) }))
          .filter((x) => Math.abs(x.diff) >= 180)
          .sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff))
          .slice(0, 2);
        if (statNotes.length) {
          const stTxt = statNotes.map((x) => `${x.l} ${x.diff > 0 ? "+" : ""}${x.diff}`).join("、");
          improves.push(`配裝屬性差異參考：相較 ${ref.player}（${stTxt}），部分 CPM 與均傷差距也與綠字配比有關。`);
        }
      }
    }

    if (!strengths.length) strengths.push("各項基礎數據表現平穩，可搭配下方明細進一步觀察細節。");
    if (!improves.length) improves.push("核心指標全面領先或持平對照對象，維持目前節奏即可！");

    const diagHtml = `
      <div class="panel cmp-diag-panel" style="margin-bottom:18px">
        <div class="panel-header">
          <div>
            <h3>自動實戰診斷總結：<span style="color:${me.color}">${me.player}</span>（對照 ${ref.player}）</h3>
            <div class="cmp-diag-sub">${sameSpec ? "同專精深度比對模式（含招式 CPM 與傷害結構差異）" : "跨專精綜合比對模式（著重戰鬥效率、爆發同步與生存紀律）"}</div>
          </div>
          <div class="pill-toggle" id="cmp-diag-toggle">
            <button type="button" data-side="A" class="${diagSide === "A" ? "active" : ""}">診斷 A（${a.player}）</button>
            <button type="button" data-side="B" class="${diagSide === "B" ? "active" : ""}">診斷 B（${b.player}）</button>
          </div>
        </div>
        <div class="cmp-diag-grid">
          <div class="cmp-diag-box is-good">
            <div class="cmp-diag-head">✅ 優點與亮點</div>
            <ul>${strengths.map((s) => `<li>${s}</li>`).join("")}</ul>
          </div>
          <div class="cmp-diag-box is-warn">
            <div class="cmp-diag-head">🔧 優先改善建議</div>
            <ul>${improves.map((s) => `<li>${s}</li>`).join("")}</ul>
          </div>
        </div>
      </div>`;

    // Merged Spell CPM comparison
    const castMap = new Map();
    (a.topCasts || []).forEach((c) => {
      castMap.set(c.name, { name: c.name, aVal: c[cmpCpmMode] ?? c.cpm, aCnt: c.count, bVal: 0, bCnt: 0 });
    });
    (b.topCasts || []).forEach((c) => {
      if (!castMap.has(c.name)) castMap.set(c.name, { name: c.name, aVal: 0, aCnt: 0, bVal: c[cmpCpmMode] ?? c.cpm, bCnt: c.count });
      else {
        const o = castMap.get(c.name);
        o.bVal = c[cmpCpmMode] ?? c.cpm;
        o.bCnt = c.count;
      }
    });
    const mergedCasts = Array.from(castMap.values())
      .sort((x, y) => Math.max(y.aVal, y.bVal) - Math.max(x.aVal, x.bVal))
      .slice(0, 14);
    const maxCpm = Math.max(...mergedCasts.flatMap((c) => [c.aVal, c.bVal]), 1);

    const cpmHtml = mergedCasts
      .map((c) => {
        const wa = c.aVal > 0 ? Math.max(3, (c.aVal / maxCpm) * 100) : 0;
        const wb = c.bVal > 0 ? Math.max(3, (c.bVal / maxCpm) * 100) : 0;
        return `
        <div class="cmp-skill-row">
          <div class="cmp-skill-name" title="${c.name}">${c.name}</div>
          <div class="cmp-stat-bars">
            <div class="cmp-stat-line"><div class="bar-track"><div class="bar-fill" style="width:${wa.toFixed(1)}%;background:${colA}"></div></div><span class="mono-right" style="color:${colA}">${c.aVal.toFixed(1)}/m</span></div>
            <div class="cmp-stat-line"><div class="bar-track"><div class="bar-fill" style="width:${wb.toFixed(1)}%;background:${colB}"></div></div><span class="mono-right" style="color:${colB}">${c.bVal.toFixed(1)}/m</span></div>
          </div>
          <div class="cmp-diff-col">${fmtDiff(c.aVal, c.bVal, "/m")}</div>
        </div>`;
      })
      .join("");

    // Merged Damage (or Healing for Healer) Breakdown comparison
    const listA = isCmpHeal ? (a.healBreakdown || []) : (a.breakdown || []);
    const listB = isCmpHeal ? (b.healBreakdown || []) : (b.breakdown || []);
    const dmgMap = new Map();
    listA.forEach((item) => {
      dmgMap.set(item.name, { name: item.name, aPct: item[cmpDmgMode] || 0, aAvg: item.avg || 0, bPct: 0, bAvg: 0 });
    });
    listB.forEach((item) => {
      if (!dmgMap.has(item.name)) dmgMap.set(item.name, { name: item.name, aPct: 0, aAvg: 0, bPct: item[cmpDmgMode] || 0, bAvg: item.avg || 0 });
      else {
        const o = dmgMap.get(item.name);
        o.bPct = item[cmpDmgMode] || 0;
        o.bAvg = item.avg || 0;
      }
    });
    const mergedDmg = Array.from(dmgMap.values())
      .sort((x, y) => Math.max(y.aPct, y.bPct) - Math.max(x.aPct, x.bPct))
      .slice(0, 12);
    const maxDmgPct = Math.max(...mergedDmg.flatMap((x) => [x.aPct, x.bPct]), 1);

    const dmgHtml = mergedDmg
      .map((item) => {
        const wa = item.aPct > 0 ? Math.max(3, (item.aPct / maxDmgPct) * 100) : 0;
        const wb = item.bPct > 0 ? Math.max(3, (item.bPct / maxDmgPct) * 100) : 0;
        return `
        <div class="cmp-skill-row">
          <div class="cmp-skill-name" title="${item.name}">${item.name}</div>
          <div class="cmp-stat-bars">
            <div class="cmp-stat-line"><div class="bar-track"><div class="bar-fill" style="width:${wa.toFixed(1)}%;background:${colA}"></div></div><span class="mono-right" style="color:${colA}">${item.aPct.toFixed(1)}%</span></div>
            <div class="cmp-stat-line"><div class="bar-track"><div class="bar-fill" style="width:${wb.toFixed(1)}%;background:${colB}"></div></div><span class="mono-right" style="color:${colB}">${item.bPct.toFixed(1)}%</span></div>
          </div>
          <div class="cmp-diff-col">${fmtDiff(item.aPct, item.bPct, "%")}</div>
        </div>`;
      })
      .join("");

    renderQuickMatch();

    body.innerHTML = `
      <div class="cmp-vs-header">
        <div class="cmp-vs-card" style="--side-col:${colA}">
          <div class="cmp-vs-card-top">
            <div class="cmp-vs-badge">玩家 A（藍 · 基準）</div>
            <button type="button" class="cmp-change-btn" data-pick="A">🔍 更換玩家 A</button>
          </div>
          <div class="cmp-vs-name-row">
            <div class="cmp-vs-name" style="color:${a.color}">${a.player}</div>
            <div class="cmp-vs-metric" style="color:${colA}">${cmpMetricText(entA)}</div>
          </div>
          <div class="cmp-vs-meta">${a.classZh} · ${a.heroTalent}${a.ilvl ? ` · 裝等 ${a.ilvl}` : ""}</div>
          <div class="cmp-vs-run">${cmpRunLabel(entA.run)}（${entA.run.clearTime}）· ${entA.run.date}</div>
          <div class="cmp-vs-footer">
            <button type="button" class="cmp-jump-btn" data-run="${entA.runId}" data-dps="${entA.dpsKey}">進此場拆解 ↗</button>
          </div>
        </div>
        <div class="cmp-vs-center">
          <div class="cmp-vs-divider">VS</div>
          <button type="button" id="cmp-swap-btn" class="cmp-swap-btn" title="對調 A 與 B">⇄ 對調</button>
        </div>
        <div class="cmp-vs-card" style="--side-col:${colB}">
          <div class="cmp-vs-card-top">
            <div class="cmp-vs-badge">玩家 B（橘 · 對照）</div>
            <button type="button" class="cmp-change-btn" data-pick="B">🔍 更換玩家 B</button>
          </div>
          <div class="cmp-vs-name-row">
            <div class="cmp-vs-name" style="color:${b.color}">${b.player}</div>
            <div class="cmp-vs-metric" style="color:${colB}">${cmpMetricText(entB)}</div>
          </div>
          <div class="cmp-vs-meta">${b.classZh} · ${b.heroTalent}${b.ilvl ? ` · 裝等 ${b.ilvl}` : ""}</div>
          <div class="cmp-vs-run">${cmpRunLabel(entB.run)}（${entB.run.clearTime}）· ${entB.run.date}</div>
          <div class="cmp-vs-footer">
            <button type="button" class="cmp-jump-btn" data-run="${entB.runId}" data-dps="${entB.dpsKey}">進此場拆解 ↗</button>
          </div>
        </div>
      </div>

      ${diagHtml}

      <div class="panel" style="margin-bottom:18px">
        <div class="panel-header">
          <h3>核心戰績與戰鬥效率對比</h3>
          <span class="badge-muted">差值以 A 相對於 B 計算</span>
        </div>
        <div class="cmp-dual-list">${kpiHtml}</div>
      </div>

      <div class="two-col-grid" style="margin-bottom:18px">
        <div class="panel">
          <div class="panel-header">
            <h3>招式施放頻率（CPM）對比</h3>
            <div class="pill-toggle" id="cmp-cpm-toggle">
              <button type="button" data-mode="activeCpm" class="${cmpCpmMode === "activeCpm" ? "active" : ""}">戰鬥中 CPM</button>
              <button type="button" data-mode="cpm" class="${cmpCpmMode === "cpm" ? "active" : ""}">全程 CPM</button>
            </div>
          </div>
          <div class="cmp-skill-list">${cpmHtml}</div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h3>${isCmpHeal ? "治療占比明細對比" : "傷害占比明細對比"}</h3>
            <div class="pill-toggle" id="cmp-dmg-toggle">
              <button type="button" data-mode="total" class="${cmpDmgMode === "total" ? "active" : ""}">全程</button>
              <button type="button" data-mode="boss" class="${cmpDmgMode === "boss" ? "active" : ""}">Boss</button>
              <button type="button" data-mode="trash" class="${cmpDmgMode === "trash" ? "active" : ""}">小怪</button>
            </div>
          </div>
          <div class="cmp-skill-list">${dmgHtml}</div>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="panel">
          <div class="panel-header">
            <h3>副屬性與第三屬性配裝對比</h3>
            <span class="badge-muted">點數比較</span>
          </div>
          <div class="cmp-skill-list">${statsHtml}</div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h3>主爆發窗口與同步率對比</h3>
            <span class="badge-muted">飾品 / 藥水 / 嗜血對齊</span>
          </div>
          <div class="cmp-burst-grid">
            <div class="cmp-burst-card" style="border-left:3px solid ${colA}">
              <div class="cmp-burst-who" style="color:${colA}">${a.player} · ${bA.cd}</div>
              <div class="cmp-burst-num">${bA.count} 次爆發</div>
              <div class="cmp-burst-sub">有同步資源：${bA.synced} 次（${bA.pct}%）</div>
            </div>
            <div class="cmp-burst-card" style="border-left:3px solid ${colB}">
              <div class="cmp-burst-who" style="color:${colB}">${b.player} · ${bB.cd}</div>
              <div class="cmp-burst-num">${bB.count} 次爆發</div>
              <div class="cmp-burst-sub">有同步資源：${bB.synced} 次（${bB.pct}%）</div>
            </div>
          </div>
        </div>
      </div>`;

    body.querySelectorAll(".cmp-change-btn").forEach((btn) => {
      btn.addEventListener("click", () => openCompareModal(btn.dataset.pick));
    });
    const swapBtn = document.getElementById("cmp-swap-btn");
    if (swapBtn) {
      swapBtn.addEventListener("click", () => {
        const tmp = cmpUidA;
        cmpUidA = cmpUidB;
        cmpUidB = tmp;
        cmpDiagTarget = "AUTO";
        renderCompare();
      });
    }
    body.querySelectorAll(".cmp-jump-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        history.replaceState(null, "", `#run=${btn.dataset.run}&dps=${btn.dataset.dps}`);
        selectRun(btn.dataset.run, btn.dataset.dps, "spec-deep-dive");
      });
    });
    body.querySelectorAll("#cmp-diag-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        cmpDiagTarget = btn.dataset.side;
        renderCompare();
      });
    });
    body.querySelectorAll("#cmp-cpm-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        cmpCpmMode = btn.dataset.mode;
        renderCompare();
      });
    });
    body.querySelectorAll("#cmp-dmg-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        cmpDmgMode = btn.dataset.mode;
        renderCompare();
      });
    });
  }

  let cmpInitialized = false;
  function bindCompareOnce() {
    if (cmpInitialized) return;
    cmpInitialized = true;
    const modal = document.getElementById("cmp-picker-modal");
    const closeBtn = document.getElementById("cmp-modal-close");
    const searchInput = document.getElementById("cmp-modal-search");
    const clearBtn = document.getElementById("cmp-modal-search-clear");
    const specSel = document.getElementById("cmp-modal-spec");
    const dungSel = document.getElementById("cmp-modal-dungeon");
    const sortSel = document.getElementById("cmp-modal-sort");

    if (closeBtn) closeBtn.addEventListener("click", closeCompareModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeCompareModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && cmpModalSide) closeCompareModal();
    });
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        cmpModalQuery = searchInput.value;
        renderCompareModal();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        cmpModalQuery = "";
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        renderCompareModal();
      });
    }
    if (specSel) {
      specSel.addEventListener("change", () => {
        cmpModalSpec = specSel.value;
        renderCompareModal();
      });
    }
    if (dungSel) {
      dungSel.addEventListener("change", () => {
        cmpModalDungeon = dungSel.value;
        renderCompareModal();
      });
    }
    if (sortSel) {
      sortSel.addEventListener("change", () => {
        cmpModalSort = sortSel.value;
        renderCompareModal();
      });
    }
    document.querySelectorAll("#cmp-modal-view-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        cmpModalView = btn.dataset.view;
        document.querySelectorAll("#cmp-modal-view-toggle button").forEach((b) => b.classList.toggle("active", b === btn));
        renderCompareModal();
      });
    });
  }

  function updateModeHeaderUI() {
    const isRaid = activeMode === "raid";
    const dbCur = getDb();
    document.querySelectorAll("[data-mode-switch]").forEach((el) => {
      el.classList.toggle("active", el.dataset.modeSwitch === activeMode);
    });
    const mSub = document.getElementById("entry-mplus-sub");
    const rSub = document.getElementById("entry-raid-sub");
    if (mSub) mSub.textContent = `${mplusDb.runs.length} 場 +12～+18 · ${mplusDb.hallOfFame.length} 輸出 / ${(mplusDb.tankHallOfFame || []).length} 坦 / ${(mplusDb.healHallOfFame || []).length} 補專精`;
    if (rSub && raidDb) rSub.textContent = `${raidDb.runs.length} 隻英雄團本王戰 · ${raidDb.hallOfFame.length} 輸出 / ${(raidDb.tankHallOfFame || []).length} 坦 / ${(raidDb.healHallOfFame || []).length} 補專精`;

    const tag = document.getElementById("hero-tag");
    const mainT = document.getElementById("hero-main-title");
    const subT = document.getElementById("hero-sub-title");
    if (tag) {
      tag.textContent = isRaid
        ? `Midnight 12.0 英雄團本 Combat Log 教材庫 · ${dbCur.runs.length} 隻團本王戰 · ${dbCur.hallOfFame.length} 大輸出專精`
        : `Midnight 12.0 真實 Combat Log 教材庫 · ${dbCur.runs.length} 場 +12～+18 實戰紀錄 · 7 大副本 · ${dbCur.hallOfFame.length} 大專精`;
    }
    if (mainT) mainT.textContent = isRaid ? "英雄團本實戰庫" : "全副本大秘境實戰庫";
    if (subT) subT.textContent = isRaid ? "依團本王戰深度拆解輸出、坦克與治療表現" : "依副本深度探討循環、占比與 2D 站位";
  }

  function switchMode(mode) {
    if (mode === "raid" && (!raidDb || !raidDb.runs || !raidDb.runs.length)) return;
    stopPlay();
    activeMode = mode;
    const dbCur = getDb();
    activeRunId = dbCur.runs[0].id;
    activeHubFilter = mode === "raid" ? "ALL" : "16+";
    activeRoleTab = "dps";
    activeDpsKey = "dps0";
    activeTankKey = "tank0";
    activeHealKey = "heal0";
    activeBreakdownKind = "dmg";
    activeBurstIdx = null;
    activeBossIdx = 0;
    hofRoleTab = "dps";
    cmpRoleTab = "dps";
    cmpSpecFilter = "ALL";
    cmpUidA = null;
    cmpUidB = null;
    cmpDiagTarget = "AUTO";
    rebuildCompareEntries();
    updateModeHeaderUI();
    renderDungeonHub();
    renderActiveRun();
    renderHallOfFame();
    initCompare();
    renderPrinciples();
  }

  document.querySelectorAll("[data-mode-switch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.modeSwitch !== activeMode) {
        switchMode(btn.dataset.modeSwitch);
      }
    });
  });

  bindCompareOnce();
  updateModeHeaderUI();
  renderDungeonHub();
  renderActiveRun();
  renderHallOfFame();
  initCompare();
  renderPrinciples();
})();
