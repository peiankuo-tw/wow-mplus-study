window.WOW_STUDY_DATA = {
  run: {
    id: "murder-row-18-20261124",
    dungeonZh: "兇殺路",
    dungeonEn: "Murder Row",
    level: 18,
    date: "2026-11-24 22:26",
    clearTime: "30:42",
    logDurationSec: 1745.7,
    bossDurationSec: 617.7,
    timeRemaining: "+3:18",
    score: 458.6,
    pace: 61.1,
    affixes: ["暴君 (Tyrannical)", "強悍 (Fortified)", "賽季詞綴"],
    bloodlustTimes: [
      { time: "00:23", sec: 23.2, label: "開門第一波大拉" },
      { time: "12:01", sec: 721.5, label: "中段最大波小怪（15秒 93.3M）" },
      { time: "26:07", sec: 1567.8, label: "尾王：莉希爾‧燼怒" }
    ],
    bosses: [
      { name: "克絲提雅‧法心", short: "一王", dur: 87.0, dps: { ret: 438946, arcane: 485451, shadow: 347023 } },
      { name: "贊恩‧刃悲", short: "二王", dur: 174.5, dps: { ret: 311016, arcane: 320297, shadow: 306089 } },
      { name: "『殲滅者』薩索克斯", short: "三王", dur: 166.2, dps: { ret: 227195, arcane: 215117, shadow: 168952 } },
      { name: "莉希爾‧燼怒", short: "尾王", dur: 190.0, dps: { ret: 261267, arcane: 137319, shadow: 266958 } }
    ],
    piSummary: {
      total: 11,
      toArcane: 5,
      toRet: 6,
      note: "暗牧全程 11 次注入能量 100% 綁定自己的虛無形態，並動態分給法師（對齊嗜血/奔騰）5 次、懲戒騎（法師沒大招或陣亡時對齊翅膀）6 次。"
    }
  },
  specs: [
    {
      key: "ret",
      player: "星逝若雲",
      realm: "暴風之鱗 (TW)",
      ilvl: 334,
      score: 3646,
      classZh: "懲戒聖騎士",
      classEn: "Retribution Paladin",
      heroTalent: "烈日先驅 (Herald of the Sun)",
      color: "#F48CBA",
      accentBg: "rgba(244, 140, 186, 0.14)",
      totalDmg: 615469232,
      overallDps: 352571,
      bossPct: 29.2,
      bossDps: 291172,
      trashPct: 70.8,
      deaths: 1,
      interrupts: 23,
      potions: 5,
      potionName: "魯莽藥水",
      stats: { crit: 885, haste: 973, mastery: 56, vers: 1300 },
      statNote: "高層標準「全能保命 + 加速手感 + 致命」配裝，精通幾乎不堆，靠全能扛傷與高頻資源運轉。",
      summary: "全場總傷第一（352.6k DPS），最值得學習的是極致自律的 30s / 60s 爆發節奏：復仇之怒、死刑宣判、神聖鳴響 100% 1:1:1 同步，灰燼甦醒精準 2:1，主動飾品 100% 綁定偶數輪翅膀。",
      cdAlignment: [
        { name: "復仇之怒", casts: 23, ratio: "60s 主軸 (1x)", note: "覆蓋率 31.8%（555秒）" },
        { name: "死刑宣判", casts: 23, ratio: "1:1 綁定翅膀", note: "單發均傷高達 178.3 萬" },
        { name: "神聖鳴響", casts: 23, ratio: "1:1 綁定死刑", note: "專用來灌爆死刑宣判窗口" },
        { name: "灰燼甦醒", casts: 46, ratio: "30s 精準 2:1", note: "每 30 秒穩鋪曙光與聖能" },
        { name: "饑渴的烏拉特克之心", casts: 13, ratio: "100% 綁定大軸", note: "全部在復仇之怒 +0.0s 同步開啟" }
      ],
      buffUptimes: [
        { name: "聖光飛馳", pct: 77.8 },
        { name: "神聖力量", pct: 72.2 },
        { name: "復仇之怒 / 生於日光", pct: 31.8 },
        { name: "安希之賜", pct: 18.4 },
        { name: "戰爭藝術", pct: 17.6 },
        { name: "神聖意圖", pct: 17.5 },
        { name: "饑渴的烏拉特克之心", pct: 14.9 },
        { name: "曙光", pct: 14.5 }
      ],
      damageBreakdown: [
        { name: "神性風暴（主體）", total: 14.0, boss: 7.5, trash: 16.7, hits: 2497, crit: 50.7, avg: 34567 },
        { name: "神性仲裁者", total: 9.6, boss: 9.7, trash: 9.6, hits: 736, crit: 40.8, avg: 80291 },
        { name: "烈日化身", total: 6.4, boss: 4.1, trash: 7.3, hits: 5397, crit: 42.9, avg: 7255 },
        { name: "死刑宣判", total: 6.1, boss: 6.8, trash: 5.8, hits: 21, crit: 0.0, avg: 1783077 },
        { name: "征戰聖擊", total: 6.1, boss: 6.0, trash: 6.1, hits: 2212, crit: 40.9, avg: 16867 },
        { name: "曙光", total: 6.0, boss: 7.7, trash: 5.4, hits: 1126, crit: 45.9, avg: 33039 },
        { name: "憤怒之錘（主體）", total: 5.9, boss: 7.3, trash: 5.4, hits: 520, crit: 58.3, avg: 70348 },
        { name: "最終裁決", total: 5.7, boss: 12.8, trash: 2.8, hits: 375, crit: 38.1, avg: 93676 },
        { name: "內在聖光", total: 5.4, boss: 6.3, trash: 5.1, hits: 551, crit: 41.9, avg: 60692 },
        { name: "大領主的審判", total: 4.6, boss: 4.9, trash: 4.4, hits: 499, crit: 43.1, avg: 56502 },
        { name: "神性風暴（附帶）", total: 3.3, boss: 1.6, trash: 4.0, hits: 2603, crit: 41.8, avg: 7899 },
        { name: "完美處決", total: 2.7, boss: 3.3, trash: 2.5, hits: 172, crit: 36.0, avg: 97363 },
        { name: "淨化聖焰", total: 2.7, boss: 1.9, trash: 3.0, hits: 2500, crit: 40.7, avg: 6567 },
        { name: "日炎烙印", total: 2.4, boss: 1.5, trash: 2.8, hits: 7309, crit: 42.5, avg: 2035 }
      ],
      rotations: {
        st: {
          title: "單體 Boss 爆發起手（一王實戰樣本）",
          steps: [
            { t: "0.0s", skill: "審判", type: "setup" },
            { t: "1.4s", skill: "復仇之怒 + 灰燼甦醒", type: "burst" },
            { t: "2.6s", skill: "最終裁決", type: "spender" },
            { t: "3.6s", skill: "死刑宣判", type: "burst" },
            { t: "4.4s", skill: "最終裁決", type: "spender" },
            { t: "5.4s", skill: "神聖鳴響", type: "burst" },
            { t: "6.5s", skill: "最終裁決", type: "spender" },
            { t: "8.4s", skill: "憤怒之錘", type: "filler" },
            { t: "9.4s", skill: "最終裁決", type: "spender" },
            { t: "10.3s", skill: "憤怒之錘 → 最終裁決連打", type: "spender" }
          ],
          tips: [
            "不要一開怪就先拍死刑宣判！先開『復仇之怒 + 飾品 + 灰燼甦醒』把曙光與滿聖能鋪起來，打一發終結技後再上死刑宣判。",
            "死刑宣判掛上去後的第 2 秒接『神聖鳴響』，確保鳴響的爆發傷害與大量聖能終結技全部灌在死刑宣判結算窗口內。",
            "單體 Boss 戰中最終裁決佔比高達 12.8%，務必保持審判易傷並優先把聖能傾瀉在最終裁決。"
          ]
        },
        aoe: {
          title: "大波小怪爆發軸（12:05 嗜血大波樣本）",
          steps: [
            { t: "0.0s", skill: "正義之刃 / 審判起手聚能", type: "setup" },
            { t: "1.5s", skill: "聖佑術（接怪減傷）", type: "def" },
            { t: "3.0s", skill: "魯莽藥水 + 復仇之怒 + 灰燼甦醒", type: "burst" },
            { t: "3.9s", skill: "最終裁決（觸發/補單體壓血）", type: "spender" },
            { t: "4.7s", skill: "神性風暴 × 2", type: "spender" },
            { t: "6.2s", skill: "死刑宣判（掛大怪）", type: "burst" },
            { t: "7.0s", skill: "最終裁決 → 神聖鳴響", type: "burst" },
            { t: "8.5s", skill: "神性風暴無限傾瀉", type: "spender" }
          ],
          tips: [
            "小怪 AoE 期間神性風暴合計佔比 20.7%，搭配烈日化身與曙光擴散形成極穩定的持續 AoE。",
            "開門第一波大怪直接在爆發同時開啟『聖盾術 + 犧牲祝福』保坦兼防猝死，輸出完全不停手。",
            "死刑宣判固定掛在該波血量最高的大怪上，兼具 AoE 與壓大怪血線功能。"
          ]
        }
      },
      checklist: [
        "把「復仇之怒 + 主動飾品」綁成巨集，確保 100% 同步不漂移",
        "練習 30 秒灰燼甦醒、60 秒全開（復仇+灰燼+死刑+鳴響）的 2:1 節奏",
        "死刑宣判一定放在「灰燼甦醒鋪完曙光後」再按，並緊接神聖鳴響灌滿傷害",
        "高層大波進場前習慣先開聖佑術，責難斷法保持每分鐘 1 次以上"
      ]
    },
    {
      key: "arcane",
      player: "Cohang",
      realm: "暗影之月 (TW)",
      ilvl: 331,
      score: 3644,
      classZh: "秘法法師",
      classEn: "Arcane Mage",
      heroTalent: "日怒 (Sunfury)",
      color: "#3FC7EB",
      accentBg: "rgba(63, 199, 235, 0.14)",
      totalDmg: 507919746,
      overallDps: 290962,
      bossPct: 31.5,
      bossDps: 258966,
      trashPct: 68.5,
      deaths: 3,
      interrupts: 17,
      potions: 5,
      potionName: "潛能聖水",
      stats: { crit: 558, haste: 1182, mastery: 44, vers: 559 },
      statNote: "極致高加速（1182）搭配均衡致命/全能，最大化飛彈引導速度、GCD 流暢度與魔導師之觸窗口內的施法次數。",
      summary: "一王（485.5k）與二王（320.3k）雙雙拿下全隊最高！幾乎不硬讀秘法衝擊，全場靠「飛彈 ↔ 彈幕 ↔ 稜光箭」高速循環與教科書級的「彈幕飛行中接魔導師之觸」打出頂級爆發。",
      cdAlignment: [
        { name: "魔導師之觸", casts: 27, ratio: "45s 小軸 (2x)", note: "間隔極穩（46–51秒），Boss 占比 13.4%" },
        { name: "秘法奔騰", casts: 14, ratio: "90s 大軸 (1x)", note: "與魔導師之觸維持精準 2:1" },
        { name: "送貨者的精煉藥劑", casts: 11, ratio: "綁定秘法奔騰", note: "100% 在奔騰 +0.1s 內同步開啟" },
        { name: "潛能聖水", casts: 5, ratio: "綁定嗜血/大軸", note: "3 次嗜血全覆蓋，另 2 次壓重王" },
        { name: "稜彩屏障", casts: 41, ratio: "1.41 CPM", note: "高頻盾覆蓋 36.4%" }
      ],
      buffUptimes: [
        { name: "魔焰球體（日怒）", pct: 88.0 },
        { name: "毀滅之力", pct: 77.6 },
        { name: "法力傾瀉", pct: 70.5 },
        { name: "腦力激盪 / 秘法齊射", pct: 64.7 },
        { name: "蓄積之力", pct: 60.7 },
        { name: "節能施法", pct: 52.6 },
        { name: "稜光箭！觸發", pct: 23.0 },
        { name: "秘法奔騰", pct: 13.8 }
      ],
      damageBreakdown: [
        { name: "秘法飛彈", total: 29.1, boss: 27.9, trash: 29.6, hits: 6951, crit: 29.0, avg: 21254 },
        { name: "秘法彈幕", total: 19.6, boss: 17.9, trash: 20.4, hits: 817, crit: 41.9, avg: 121997 },
        { name: "稜光箭（濺射）", total: 9.6, boss: 3.6, trash: 12.4, hits: 307, crit: 31.9, avg: 159477 },
        { name: "稜光箭（主目標）", total: 9.4, boss: 17.7, trash: 5.5, hits: 96, crit: 31.2, avg: 495147 },
        { name: "隕星（本體）", total: 9.2, boss: 7.1, trash: 10.2, hits: 6025, crit: 29.9, avg: 7788 },
        { name: "魔導師之觸", total: 8.5, boss: 13.4, trash: 6.2, hits: 142, crit: 0.0, avg: 304151 },
        { name: "秘法光球", total: 7.3, boss: 5.4, trash: 8.1, hits: 1183, crit: 28.7, avg: 31283 },
        { name: "秘法鳳凰：隕星", total: 1.7, boss: 1.7, trash: 1.8, hits: 468, crit: 0.0, avg: 18829 },
        { name: "秘法衝擊", total: 1.7, boss: 1.9, trash: 1.5, hits: 91, crit: 30.8, avg: 92746 },
        { name: "秘法鳳凰：其餘技能", total: 1.9, boss: 2.2, trash: 1.8, hits: 507, crit: 0.0, avg: 19400 },
        { name: "秘法奔騰", total: 1.0, boss: 0.6, trash: 1.1, hits: 70, crit: 20.0, avg: 71168 }
      ],
      rotations: {
        st: {
          title: "單體 Boss 90s 大爆發起手（二王實戰樣本）",
          steps: [
            { t: "0.0s", skill: "秘法光球（進戰疊充能）", type: "setup" },
            { t: "3.4s", skill: "秘法奔騰 + 飾品（送貨者的精煉藥劑）", type: "burst" },
            { t: "3.9s", skill: "秘法彈幕（脫手瞬間）", type: "spender" },
            { t: "4.0s", skill: "魔導師之觸（+0.1s 接在彈幕後！）", type: "burst" },
            { t: "5.0s", skill: "秘法飛彈 → 秘法彈幕", type: "spender" },
            { t: "7.4s", skill: "秘法飛彈 → 秘法彈幕", type: "spender" },
            { t: "10.2s", skill: "秘法飛彈 → 秘法彈幕 → 秘法光球", type: "spender" },
            { t: "15.0s", skill: "稜光箭 + 秘法飛彈 → 秘法彈幕", type: "burst" },
            { t: "21.2s", skill: "秘法彈幕 × 5 連發收尾（秘法之魂窗口）", type: "burst" }
          ],
          tips: [
            "最核心的手法細節：『秘法彈幕 → 0.1秒內立刻接魔導師之觸』，利用彈幕的飛行時間讓滿層彈幕傷害直接被魔導師之觸吸收結算，同時立刻補滿 4 層充能。",
            "全程飛彈（287次）與彈幕（280次）近乎 1:1，只在需要補層時偶爾讀『秘法衝擊』（僅 92 次）。",
            "魔導師之觸（45s）與秘法奔騰（90s）嚴格 2:1，小爆發（無奔騰）同樣遵守彈幕脫手接觸的節奏。"
          ]
        },
        aoe: {
          title: "開門嗜血大波 AoE 起手（00:23 實戰樣本）",
          steps: [
            { t: "0.0s", skill: "秘法光球 → 秘法衝擊", type: "setup" },
            { t: "5.0s", skill: "時間扭曲（開嗜血）", type: "burst" },
            { t: "6.3s", skill: "秘法衝擊 × 2 + 冰脈鎮體", type: "setup" },
            { t: "9.7s", skill: "秘法奔騰 + 潛能聖水 + 飾品", type: "burst" },
            { t: "10.6s", skill: "秘法彈幕 → (+0.1s) 魔導師之觸", type: "burst" },
            { t: "11.4s", skill: "秘法飛彈 ↔ 秘法彈幕 交替傾瀉", type: "spender" },
            { t: "17.3s", skill: "超級新星（補控/群傷）", type: "def" },
            { t: "23.0s", skill: "稜光箭 + 連續秘法彈幕收尾", type: "burst" }
          ],
          tips: [
            "AoE 場景中『稜光箭濺射』佔比拉升到 12.4%，『秘法彈幕』達 20.4%，加上日怒鳳凰的隕星與烈焰風暴，多目標爆發極高。",
            "高層法師最怕猝死（本場後段 3 死直接拉低尾王與總傷），務必把時光倒轉、鏡像、強效隱形與稜彩屏障排進每波高壓點。"
          ]
        }
      },
      checklist: [
        "熟練「秘法彈幕脫手 → 0.1s 秒按魔導師之觸」的肌肉記憶，讓首發滿層彈幕吃進觸結算",
        "保持 45 秒魔導師之觸、90 秒秘法奔騰的 2:1 軸，主動飾品全綁奔騰",
        "減少無意義的硬讀秘法衝擊，學會用節能飛彈、光球、稜光箭與彈幕高頻循環",
        "高層先活著再輸出：每波大怪進場前開稜彩屏障，點名提早交時光倒轉/強隱"
      ]
    },
    {
      key: "shadow",
      player: "Moscowblue",
      realm: "日落沼澤 (TW)",
      ilvl: 335,
      score: 3751,
      classZh: "暗影牧師",
      classEn: "Shadow Priest",
      heroTalent: "執政官 (Archon)",
      color: "#A374FF",
      accentBg: "rgba(163, 116, 255, 0.14)",
      totalDmg: 573655875,
      overallDps: 328619,
      bossPct: 28.3,
      bossDps: 262913,
      trashPct: 71.7,
      deaths: 2,
      interrupts: 15,
      potions: 4,
      potionName: "魯莽藥水",
      stats: { crit: 874, haste: 1159, mastery: 148, vers: 1172 },
      statNote: "高全能（1172）+ 高加速（1159）雙核心配裝，兼顧高層生存與虛無形態內的極限續航延時。",
      summary: "極具統治力的執政官暗牧（328.6k DPS）：虛無形態、注入能量、主動飾品、吸血鬼擁抱 11/11 四位一體同步，靠「先放輝環再進虛無」把平均虛無形態拉長到驚人的 34.6 秒！",
      cdAlignment: [
        { name: "虛無形態", casts: 11, ratio: "120s 主軸 (1x)", note: "平均持續 34.6 秒（最高單次 51.6 秒！）" },
        { name: "注入能量 (PI)", casts: 11, ratio: "100% 綁定虛無", note: "法師 5 次 / 懲戒騎 6 次，零浪費" },
        { name: "妖術領主的末日", casts: 11, ratio: "100% 綁定虛無", note: "11 次全部與虛無形態同秒開啟" },
        { name: "輝環（執政官）", casts: 18, ratio: "60s 軸，必先於虛無", note: "每次進虛無前 1 秒先放，拉長虛無時間" },
        { name: "吸血鬼的擁抱", casts: 11, ratio: "100% 綁定虛無", note: "爆發同時幫全隊抬血，減輕補師壓力" }
      ],
      buffUptimes: [
        { name: "尤格薩倫塑像", pct: 97.6 },
        { name: "毀滅之力", pct: 86.8 },
        { name: "陰險憤怒", pct: 66.9 },
        { name: "心靈崩潰", pct: 64.7 },
        { name: "異界之物", pct: 59.3 },
        { name: "虛無尖嘯", pct: 56.2 },
        { name: "命運無常", pct: 54.5 },
        { name: "持久潛能（執政官）", pct: 40.1 },
        { name: "虛無形態", pct: 21.8 }
      ],
      damageBreakdown: [
        { name: "心靈連結", total: 14.7, boss: 5.1, trash: 18.4, hits: 7924, crit: 0.0, avg: 10618 },
        { name: "觸手猛擊", total: 9.0, boss: 9.4, trash: 8.8, hits: 628, crit: 39.2, avg: 82187 },
        { name: "暗影爆裂", total: 8.9, boss: 7.6, trash: 9.4, hits: 4612, crit: 38.7, avg: 11057 },
        { name: "虛無箭雨", total: 7.9, boss: 11.2, trash: 6.6, hits: 3622, crit: 38.7, avg: 12559 },
        { name: "暗言術：瘋", total: 7.9, boss: 13.2, trash: 5.8, hits: 1196, crit: 36.0, avg: 37863 },
        { name: "暗影幻靈", total: 7.5, boss: 5.3, trash: 8.3, hits: 3177, crit: 38.8, avg: 13488 },
        { name: "吸血之觸", total: 7.0, boss: 4.8, trash: 7.8, hits: 4316, crit: 37.0, avg: 9277 },
        { name: "虛無幻靈", total: 4.8, boss: 3.4, trash: 5.4, hits: 1358, crit: 38.3, avg: 20375 },
        { name: "心靈震爆", total: 4.5, boss: 7.5, trash: 3.4, hits: 132, crit: 86.4, avg: 196954 },
        { name: "暗言術：痛", total: 4.5, boss: 3.1, trash: 5.0, hits: 6476, crit: 37.4, avg: 3973 },
        { name: "輝環", total: 4.3, boss: 5.5, trash: 3.8, hits: 611, crit: 35.7, avg: 40064 },
        { name: "虛無箭", total: 4.2, boss: 3.0, trash: 4.7, hits: 1384, crit: 41.3, avg: 17463 },
        { name: "精神鞭笞", total: 3.7, boss: 5.8, trash: 2.9, hits: 621, crit: 40.1, avg: 34254 },
        { name: "精神鞭笞：瘋狂", total: 3.2, boss: 5.9, trash: 2.1, hits: 260, crit: 45.0, avg: 69938 },
        { name: "異界之物（虛無鑽刺）", total: 3.1, boss: 3.6, trash: 2.9, hits: 3320, crit: 34.8, avg: 5304 }
      ],
      rotations: {
        st: {
          title: "單體 Boss 爆發起手（二王實戰樣本）",
          steps: [
            { t: "0.0s", skill: "虛無箭雨 → 吸血之觸（鋪基礎 DoT）", type: "setup" },
            { t: "3.4s", skill: "輝環（進虛無前 1.2s 先開！）", type: "burst" },
            { t: "4.6s", skill: "虛無形態 + 注入能量 + 妖術領主的末日 + 吸血鬼擁抱", type: "burst" },
            { t: "5.8s", skill: "觸手猛擊 → 暗言術：瘋", type: "spender" },
            { t: "8.9s", skill: "心靈震爆 + 觸手猛擊 → 暗言術：瘋", type: "spender" },
            { t: "10.8s", skill: "精神鞭笞：瘋狂 → 虛無箭雨 → 暗言術：瘋", type: "spender" },
            { t: "13.5s", skill: "精神鞭笞：瘋狂 × 2 → 心靈震爆 + 暗言術：瘋", type: "spender" }
          ],
          tips: [
            "執政官暗牧黃金鐵則：『先輝環，1 秒後進虛無形態』！這樣才能把持久潛能的延長效益完整吃進虛無形態，本場平均持續高達 34.6 秒。",
            "虛無形態期間優先消耗『暗言術：瘋』避免瘋狂值溢出，緊接消耗『精神鞭笞：瘋狂』並卡 CD 打心靈震爆（爆擊率高達 86.4%）。",
            "把吸血鬼的擁抱順手綁在虛無形態爆發，既不虧 GCD 又能大幅分擔高層 Boss AOE 治療壓力。"
          ]
        },
        aoe: {
          title: "開門大波小怪 AoE 起手（00:22 實戰樣本）",
          steps: [
            { t: "0.0s", skill: "手動吸血之觸 × 4（鋪滿未覆蓋目標）", type: "setup" },
            { t: "3.8s", skill: "觸手猛擊（瞬間群鋪剩餘目標）", type: "setup" },
            { t: "5.1s", skill: "虛無箭雨 → 沉默（幫斷法）", type: "def" },
            { t: "7.8s", skill: "虛無形態 → 輝環", type: "burst" },
            { t: "10.0s", skill: "注入能量（給法師）+ 飾品 + 魯莽藥水", type: "burst" },
            { t: "11.0s", skill: "暗言術：瘋 → 瘋狂鞭 → 心靈震爆 → 觸手猛擊", type: "spender" },
            { t: "14.0s", skill: "虛無箭雨 ↔ 暗言術：瘋 循環擴散心靈連結", type: "spender" }
          ],
          tips: [
            "暗牧 AoE 的靈魂是『心靈連結』（小怪占比 18.4%）：一定要先用手動吸血之觸 + 觸手猛擊確保全場都有吸血之觸，再開大爆發！",
            "不要盲目把注入能量鎖死給同一個人：本場依隊友大招與存活狀態動態切換給法師（5次）與懲戒騎（6次），是極高水準的團隊意識。"
          ]
        }
      },
      checklist: [
        "養成「先輝環 → 1 秒後虛無形態 + 灌注 + 主動飾品」的固定起手肌肉記憶",
        "大波小怪進爆發前，先確認全場目標都已掛上吸血之觸（手動補 + 觸手猛擊），再開始傾瀉單體技能吃心靈連結",
        "虛無形態內緊盯瘋狂值，暗言術：瘋與瘋狂鞭交替打，盡量把每次虛無拉長至 30 秒以上",
        "監控隊友爆發 CD，把注入能量靈活給當下開大招或吃嗜血的隊友"
      ]
    }
  ],
  corePrinciples: [
    {
      num: "01",
      title: "大小爆發 2:1 零漂移",
      desc: "三位高手的小爆發與大爆發全部維持嚴格倍數：懲戒 30s/60s、秘法 45s/90s、暗牧 60s/120s，主動飾品 100% 綁死主爆發，絕不單獨亂按。"
    },
    {
      num: "02",
      title: "爆發前置鋪墊紀律",
      desc: "進核心傷害窗口前一定先完成鋪墊：懲戒先灰燼鋪曙光再拍死刑宣判；秘法彈幕脫手 0.1 秒秒接魔導師之觸；暗牧先鋪滿吸血之觸與輝環再進虛無。"
    },
    {
      num: "03",
      title: "藥水、嗜血與團隊連動",
      desc: "三人全程各喝 4–5 瓶爆發藥水，全部精準壓在 3 次嗜血（00:23 / 12:01 / 26:07）與重點王戰；暗牧灌注動態分給當下最有價值的爆發手。"
    },
    {
      num: "04",
      title: "高層生存即 DPS",
      desc: "從本場尾王數據最能體會：Cohang 前兩王都是全隊第一，但後段陣亡直接讓尾王 DPS 掉了一半。斷法、自保減傷（聖佑/稜彩屏障/漸隱）是高層出傷的前提。"
    }
  ]
};
