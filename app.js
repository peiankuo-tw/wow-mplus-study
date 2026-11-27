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

  // ===== Boss 2D Positioning Analysis =====
  const posData = window.WOW_POSITIONS_DATA;
  if (posData && posData.bosses && posData.bosses.length) {
    let activeBossIdx = 1; // Default to Boss 2 (classic melee vs ranged split!)
    let showAllMode = true;
    let currentTimeSec = 0;
    let playTimer = null;
    const visibleEnts = { dk: true, monk: true, ret: true, arcane: true, shadow: true, boss: true };

    const bossTabsEl = document.getElementById("pos-boss-tabs");
    const svgEl = document.getElementById("pos-svg");
    const scrubber = document.getElementById("pos-scrubber");
    const secText = document.getElementById("pos-sec-text");
    const timeLabel = document.getElementById("pos-time-label");
    const playBtn = document.getElementById("pos-play-btn");
    const allBtn = document.getElementById("pos-all-btn");

    function stopPlay() {
      if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
        playBtn.textContent = "▶ 播放走位";
      }
    }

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
      const shortNames = ["一王", "二王", "三王", "尾王"];
      bossTabsEl.innerHTML = posData.bosses
        .map(
          (b, idx) => `
        <button type="button" class="spec-tab-btn ${idx === activeBossIdx ? "active" : ""}"
          style="--tab-color:#e2b765;--tab-bg:rgba(226,183,101,0.14)" data-bidx="${idx}">
          <span>${shortNames[idx] || "Boss"} · ${b.name} (${Math.round(b.dur)}s)</span>
        </button>`
        )
        .join("");
      bossTabsEl.querySelectorAll("button").forEach((btn) => {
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
      const order = ["boss", "dk", "monk", "ret", "arcane", "shadow"];
      document.getElementById("pos-legend").innerHTML = order
        .map((k) => {
          const e = posData.entities[k];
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
      const b = posData.bosses[activeBossIdx];
      const [minX, maxX, minY, maxY] = b.bounds;
      const W = 600, H = 440, PAD = 42;
      const spanX = Math.max(10, maxX - minX);
      const spanY = Math.max(10, maxY - minY);
      const scale = Math.min((W - PAD * 2) / spanX, (H - PAD * 2) / spanY);
      const offX = (W - spanX * scale) / 2;
      const offY = (H - spanY * scale) / 2;

      const toX = (x) => offX + (x - minX) * scale;
      const toY = (y) => H - (offY + (y - minY) * scale);

      let parts = [];

      // Subtle 10-yard grid
      const gridStepPx = 10 * scale;
      if (gridStepPx >= 18) {
        for (let gx = offX % gridStepPx; gx < W; gx += gridStepPx) {
          parts.push(`<line x1="${gx.toFixed(1)}" y1="0" x2="${gx.toFixed(1)}" y2="${H}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>`);
        }
        for (let gy = offY % gridStepPx; gy < H; gy += gridStepPx) {
          parts.push(`<line x1="0" y1="${gy.toFixed(1)}" x2="${W}" y2="${gy.toFixed(1)}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>`);
        }
      }

      // Scale bar (10 yards)
      const barPx = 10 * scale;
      parts.push(`<line x1="18" y1="${H - 18}" x2="${(18 + barPx).toFixed(1)}" y2="${H - 18}" stroke="#e2b765" stroke-width="2"/>`);
      parts.push(`<text x="${(24 + barPx).toFixed(1)}" y="${H - 14}" fill="#98a2b3" font-size="11" font-family="JetBrains Mono, monospace">10 碼</text>`);

      const drawOrder = ["dk", "monk", "ret", "arcane", "shadow", "boss"];
      drawOrder.forEach((k) => {
        if (!visibleEnts[k]) return;
        const track = b.tracks[k];
        if (!track || !track.length) return;
        const e = posData.entities[k];

        if (showAllMode) {
          const ptsStr = track.map((p) => `${toX(p[1]).toFixed(1)},${toY(p[2]).toFixed(1)}`).join(" ");
          parts.push(`<polyline fill="none" stroke="${e.color}" stroke-opacity="${k === "boss" ? 0.55 : 0.35}" stroke-width="${k === "boss" ? 2.5 : 1.6}" ${k === "boss" ? 'stroke-dasharray="5 4"' : ""} points="${ptsStr}"/>`);
          track.forEach((p, idx) => {
            const cx = toX(p[1]).toFixed(1);
            const cy = toY(p[2]).toFixed(1);
            const isEnd = idx === track.length - 1;
            if (k === "boss") {
              if (idx === 0 || isEnd || idx % 5 === 0) {
                parts.push(`<circle cx="${cx}" cy="${cy}" r="${isEnd ? 6 : 3.2}" fill="${e.color}" fill-opacity="${isEnd ? 0.95 : 0.55}" stroke="#0b0e14" stroke-width="1"/>`);
              }
            } else {
              parts.push(`<circle cx="${cx}" cy="${cy}" r="${isEnd ? 5 : 2.6}" fill="${e.color}" fill-opacity="${isEnd ? 0.95 : 0.6}"/>`);
            }
          });
          // Label centroid
          const avgX = track.reduce((s, p) => s + p[1], 0) / track.length;
          const avgY = track.reduce((s, p) => s + p[2], 0) / track.length;
          parts.push(`<text x="${(toX(avgX) + 7).toFixed(1)}" y="${(toY(avgY) - 6).toFixed(1)}" fill="${e.color}" font-size="11.5" font-weight="700" stroke="#0b0e14" stroke-width="3" paint-order="stroke">${e.name}</text>`);
        } else {
          // Time-sliced trail (last 20s) + current marker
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
      const b = posData.bosses[activeBossIdx];
      document.getElementById("pos-map-title").textContent = `${b.name} — 真實 2D 站位分布`;
      scrubber.max = Math.floor(b.dur);
      scrubber.value = showAllMode ? 0 : currentTimeSec;

      const order = ["ret", "arcane", "shadow", "dk", "monk"];
      const rows = order
        .map((k) => {
          const e = posData.entities[k];
          const m = b.metrics[k];
          if (!m) return "";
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

      document.getElementById("pos-tips-list").innerHTML = b.tips.map((t) => `<li>${t}</li>`).join("");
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
      const b = posData.bosses[activeBossIdx];
      if (showAllMode || currentTimeSec >= Math.floor(b.dur)) {
        currentTimeSec = 0;
      }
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

    renderBossTabs();
    renderPositioning();
  }

  // ===== Standout Hall of Fame (6 Additional Specs from Saved Logs) =====
  const standouts = window.WOW_STANDOUTS_DATA;
  if (standouts && standouts.length) {
    let activeStandoutKey = standouts[0].key;
    let standoutDmgMode = "total";

    const gridEl = document.getElementById("standouts-grid");
    const detailEl = document.getElementById("standout-detail");

    function renderStandoutsGrid() {
      gridEl.innerHTML = standouts
        .map(
          (s) => `
        <article class="standout-card ${s.key === activeStandoutKey ? "active" : ""}"
          style="--s-color:${s.color};--s-bg:${s.accentBg}" data-skey="${s.key}">
          <div class="standout-top">
            <div>
              <div class="standout-name">${s.player}</div>
              <div class="standout-meta">${s.classZh} · ${s.heroTalent.split(" ")[0]}</div>
            </div>
            <div class="standout-dps">
              ${fmtK(s.overallDps)}
              <div class="standout-meta">總傷 ${fmtM(s.totalDmg)}</div>
            </div>
          </div>
          <div class="standout-highlight">${s.highlight}</div>
          <div class="standout-tags">
            <span class="standout-tag">${s.dungeon}</span>
            <span class="standout-tag">分數 ${s.score}</span>
            <span class="standout-tag">死 ${s.deaths} / 斷 ${s.interrupts}</span>
          </div>
        </article>`
        )
        .join("");

      gridEl.querySelectorAll(".standout-card").forEach((card) => {
        card.addEventListener("click", () => {
          activeStandoutKey = card.dataset.skey;
          renderStandoutsGrid();
          renderStandoutDetail();
        });
      });
    }

    function renderStandoutDetail() {
      const s = standouts.find((x) => x.key === activeStandoutKey);
      const maxStat = Math.max(s.stats.crit, s.stats.haste, s.stats.mastery, s.stats.vers, 1);
      const statList = [
        { label: "全能", val: s.stats.vers, col: "#4ade80" },
        { label: "加速", val: s.stats.haste, col: "#3fc7eb" },
        { label: "致命", val: s.stats.crit, col: "#fbbf24" },
        { label: "精通", val: s.stats.mastery, col: "#a374ff" }
      ];

      const sortedDmg = [...s.breakdown].sort((a, b) => b[standoutDmgMode] - a[standoutDmgMode]);
      const maxPct = Math.max(...sortedDmg.map((d) => d[standoutDmgMode]), 1);

      detailEl.innerHTML = `
        <div class="spec-hero" style="--spec-color:${s.color}">
          <div>
            <h3>${s.player} — ${s.classZh}</h3>
            <div class="spec-hero-sub">${s.heroTalent} · ${s.dungeon}（${s.date}，分數 ${s.score}）· 全程 ${fmtK(s.overallDps)} DPS · 死 ${s.deaths} / 斷法 ${s.interrupts}</div>
            <p class="spec-summary-text">${s.summary}</p>
            <div class="cast-pill-list">
              ${s.keyCasts.map((c) => `<span class="cast-pill">${c}</span>`).join("")}
            </div>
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
          </div>
        </div>

        <div class="two-col-grid">
          <div class="panel">
            <div class="panel-header">
              <h3>核心傷害占比</h3>
              <div class="pill-toggle" id="standout-dmg-toggle">
                <button type="button" data-mode="total" class="${standoutDmgMode === "total" ? "active" : ""}">全程</button>
                <button type="button" data-mode="boss" class="${standoutDmgMode === "boss" ? "active" : ""}">Boss 單體</button>
                <button type="button" data-mode="trash" class="${standoutDmgMode === "trash" ? "active" : ""}">小怪 AoE</button>
              </div>
            </div>
            <div class="dmg-table">
              ${sortedDmg
                .map((d) => {
                  const val = d[standoutDmgMode];
                  const width = Math.max(3, (val / maxPct) * 100);
                  return `
                  <div class="dmg-row">
                    <div class="dmg-name" title="${d.name}">${d.name}</div>
                    <div class="bar-track">
                      <div class="bar-fill" style="width:${width.toFixed(1)}%;background:${s.color}"></div>
                    </div>
                    <div class="dmg-pct">${val.toFixed(1)}%</div>
                    <div class="dmg-extra">爆擊 ${d.crit}% · 均 ${fmtK(d.avg)}</div>
                  </div>`;
                })
                .join("")}
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <h3>${s.openerTitle}</h3>
              <span class="badge-muted">實戰起手</span>
            </div>
            <div class="cast-flow">
              ${s.opener
                .map(
                  (st, idx) => `
                <div class="cast-step ${st.type}">
                  <span class="cast-time">${st.t}</span>
                  <span class="cast-skill">${st.skill}</span>
                </div>
                ${idx < s.opener.length - 1 ? '<span class="cast-arrow">→</span>' : ""}`
                )
                .join("")}
            </div>
            <ul class="tips-list" style="margin-bottom:0">
              ${s.tips.map((t) => `<li>${t}</li>`).join("")}
            </ul>
          </div>
        </div>
      `;

      detailEl.querySelectorAll("#standout-dmg-toggle button").forEach((btn) => {
        btn.addEventListener("click", () => {
          standoutDmgMode = btn.dataset.mode;
          renderStandoutDetail();
        });
      });
    }

    renderStandoutsGrid();
    renderStandoutDetail();
  }
})();
