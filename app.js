(function () {
  const data = window.WOW_STUDY_DATA;
  if (!data) return;

  let activeSpecKey = data.specs[0].key;
  let activeDmgMode = "total"; // total | boss | trash
  let activeRotMode = "st";    // st | aoe

  const fmtNum = (n) => Math.round(n).toLocaleString("zh-TW");
  const fmtM = (n) => (n / 1e6).toFixed(1) + "M";
  const fmtK = (n) => (n / 1e3).toFixed(1) + "k";

  function loadChecks() {
    try {
      return JSON.parse(localStorage.getItem("wow_study_checks_v1") || "{}");
    } catch {
      return {};
    }
  }

  function saveChecks(obj) {
    try {
      localStorage.setItem("wow_study_checks_v1", JSON.stringify(obj));
    } catch {}
  }

  function renderHeroMeta() {
    const r = data.run;
    const items = [
      { label: "通關時間", val: r.clearTime },
      { label: "剩餘時間", val: r.timeRemaining, cls: "ok" },
      { label: "單場分數", val: r.score.toFixed(1) },
      { label: "王戰總時長", val: `${Math.floor(r.bossDurationSec / 60)}m ${Math.round(r.bossDurationSec % 60)}s` },
      { label: "記錄日期", val: r.date.split(" ")[0] }
    ];
    document.getElementById("run-meta-grid").innerHTML = items
      .map(
        (it) => `
      <div class="meta-item">
        <div class="meta-label">${it.label}</div>
        <div class="meta-val ${it.cls || ""}">${it.val}</div>
      </div>`
      )
      .join("");
  }

  function renderOverviewCards() {
    const container = document.getElementById("overview-dps-cards");
    container.innerHTML = data.specs
      .map(
        (s) => `
      <article class="dps-card" style="--spec-color:${s.color}" data-spec="${s.key}">
        <div class="dps-card-top">
          <div>
            <div class="dps-player">${s.player}</div>
            <div class="dps-spec-label">${s.classZh} · ${s.heroTalent.split(" ")[0]}</div>
          </div>
          <div class="dps-big">
            <div class="dps-big-num">${fmtK(s.overallDps)}</div>
            <div class="dps-big-sub">總傷 ${fmtM(s.totalDmg)}</div>
          </div>
        </div>
        <div class="dps-mini-stats">
          <div><span>Boss DPS</span><strong>${fmtK(s.bossDps)}</strong></div>
          <div><span>王 / 小怪</span><strong>${s.bossPct}% / ${s.trashPct}%</strong></div>
          <div><span>斷法 / 死亡</span><strong>${s.interrupts} / ${s.deaths}</strong></div>
        </div>
      </article>`
      )
      .join("");

    container.querySelectorAll(".dps-card").forEach((card) => {
      card.addEventListener("click", () => {
        activeSpecKey = card.dataset.spec;
        renderSpecTabs();
        renderSpecContent();
        document.getElementById("spec-deep-dive").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function renderBossCompare() {
    const maxDps = Math.max(
      ...data.run.bosses.flatMap((b) => Object.values(b.dps))
    );
    const specMap = Object.fromEntries(data.specs.map((s) => [s.key, s]));
    const html = data.run.bosses
      .map((b) => {
        const bars = ["ret", "arcane", "shadow"]
          .map((k) => {
            const s = specMap[k];
            const val = b.dps[k];
            const pct = Math.max(6, (val / maxDps) * 100);
            return `
            <div class="boss-bar-line">
              <span style="color:${s.color};font-weight:700">${s.player}</span>
              <div class="bar-track">
                <div class="bar-fill" style="width:${pct.toFixed(1)}%;background:${s.color}"></div>
              </div>
              <span class="mono-right">${fmtK(val)}</span>
            </div>`;
          })
          .join("");
        return `
        <div class="boss-row">
          <div class="boss-row-head">
            <div>${b.short} · ${b.name}</div>
            <span>${b.dur.toFixed(0)}s</span>
          </div>
          <div class="boss-bars">${bars}</div>
        </div>`;
      })
      .join("");
    document.getElementById("boss-compare-chart").innerHTML = html;
  }

  function renderLustAndPI() {
    const lustHtml = data.run.bloodlustTimes
      .map(
        (l) => `
      <div class="timeline-item">
        <span class="time-pill">${l.time}</span>
        <div><strong>時間扭曲（嗜血）</strong> — ${l.label}</div>
      </div>`
      )
      .join("");

    const pi = data.run.piSummary;
    document.getElementById("lust-pi-panel").innerHTML = `
      <div class="timeline-list">${lustHtml}</div>
      <div class="pi-box">
        <strong>注入能量（PI）動態分配：共 ${pi.total} 次</strong><br/>
        給秘法法師 <strong>${pi.toArcane} 次</strong> · 給懲戒聖騎士 <strong>${pi.toRet} 次</strong><br/>
        <span style="color:#b8c0d0;font-size:12.8px">${pi.note}</span>
      </div>`;
  }

  function renderSpecTabs() {
    const tabsEl = document.getElementById("spec-tabs");
    tabsEl.innerHTML = data.specs
      .map(
        (s) => `
      <button
        type="button"
        class="spec-tab-btn ${s.key === activeSpecKey ? "active" : ""}"
        style="--tab-color:${s.color};--tab-bg:${s.accentBg}"
        data-spec="${s.key}"
        role="tab"
        aria-selected="${s.key === activeSpecKey}"
      >
        <span class="tab-dot"></span>
        <span>${s.player} · ${s.classZh}</span>
      </button>`
      )
      .join("");

    tabsEl.querySelectorAll(".spec-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSpecKey = btn.dataset.spec;
        renderSpecTabs();
        renderSpecContent();
      });
    });
  }

  function renderSpecContent() {
    const s = data.specs.find((x) => x.key === activeSpecKey);
    const maxStat = Math.max(s.stats.crit, s.stats.haste, s.stats.mastery, s.stats.vers);
    const statList = [
      { label: "全能", val: s.stats.vers, col: "#4ade80" },
      { label: "加速", val: s.stats.haste, col: "#3fc7eb" },
      { label: "致命", val: s.stats.crit, col: "#fbbf24" },
      { label: "精通", val: s.stats.mastery, col: "#a374ff" }
    ];

    const sortedDmg = [...s.damageBreakdown].sort(
      (a, b) => b[activeDmgMode] - a[activeDmgMode]
    );
    const maxDmgPct = Math.max(...sortedDmg.map((d) => d[activeDmgMode]), 1);

    const rot = s.rotations[activeRotMode];
    const checks = loadChecks();

    const html = `
      <div class="spec-hero" style="--spec-color:${s.color}">
        <div>
          <h3>${s.player} — ${s.classZh}</h3>
          <div class="spec-hero-sub">${s.heroTalent} · 裝等 ${s.ilvl} · M+ 分數 ${s.score} · ${s.realm}</div>
          <p class="spec-summary-text">${s.summary}</p>
        </div>
        <div>
          <div class="stat-bars">
            ${statList
              .map(
                (st) => `
              <div class="stat-row">
                <span>${st.label}</span>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${((st.val / maxStat) * 100).toFixed(1)}%;background:${st.col}"></div>
                </div>
                <span class="mono-right">${st.val}</span>
              </div>`
              )
              .join("")}
          </div>
          <div class="stat-note">${s.statNote}</div>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="panel">
          <div class="panel-header">
            <h3>傷害占比明細</h3>
            <div class="pill-toggle" id="dmg-mode-toggle">
              <button type="button" data-mode="total" class="${activeDmgMode === "total" ? "active" : ""}">全程</button>
              <button type="button" data-mode="boss" class="${activeDmgMode === "boss" ? "active" : ""}">Boss 單體</button>
              <button type="button" data-mode="trash" class="${activeDmgMode === "trash" ? "active" : ""}">小怪 AoE</button>
            </div>
          </div>
          <div class="dmg-table">
            ${sortedDmg
              .map((d) => {
                const val = d[activeDmgMode];
                const width = Math.max(3, (val / maxDmgPct) * 100);
                return `
                <div class="dmg-row">
                  <div class="dmg-name" title="${d.name}">${d.name}</div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${width.toFixed(1)}%;background:${s.color}"></div>
                  </div>
                  <div class="dmg-pct">${val.toFixed(1)}%</div>
                  <div class="dmg-extra">爆擊 ${d.crit.toFixed(0)}% · 均 ${fmtK(d.avg)}</div>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h3>爆發軸與冷卻對齊</h3>
            <span class="badge-muted">藥水：${s.potionName} × ${s.potions}</span>
          </div>
          <div class="cd-list">
            ${s.cdAlignment
              .map(
                (c) => `
              <div class="cd-item">
                <div class="cd-item-top">
                  <span class="cd-name">${c.name}（${c.casts} 次）</span>
                  <span class="cd-ratio">${c.ratio}</span>
                </div>
                <div class="cd-note">${c.note}</div>
              </div>`
              )
              .join("")}
          </div>

          <div class="panel-header" style="margin-top:6px;margin-bottom:10px">
            <h3 style="font-size:15px">關鍵 Buff 覆蓋率</h3>
          </div>
          <div class="buff-grid">
            ${s.buffUptimes
              .map(
                (b) => `
              <div class="buff-chip">
                <span>${b.name}</span>
                <strong>${b.pct.toFixed(1)}%</strong>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="panel rotation-panel">
        <div class="panel-header">
          <h3>${rot.title}</h3>
          <div class="pill-toggle" id="rot-mode-toggle">
            <button type="button" data-rot="st" class="${activeRotMode === "st" ? "active" : ""}">單體王戰起手</button>
            <button type="button" data-rot="aoe" class="${activeRotMode === "aoe" ? "active" : ""}">大波小怪 AoE</button>
          </div>
        </div>

        <div class="cast-flow">
          ${rot.steps
            .map(
              (st, idx) => `
            <div class="cast-step ${st.type}">
              <span class="cast-time">${st.t}</span>
              <span class="cast-skill">${st.skill}</span>
            </div>
            ${idx < rot.steps.length - 1 ? '<span class="cast-arrow">→</span>' : ""}`
            )
            .join("")}
        </div>

        <ul class="tips-list">
          ${rot.tips.map((t) => `<li>${t}</li>`).join("")}
        </ul>

        <div class="panel-header" style="margin-bottom:10px">
          <h3 style="font-size:15.5px">自我練習檢核清單（會自動儲存在瀏覽器）</h3>
        </div>
        <div class="checklist">
          ${s.checklist
            .map((item, idx) => {
              const cid = `${s.key}_${idx}`;
              const isDone = !!checks[cid];
              return `
              <label class="check-item ${isDone ? "done" : ""}">
                <input type="checkbox" data-cid="${cid}" ${isDone ? "checked" : ""} />
                <span>${item}</span>
              </label>`;
            })
            .join("")}
        </div>
      </div>
    `;

    const contentEl = document.getElementById("spec-content");
    contentEl.innerHTML = html;

    contentEl.querySelectorAll("#dmg-mode-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDmgMode = btn.dataset.mode;
        renderSpecContent();
      });
    });

    contentEl.querySelectorAll("#rot-mode-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeRotMode = btn.dataset.rot;
        renderSpecContent();
      });
    });

    contentEl.querySelectorAll(".check-item input").forEach((cb) => {
      cb.addEventListener("change", () => {
        const cur = loadChecks();
        cur[cb.dataset.cid] = cb.checked;
        saveChecks(cur);
        cb.closest(".check-item").classList.toggle("done", cb.checked);
      });
    });
  }

  function renderPrinciples() {
    document.getElementById("principles-grid").innerHTML = data.corePrinciples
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

  renderHeroMeta();
  renderOverviewCards();
  renderBossCompare();
  renderLustAndPI();
  renderSpecTabs();
  renderSpecContent();
  renderPrinciples();
})();
