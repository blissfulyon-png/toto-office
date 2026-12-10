/* 트레이너 율의 공부퀘스트 — app.js */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------------ *
   *  기본 정의
   * ------------------------------------------------------------------ */
  var DAYS = [
    { key: "mon", label: "월", full: "월요일", items: ["kuk", "math", "pcalc"], reward: "weekday", ball: "poke" },
    { key: "tue", label: "화", full: "화요일", items: [], reward: "rest", ball: "poke" },
    { key: "wed", label: "수", full: "수요일", items: ["pcalc"], reward: "weekday", ball: "poke" },
    { key: "thu", label: "목", full: "목요일", items: ["kuk", "math", "pcalc"], reward: "weekday", ball: "poke" },
    { key: "fri", label: "금", full: "금요일", items: ["kuk", "math", "pcalc"], reward: "fri", ball: "poke" },
    { key: "sat", label: "토", full: "토요일", items: ["kuk", "math", "philz"], reward: "weekend", ball: "great" },
    { key: "sun", label: "일", full: "일요일", items: ["kuk", "math", "philz"], reward: "weekend", ball: "ultra" }
  ];

  var SUBJECTS = {
    kuk: { name: "구몬 국어", desc: "읽고 풀기, 오늘 분량 끝까지", badge: "b-leaf", icon: "leaf" },
    math: { name: "구몬 수학", desc: "계산 실수 없이 한 장 끝내기", badge: "b-water", icon: "water" },
    pcalc: { name: "필즈연산", desc: "사고력 연산 한 세트 클리어", badge: "b-fire", icon: "fire" },
    pclassic: { name: "필즈클래식", desc: "주말 사고력 문제 도전", badge: "b-psychic", icon: "star" }
  };

  var LV_STEP = 120;
  var TITLES = ["새내기 트레이너", "꼬마 트레이너", "견습 트레이너", "정식 트레이너", "실력파 트레이너",
                "체육관 도전자", "체육관 관장", "사천왕", "챔피언", "전설의 트레이너"];

  var K = {
    quest: function (w, d, i) { return "sq.q." + w + "." + d + "." + i; },
    ts: function (w, d, i) { return "sq.ts." + w + "." + d + "." + i; },
    philz: function (w, d) { return "sq.philz." + w + "." + d; },
    mode: function (w, d) { return "sq.mode." + w + "." + d; },
    morning: function (w, d) { return "sq.morning." + w + "." + d; },
    used: function (w, d) { return "sq.used." + w + "." + d; },
    timer: function (w, d) { return "sq.timer." + w + "." + d; },
    supplies: "sq.supplies.v1",
    xp: "sq.xp.v1",
    queue: "sq.queue.v1",
    cfg: "sq.cfg.v1",
    theme: "sq.theme.v1"
  };

  /* ------------------------------------------------------------------ *
   *  저장소 helpers (사생활 보호 모드에서도 죽지 않게)
   * ------------------------------------------------------------------ */
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? (d === undefined ? null : d) : v; } catch (e) { return d === undefined ? null : d; } },
    set: function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
    getJSON: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    setJSON: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ------------------------------------------------------------------ *
   *  날짜 helpers
   * ------------------------------------------------------------------ */
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function md(d) { return (d.getMonth() + 1) + "/" + d.getDate(); }
  var WD = ["일", "월", "화", "수", "목", "금", "토"];

  /* ------------------------------------------------------------------ *
   *  상태
   * ------------------------------------------------------------------ */
  var now = new Date();
  var todayIdx = (now.getDay() + 6) % 7;
  var todayMonday = mondayOf(now);
  var weekStart = new Date(todayMonday.getTime());
  var selIdx = todayIdx;

  function weekKey() { return iso(weekStart); }
  function isThisWeek() { return iso(weekStart) === iso(todayMonday); }

  /* ------------------------------------------------------------------ *
   *  SVG
   * ------------------------------------------------------------------ */
  var uid = 0;
  function ballSVG(kind, size) {
    var id = "bc" + (++uid);
    var top = { poke: "#EE1515", great: "#2F6FD0", ultra: "#23262F", master: "#7A3FA8" }[kind] || "#EE1515";
    var s = size || 32;
    var extra = "";
    if (kind === "great") {
      extra = '<path d="M7 20c3-7 8-11 17-11s14 4 17 11" stroke="#EE1515" stroke-width="5" fill="none" stroke-linecap="round"/>';
    } else if (kind === "ultra") {
      extra = '<path d="M5 19c4-6 10-9 19-9s15 3 19 9" stroke="#FFCB05" stroke-width="4" fill="none"/>' +
              '<path d="M9 12.5c4-4 9-6 15-6s11 2 15 6" stroke="#FFCB05" stroke-width="3" fill="none"/>';
    } else if (kind === "master") {
      extra = '<circle cx="17" cy="14" r="4.2" fill="#F0629B"/><circle cx="31" cy="14" r="4.2" fill="#F0629B"/>';
    }
    return '<svg viewBox="0 0 48 48" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<defs><clipPath id="' + id + '"><circle cx="24" cy="24" r="20.5"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')">' +
        '<rect x="0" y="0" width="48" height="24" fill="' + top + '"/>' +
        '<rect x="0" y="24" width="48" height="24" fill="#FBFBFD"/>' +
        '<rect x="0" y="21.6" width="48" height="4.8" fill="#1B1B26"/>' +
        extra +
        '<circle cx="24" cy="24" r="8.2" fill="#1B1B26"/>' +
        '<circle cx="24" cy="24" r="5.1" fill="#FBFBFD"/>' +
        '<circle cx="24" cy="24" r="2.4" fill="#DCE3F0"/>' +
      '</g>' +
      '<circle cx="24" cy="24" r="20.5" fill="none" stroke="#1B1B26" stroke-width="2.6"/>' +
    '</svg>';
  }

  function ico(name) {
    var p = {
      leaf: '<path d="M33.5 11c.9 5-1 9.6-4.6 13-3.6 3.4-8.4 4.9-13.7 4.4-.6-5.4 1-10.2 4.7-13.6 3.6-3.4 8.3-4.6 13.6-3.8z"/><path d="M11 36c3.6-8 9.6-13.8 17-17" fill="none" stroke="#1B7A45" stroke-width="2.6" stroke-linecap="round"/>',
      water: '<path d="M24 9c5.6 7.6 11 13.4 11 19.4A11 11 0 0 1 13 28.4C13 22.4 18.4 16.6 24 9zm-3.6 21.2c0 2.4 1.6 4.2 3.8 4.6-2.9.5-5.6-1.6-5.6-4.6 0-2.2 1.4-4.2 2.9-6.2-.7 2.2-1.1 4.2-1.1 6.2z" />',
      fire: '<path d="M26 8c.8 6.4 7.4 8.6 7.4 15.2A9.4 9.4 0 0 1 24 32.6a9.4 9.4 0 0 1-9.4-9.4c0-4.6 2.6-7 4.8-10.2-.2 3.4 1 5.6 2.8 6.8C20.8 15.6 22.6 11.4 26 8z" />',
      star: '<path d="M24 8l3.6 10 10.4 4-10.4 4L24 36l-3.6-10L10 22l10.4-4z" />',
      check: '<path d="M4 12.2 9.4 17.8 20 6.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
      tv: '<rect x="2.5" y="4.5" width="19" height="13" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 21h7M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
      game: '<path d="M7.5 8h9a5.5 5.5 0 0 1 5.4 4.5l.9 4.8a3.3 3.3 0 0 1-5.8 2.7L15.6 18H9.4l-1.4 2a3.3 3.3 0 0 1-5.8-2.7l.9-4.8A5.5 5.5 0 0 1 7.5 8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.3 11.4v3.2M5.7 13h3.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="15.6" cy="12.2" r="1.1" fill="currentColor"/><circle cx="17.6" cy="14.4" r="1.1" fill="currentColor"/>',
      sun: '<circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
      moon: '<path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a9 9 0 1 0 11.1 11.1z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
      auto: '<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 3.4v17.2A8.6 8.6 0 0 0 12 3.4z" fill="currentColor"/>'
    }[name] || "";
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>";
  }

  /* ------------------------------------------------------------------ *
   *  XP / 레벨
   * ------------------------------------------------------------------ */
  function ledger() { var l = LS.getJSON(K.xp, {}); return (l && typeof l === "object") ? l : {}; }
  function totalXp() { var l = ledger(), t = 0; for (var k in l) if (Object.prototype.hasOwnProperty.call(l, k)) t += Number(l[k]) || 0; return t; }
  function awardXp(w, d, item, on) {
    var l = ledger(), k = w + "|" + d + "|" + item;
    if (on) l[k] = 10; else delete l[k];
    LS.setJSON(K.xp, l);
  }

  /* ------------------------------------------------------------------ *
   *  퀘스트 상태
   * ------------------------------------------------------------------ */
  function philzFor(dayKey) {
    var sat = LS.get(K.philz(weekKey(), "sat"), "pcalc");
    if (sat !== "pcalc" && sat !== "pclassic") sat = "pcalc";
    var sun = sat === "pcalc" ? "pclassic" : "pcalc";
    return dayKey === "sat" ? sat : sun;
  }
  function setPhilz(dayKey, type) {
    var other = dayKey === "sat" ? "sun" : "sat";
    LS.set(K.philz(weekKey(), dayKey), type);
    LS.set(K.philz(weekKey(), other), type === "pcalc" ? "pclassic" : "pcalc");
  }
  function tasksFor(day) {
    return day.items.map(function (id) {
      if (id === "philz") {
        var t = philzFor(day.key);
        return { key: t, subject: SUBJECTS[t], philz: true };
      }
      return { key: id, subject: SUBJECTS[id], philz: false };
    });
  }
  function isDone(w, d, item) { return LS.get(K.quest(w, d, item)) === "1"; }
  function dayStats(day) {
    var w = weekKey(), tasks = tasksFor(day), done = 0;
    tasks.forEach(function (t) { if (isDone(w, day.key, t.key)) done++; });
    return { total: tasks.length, done: done, complete: tasks.length > 0 && done === tasks.length };
  }
  function weekStats() {
    var total = 0, done = 0, balls = 0, activeDays = 0;
    DAYS.forEach(function (d) {
      if (!d.items.length) return;
      activeDays++;
      var s = dayStats(d);
      total += s.total; done += s.done;
      if (s.complete) balls++;
    });
    return { total: total, done: done, balls: balls, activeDays: activeDays };
  }

  function toggleQuest(dayKey, item) {
    var w = weekKey(), on = !isDone(w, dayKey, item), day = null;
    DAYS.forEach(function (d) { if (d.key === dayKey) day = d; });
    if (on) LS.set(K.quest(w, dayKey, item), "1"); else LS.del(K.quest(w, dayKey, item));
    var ts = new Date().toISOString();
    LS.set(K.ts(w, dayKey, item), ts);
    awardXp(w, dayKey, item, on);
    var wasComplete = day ? dayStats(day).complete : false;
    render();
    pushSave({
      action: "save", weekKey: w, dayKey: dayKey, itemKey: item, value: on,
      summary: summaryOf(day, dayKey, item, on), updatedAt: ts
    });
    if (on && wasComplete) {
      chime(true);
      toast("🎉 " + (day ? day.full : "") + " 퀘스트 올클리어! 볼 획득!");
    }
  }

  function summaryOf(day, dayKey, item, on) {
    var dayLabel = (day ? day.label : dayKey) + "요일";
    if (item === "pcalc") return dayLabel + " · 필즈연산 " + (on ? "완료" : "취소");
    if (item === "pclassic") return dayLabel + " · 필즈클래식 " + (on ? "완료" : "취소");
    if (SUBJECTS[item]) return dayLabel + " · " + SUBJECTS[item].name + " " + (on ? "완료" : "취소");
    return dayLabel + " · " + item + " " + (on ? "완료" : "취소");
  }

  /* ------------------------------------------------------------------ *
   *  렌더: 헤더 / 요일
   * ------------------------------------------------------------------ */
  function renderLevel() {
    var xp = totalXp();
    var lvl = Math.floor(xp / LV_STEP) + 1;
    var into = xp % LV_STEP;
    var title = TITLES[Math.min(lvl - 1, TITLES.length - 1)];
    $("#lvlNum").textContent = lvl;
    $("#lvlTitle").textContent = title;
    $("#lvlTag").textContent = "다음 진화까지 " + (LV_STEP - into) + " XP";
    $("#lvlRing").style.setProperty("--p", (into / LV_STEP * 360) + "deg");
    $("#xpFill").style.width = (into / LV_STEP * 100) + "%";
    $("#xpText").textContent = into + " / " + LV_STEP + " XP";
    $("#statXp").textContent = xp;
  }

  function renderWeekHead() {
    var mon = weekStart, sun = addDays(weekStart, 6);
    $("#weekRange").textContent = md(mon) + " ~ " + md(sun);
    var badge = $("#weekNow");
    if (isThisWeek()) badge.textContent = "이번 주";
    else if (weekStart.getTime() > todayMonday.getTime()) badge.textContent = "다음 주";
    else badge.textContent = "지난 기록";
  }

  function renderDays() {
    var w = weekKey(), host = $("#days");
    host.innerHTML = "";
    DAYS.forEach(function (day, idx) {
      var d = addDays(weekStart, idx);
      var st = dayStats(day);
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      if (idx === selIdx) btn.classList.add("sel");
      if (isThisWeek() && idx === todayIdx) btn.classList.add("today");
      if (st.total === 0) btn.classList.add("rest");
      if (st.complete) btn.classList.add("done", "stamp");
      if (st.done > 0 && !st.complete) btn.classList.add("part");
      btn.innerHTML =
        (isThisWeek() && idx === todayIdx ? '<span class="today-dot"></span>' : "") +
        '<span class="day-ball" style="--p:' + pct + '"><span class="ball-inner">' +
          ballSVG(day.ball, 30) + '</span></span>' +
        '<span class="day-name">' + day.label + '</span>' +
        '<span class="day-date">' + md(d) + '</span>' +
        '<span class="day-chip">' + (st.total === 0 ? "쉼" : (st.complete ? "완료" : st.done + "/" + st.total)) + '</span>';
      btn.addEventListener("click", function () {
        selIdx = idx;
        render();
      });
      host.appendChild(btn);
    });

    var ws = weekStats();
    $("#statQuest").textContent = ws.done + "/" + ws.total;
    $("#statBalls").textContent = ws.balls + "/" + ws.activeDays;
  }

  /* ------------------------------------------------------------------ *
   *  렌더: 퀘스트
   * ------------------------------------------------------------------ */
  function renderQuests() {
    var day = DAYS[selIdx], w = weekKey(), st = dayStats(day);
    $("#dayTitle").textContent = day.full + " 퀘스트";

    var pill = $("#dayPill");
    if (st.total === 0) { pill.textContent = "회복의 날"; pill.className = "pill lock"; }
    else if (st.complete) { pill.textContent = "올클리어!"; pill.className = "pill green"; }
    else if (isThisWeek() && selIdx === todayIdx) { pill.textContent = "오늘"; pill.className = "pill"; }
    else { pill.textContent = st.done + "/" + st.total + " 완료"; pill.className = "pill"; }

    var body = $("#questBody");
    body.innerHTML = "";

    if (st.total === 0) {
      body.innerHTML =
        '<div class="rest-box"><div class="em">🌙</div><strong>화요일은 퀘스트 쉬는 날!</strong>' +
        '<p>구몬도 필즈도 없는 날이에요. 푹 쉬고 내일 다시 만나요.</p></div>';
      return;
    }

    var list = document.createElement("div");
    list.className = "quests";

    tasksFor(day).forEach(function (t) {
      var on = isDone(w, day.key, t.key);
      var item = document.createElement("div");
      item.className = "quest" + (on ? " on" : "");
      item.setAttribute("role", "button");
      item.setAttribute("tabindex", "0");
      item.setAttribute("aria-pressed", on ? "true" : "false");
      item.innerHTML =
        '<span class="q-badge ' + t.subject.badge + '">' + ico(t.subject.icon) + '</span>' +
        '<span class="q-main">' +
          '<span class="q-name">' + t.subject.name +
            (t.philz ? '<span class="mini">' + (day.key === "sat" ? "토요일" : "일요일") + '</span>' : '') +
          '</span>' +
          '<span class="q-desc">' + t.subject.desc + '</span>' +
          (t.philz ?
            '<span class="switch">' +
              '<button type="button" class="' + (t.key === "pcalc" ? "act" : "") + '" data-t="pcalc">필즈연산</button>' +
              '<button type="button" class="' + (t.key === "pclassic" ? "act" : "") + '" data-t="pclassic">필즈클래식</button>' +
            '</span>' : '') +
        '</span>' +
        '<span class="q-check">' + ico("check") + '</span>';

      if (t.philz) {
        $$(".switch button", item).forEach(function (b) {
          b.addEventListener("click", function (e) {
            e.stopPropagation();
            setPhilz(day.key, b.getAttribute("data-t"));
            render();
          });
        });
      }
      function act() { toggleQuest(day.key, t.key); }
      item.addEventListener("click", act);
      item.addEventListener("keydown", function (e) {
        if (e.target !== item) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); }
      });
      list.appendChild(item);
    });

    body.appendChild(list);

    if (day.reward === "weekend") {
      var note = document.createElement("p");
      note.className = "qnote";
      note.innerHTML = "💡 <span>토·일 중 하루는 <b>필즈연산</b>, 나머지 하루는 <b>필즈클래식</b>이에요. 한쪽을 바꾸면 다른 쪽은 반대로 바뀝니다.</span>";
      body.appendChild(note);
    }
  }

  /* ------------------------------------------------------------------ *
   *  렌더: 보상
   * ------------------------------------------------------------------ */
  var T = { w: null, d: null, total: 0, left: 0, endsAt: 0, running: false, iv: null };

  function fmt(sec) {
    sec = Math.max(0, Math.round(sec));
    return pad(Math.floor(sec / 60)) + ":" + pad(sec % 60);
  }
  function stopTick() { if (T.iv) { clearInterval(T.iv); T.iv = null; } }

  function saveTimer() {
    if (!T.w || !T.d) return;
    LS.setJSON(K.timer(T.w, T.d), { total: T.total, left: T.left, endsAt: T.endsAt, running: T.running });
  }
  function ensureTimer(w, dayKey, minutes) {
    if (T.w !== w || T.d !== dayKey) {
      stopTick();
      var s = LS.getJSON(K.timer(w, dayKey), null);
      T = { w: w, d: dayKey, total: minutes * 60, left: minutes * 60, endsAt: 0, running: false, iv: null };
      if (s) {
        T.total = Number(s.total) || minutes * 60;
        T.left = typeof s.left === "number" ? s.left : T.total;
        T.endsAt = Number(s.endsAt) || 0;
        T.running = !!s.running;
      }
    }
    if (T.total !== minutes * 60) {
      if (T.running) { T.left = Math.max(0, Math.round((T.endsAt - Date.now()) / 1000)); T.running = false; saveTimer(); }
      T.total = minutes * 60;
      T.left = T.total;
      saveTimer();
    }
    if (T.running) {
      T.left = Math.max(0, Math.round((T.endsAt - Date.now()) / 1000));
      if (T.left <= 0) { T.running = false; T.left = 0; saveTimer(); }
      else startTick();
    }
  }
  function startTick() {
    stopTick();
    T.iv = setInterval(function () {
      if (!T.running) return;
      T.left = Math.max(0, Math.round((T.endsAt - Date.now()) / 1000));
      paintTimer();
      if (T.left <= 0) {
        T.running = false; stopTick(); saveTimer();
        chime(true);
        toast("⏰ 보상 시간 끝! 잘 놀았어요");
        renderReward();
      }
    }, 500);
  }
  function paintTimer() {
    var el = $("#timerDigits");
    if (!el) return;
    el.textContent = fmt(T.left);
    el.classList.toggle("low", T.left <= 60 && T.left > 0);
    var b = $("#timerToggle");
    if (b) b.textContent = T.running ? "일시정지" : (T.left <= 0 ? "다시 시작" : "시작");
  }

  function renderReward() {
    var day = DAYS[selIdx], w = weekKey(), st = dayStats(day);
    var card = $("#rewardCard"), pill = $("#rewardPill"), body = $("#rewardBody");
    card.classList.remove("unlocked");
    body.innerHTML = "";

    if (day.reward === "rest") {
      pill.textContent = "쉬는 날"; pill.className = "pill lock";
      body.innerHTML = banner("🌙", "오늘은 충전 데이", "내일 수요일 필즈연산 한 세트로 다시 출발!");
      return;
    }

    if (day.reward === "weekday") {
      var rest = st.total - st.done;
      pill.textContent = st.complete ? "오늘 완료" : (rest + "개 남음");
      pill.className = st.complete ? "pill green" : "pill lock";
      body.innerHTML = banner(st.complete ? "⭐" : "✨",
        st.complete ? "오늘 퀘스트 클리어!" : "퀘스트 " + rest + "개 남았어요",
        st.complete ? "이번 주 보상은 금요일 TV 40분이에요." : "금요일 TV 40분 보상을 향해 조금씩!");
      return;
    }

    var unlocked = st.complete;
    if (unlocked) card.classList.add("unlocked");

    if (day.reward === "fri") {
      var used = LS.get(K.used(w, "fri")) === "1";
      pill.textContent = unlocked ? "해금 완료" : "잠김";
      pill.className = unlocked ? "pill gold" : "pill lock";
      ensureTimer(w, "fri", 40);
      body.innerHTML =
        banner(unlocked ? "📺" : "🔒", unlocked ? "금요일 보상: TV 40분!" : "TV 40분 상자가 잠겨 있어요",
          unlocked ? "오늘 퀘스트를 모두 끝냈어요. 타이머를 켜 보세요!" : "퀘스트 " + (st.total - st.done) + "개를 더 끝내면 열려요.") +
        timerHTML(40, unlocked) +
        '<button type="button" class="used' + (used ? " on" : "") + '" id="usedBtn">' +
          (used ? "✓ TV 40분 보상 사용 완료" : "보상 사용 완료 표시하기") + '</button>';
      bindTimer(40, unlocked);
      bindUsed("fri", used);
      paintTimer();
      return;
    }

    // 주말
    var morning = LS.get(K.morning(w, day.key)) === "1";
    var mode = LS.get(K.mode(w, day.key)) === "both" ? "both" : "game";
    var minutes = mode === "both" ? 30 : (morning ? 50 : 40);
    var used2 = LS.get(K.used(w, day.key)) === "1";
    var title = mode === "both" ? "게임 30분 + TV!" : (morning ? "모닝 보너스! 게임 50분!" : "게임 40분!");

    ensureTimer(w, day.key, minutes);
    pill.textContent = unlocked ? "해금 완료" : "잠김";
    pill.className = unlocked ? "pill gold" : "pill lock";

    body.innerHTML =
      banner(unlocked ? (mode === "both" ? "🎮" : "🎮") : "🔒",
        unlocked ? title : "퀘스트 " + (st.total - st.done) + "개 남았어요",
        unlocked ? "원하는 방법을 고르고 타이머를 켜세요." : "다 끝내면 게임·TV 보상 상자가 열려요.") +
      '<button type="button" class="bonus' + (morning ? " act" : "") + '" id="morningBtn">' +
        '<b>☀️ 일어나자마자 숙제 완료</b>' +
        '<span class="on-pill">' + (morning ? "보너스 ON · 50분" : "OFF") + '</span>' +
      '</button>' +
      '<div class="modes">' +
        '<button type="button" class="mode' + (mode === "game" ? " act" : "") + '" data-m="game">' +
          '<small>🎮 게임만</small><b>게임 ' + (morning ? "50" : "40") + '분</b></button>' +
        '<button type="button" class="mode' + (mode === "both" ? " act" : "") + '" data-m="both">' +
          '<small>🎮 + 📺 둘 다</small><b>게임 30분 + TV</b></button>' +
      '</div>' +
      timerHTML(minutes, unlocked) +
      '<button type="button" class="used' + (used2 ? " on" : "") + '" id="usedBtn">' +
        (used2 ? "✓ 오늘 보상 사용 완료" : "보상 사용 완료 표시하기") + '</button>';

    $("#morningBtn").addEventListener("click", function () {
      var on = LS.get(K.morning(w, day.key)) === "1";
      if (on) LS.del(K.morning(w, day.key)); else LS.set(K.morning(w, day.key), "1");
      LS.set(K.morning(w, day.key) + ".ts", new Date().toISOString());
      T.running = false; saveTimer(); stopTick();
      renderReward();
      pushSave({ action: "save", weekKey: w, dayKey: day.key, itemKey: "morning", value: !on, summary: (day.label + "요일 · 모닝 보너스 " + (!on ? "ON" : "OFF")), updatedAt: new Date().toISOString() });
    });

    $$(".mode", body).forEach(function (b) {
      b.addEventListener("click", function () {
        LS.set(K.mode(w, day.key), b.getAttribute("data-m"));
        T.running = false; saveTimer(); stopTick();
        renderReward();
      });
    });

    bindTimer(minutes, unlocked);
    bindUsed(day.key, used2);
    paintTimer();
  }

  function banner(em, title, sub) {
    return '<div class="banner"><span class="em">' + em + '</span><div><b>' + title + '</b><span>' + sub + '</span></div></div>';
  }
  function timerHTML(minutes, unlocked) {
    return '<div class="timer">' +
      '<div><div class="lbl">⏱ 보상 타이머 · ' + minutes + '분</div>' +
        '<div class="digits" id="timerDigits">' + fmt(typeof T.left === "number" ? T.left : minutes * 60) + '</div></div>' +
      '<div class="timer-ctrl">' +
        '<button type="button" class="btn primary sm" id="timerToggle"' + (unlocked ? "" : " disabled") + '>' + (T.running ? "일시정지" : "시작") + '</button>' +
        '<button type="button" class="btn sm" id="timerReset">초기화</button>' +
      '</div></div>';
  }
  function bindTimer(minutes, unlocked) {
    var tg = $("#timerToggle"), rs = $("#timerReset");
    if (tg) tg.addEventListener("click", function () {
      if (!unlocked) { toast("퀘스트를 다 끝내면 열려요!"); return; }
      if (T.running) {
        T.left = Math.max(0, Math.round((T.endsAt - Date.now()) / 1000));
        T.running = false; stopTick(); saveTimer(); paintTimer();
      } else {
        if (T.left <= 0) T.left = minutes * 60;
        T.endsAt = Date.now() + T.left * 1000;
        T.running = true; saveTimer(); startTick(); paintTimer();
        chime(false);
      }
    });
    if (rs) rs.addEventListener("click", function () {
      T.running = false; stopTick();
      T.total = minutes * 60; T.left = T.total; T.endsAt = 0;
      saveTimer(); paintTimer();
    });
  }
  function bindUsed(dayKey, used) {
    var b = $("#usedBtn");
    if (!b) return;
    b.addEventListener("click", function () {
      var w = weekKey(), on = LS.get(K.used(w, dayKey)) === "1";
      if (on) LS.del(K.used(w, dayKey)); else LS.set(K.used(w, dayKey), "1");
      LS.set(K.used(w, dayKey) + ".ts", new Date().toISOString());
      renderReward();
      pushSave({ action: "save", weekKey: w, dayKey: dayKey, itemKey: "used", value: !on, summary: dayKey + "요일 · 보상 사용 " + (!on ? "완료" : "취소"), updatedAt: new Date().toISOString() });
      if (!on) toast("보상 사용 완료로 표시했어요");
    });
  }

  /* ------------------------------------------------------------------ *
   *  학교 알림 / 준비물
   * ------------------------------------------------------------------ */
  var HICLASS_FALLBACK = {
    updated: "2026-12-10",
    school: "탄천초 2학년 2반",
    source: "하이클래스 · 12/7~12/11 주간학습안내",
    events: [
      {
        date: "2026-12-30", time: "08:50~11:30", tag: "학사",
        title: "종업식 · 12:00 하교",
        desc: "1~2교시 정상수업 후 11:30~12:00 학급급식, 12:00 하교. 오후돌봄 정상 운영, 교내 차량 진입 불가."
      },
      {
        date: "2026-12-31", end: "2027-02-28", time: "12/31 ~ 2/28", tag: "방학",
        title: "겨울방학",
        desc: "12/31(목) ~ 2/28(일). 3월 새 학년 준비 기간."
      }
    ],
    supplies: [
      { id: "s-water", text: "물통", note: "매일" },
      { id: "s-diary", text: "알림장 · 필통", note: "매일" },
      { id: "s-book", text: "교과서 집으로 가져오기", note: "하이클래스 · 12/7~12/11 가정안내" }
    ],
    weekplan: {
      label: "12/7 ~ 12/11 주간학습안내",
      days: [
        { day: "월 12/7", items: ["국어 · 배운 내용을 실천해 봐요!", "기억 · 그래, 그렇다면", "기억 · 창경궁 나들이"] },
        { day: "화 12/8", items: ["놀이 · 툭툭 놀이, 꿈틀 꿈틀 퉁이 놀이", "수학 · 수학이랑 확인해요", "국어 마무리 · 자율 ‘어린이 헌장’", "준비물 · 간편복과 운동화"] },
        { day: "수 12/9", items: ["기억 · 우리 반 사생화", "국어 · 배운 내용을 실천해 봐요"] },
        { day: "목 12/10", items: ["기억 · 수업이 끝나도 2학년 생활", "국어 · 도서관에서 책 읽기", "수학 · 수학이랑 만들어요", "자율 · 학교폭력예방교육"] },
        { day: "금 12/11", items: ["국어 · 작은 실천가들을 칭찬해 줘요", "기억 · 3학년이 궁금해", "수학 · 규칙 찾기"] }
      ],
      notes: [
        "12/30(수) 종업식은 시정이 달라요 — 11:30 급식 후 하교.",
        "독감(인플루엔자) 급증 — 기침·고열이면 등교 전 학교로 연락, 등교중지 시 의사소견서·진단서 1부."
      ]
    },
    /* 급식표는 hiclass.json이 원본. 아래는 오프라인일 때 쓰는 사본. */
    meals: {
      label: "2026년 12월",
      school: "탄천초등학교",
      source: "탄천초 홈페이지 주간식단",
      updated: "2026-12-11",
      days: [
        { date: "2026-12-07", kcal: 515.8, items: ["현미밥", "순두부찌개", "고구마순들깨볶음", "동태살칠리소스튀김", "배추김치", "향금향"] },
        { date: "2026-12-08", kcal: 654.8, items: ["보리밥", "버섯만두메운탕", "봄동된장무침", "메밀전병", "튀기지않은깐풍기(오븐)", "석박지"] },
        { date: "2026-12-09", kcal: 768.5, items: ["토마토제육덮밥", "모닝빵/딸기쨈", "감자다시마국", "투움바스파게티", "깍두기"] },
        { date: "2026-12-10", kcal: 772.9, items: ["귀리밥", "(한국식)마라탕", "계란찜", "냉이주삼불고기", "배추겉절이", "귤"] },
        { date: "2026-12-11", kcal: 748.4, items: ["차수수밥", "달래된장찌개", "돈육김치찜", "버팔로윙/소스", "김구이", "포도(샤인머스켓)"] },
        { date: "2026-12-14", kcal: 772.3, items: ["흑미밥", "꽃떡국(멸치)", "순대볶음", "닭다리구이", "배추김치", "사과"] },
        { date: "2026-12-15", kcal: 531.6, items: ["혼합잡곡밥", "나주곰탕", "어묵매운찜", "비엔나소시지볶음", "배추김치", "방울토마토"] },
        { date: "2026-12-16", kcal: 669.1, items: ["콩나물밥", "계란파국", "달래참나물된장무침", "깍두기", "와플", "요구르트"] },
        { date: "2026-12-17", kcal: 826.9, items: ["발아현미밥", "매운봄동콩나물국", "양상추샐러드", "치즈포크커틀렛", "배추겉절이", "귤"] },
        { date: "2026-12-18", kcal: 719.0, items: ["보리밥", "북어국", "메추리알새송이조림", "양쯔간루(중국)", "탕수육", "배추겉절이"] },
        { date: "2026-12-21", kcal: 702.7, items: ["강황(노랑)쌀밥", "오모가리김치찌개", "크랜베리멸치조림", "안동찜닭", "매운꼬치어묵조림", "석박지"] },
        { date: "2026-12-22", kcal: 553.2, note: "동지", items: ["찹쌀밥", "팥죽", "숙주미나리무침", "돈육버섯불고기", "배추겉절이", "딸기"] },
        { date: "2026-12-23", kcal: 893.5, items: ["홍곡(빨강)쌀밥", "닭칼국수", "김자반", "고구마치즈구이", "깍두기", "메론"] },
        { date: "2026-12-24", kcal: 700.1, items: ["보리밥", "조각케이크", "콩가루배추국", "포항초고추장무침(겨울)", "양념통닭", "배추김치"] },
        { date: "2026-12-25", off: "성탄절", items: [] },
        { date: "2026-12-28", kcal: 679.8, items: ["현미밥", "오징어무우국", "애느타리참깨소스무침", "오리불고기", "배추김치", "무쌈", "배"] },
        { date: "2026-12-29", kcal: 845.2, items: ["발아현미밥", "만두국", "돼지갈비매운찜", "과일채소겉절이", "배추겉절이", "귤"] },
        { date: "2026-12-30", kcal: 743.1, note: "겨울방학식", items: ["해시비프덮밥", "피자", "딸기샐러드", "깍두기", "감귤쥬스"] },
        { date: "2026-12-31", off: "겨울방학", items: [] },
      ]
    }
  };
  var HICLASS = HICLASS_FALLBACK;

  function newId() { return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function loadSupplies() {
    var arr = LS.getJSON(K.supplies, null);
    if (!Array.isArray(arr)) {
      arr = (HICLASS.supplies || []).map(function (s) {
        return { id: s.id || newId(), text: s.text, note: s.note || "", checked: !!s.checked, ts: "" };
      });
      LS.setJSON(K.supplies, arr);
    }
    return arr;
  }
  function saveSupplies(arr) { LS.setJSON(K.supplies, arr); }

  function dday(dateStr, endStr) {
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var d = new Date(dateStr + "T00:00:00");
    var diff = Math.round((d - t) / 86400000);
    if (diff === 0) return { text: "오늘", cls: "urgent" };
    if (diff > 0) return { text: "D-" + diff, cls: diff <= 2 ? "urgent" : (diff <= 7 ? "soon" : "far") };
    if (endStr) {
      var e = new Date(endStr + "T00:00:00");
      if (t <= e) return { text: "진행 중", cls: "soon" };
    }
    return { text: "지난 일정", cls: "past" };
  }

  /* 율이 보드에는 율이가 챙길 일정만 — 학부모·보호자 대상 안내는 걸러 낸다 */
  function isParentNotice(ev) {
    var tag = ev.tag || "", title = ev.title || "";
    if (/학부모|보호자/.test(tag)) return true;
    if (/학부모/.test(title)) return true;
    return false;
  }

  function renderEvents() {
    var host = $("#events");
    host.innerHTML = "";
    var list = (HICLASS.events || []).filter(function (ev) { return !isParentNotice(ev); })
      .slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    list.forEach(function (ev) {
      var d = new Date(ev.date + "T00:00:00");
      var dd = dday(ev.date, ev.end);
      var el = document.createElement("div");
      el.className = "event";
      var zoom = "";
      if (ev.zoom) {
        zoom = '<div class="ev-zoom">' +
          '<code>ID ' + ev.zoom.id + '</code><button type="button" data-copy="' + ev.zoom.id + '">ID 복사</button>' +
          (ev.zoom.pw ? '<code>PW ' + ev.zoom.pw + '</code><button type="button" data-copy="' + ev.zoom.pw + '">PW 복사</button>' : '') +
          (ev.zoom.link ? '<a class="btn sm ghost" style="min-height:0;padding:3px 9px;font-size:.68rem;text-decoration:none;margin-left:auto" href="' + ev.zoom.link + '" target="_blank" rel="noopener">ZOOM 열기</a>' : '') +
        '</div>';
      }
      el.innerHTML =
        '<div class="ev-date"><b>' + (d.getMonth() + 1) + '/' + d.getDate() + '</b><span>' + WD[d.getDay()] + '요일</span></div>' +
        '<div class="ev-main">' +
          '<div class="ev-top"><strong>' + ev.title + '</strong><span class="dday ' + dd.cls + '">' + dd.text + '</span></div>' +
          '<div class="ev-time">' + ev.time + (ev.tag ? " · " + ev.tag : "") + '</div>' +
          (ev.desc ? '<p class="ev-desc">' + ev.desc + '</p>' : '') +
          zoom +
        '</div>';
      host.appendChild(el);
    });
    $$("[data-copy]", host).forEach(function (b) {
      b.addEventListener("click", function () { copyText(b.getAttribute("data-copy")); });
    });
    var pill = $("#schoolPill");
    pill.textContent = HICLASS.updated ? "하이클래스 · " + HICLASS.updated.slice(5).replace("-", "/") : "하이클래스";
  }

  function renderSupplies() {
    var arr = loadSupplies(), host = $("#supplyList");
    var done = arr.filter(function (s) { return s.checked; }).length;
    $("#supplyCount").textContent = done + "/" + arr.length;
    host.innerHTML = "";
    if (!arr.length) {
      host.innerHTML = '<li class="sempty">준비물을 추가해 보세요. 위 칸에 적고 <b>추가</b>를 누르면 돼요.</li>';
      return;
    }
    arr.forEach(function (s) {
      var li = document.createElement("li");
      li.className = "sitem" + (s.checked ? " on" : "");
      li.innerHTML =
        '<button type="button" class="sbox" aria-label="체크">' + ico("check") + '</button>' +
        '<span class="stxt">' + escapeHtml(s.text) + (s.note ? '<small>' + escapeHtml(s.note) + '</small>' : '') + '</span>' +
        '<button type="button" class="sdel" aria-label="삭제">✕</button>';
      $(".sbox", li).addEventListener("click", function () { toggleSupply(s.id); });
      $(".sdel", li).addEventListener("click", function () { removeSupply(s.id); });
      host.appendChild(li);
    });
  }

  function renderWeekPlan() {
    var wp = HICLASS.weekplan;
    if (!wp) { $("#weekplan").style.display = "none"; return; }
    $("#wkplanTitle").textContent = "이번 주 수업 · " + wp.label;
    var html = "";
    (wp.days || []).forEach(function (d) {
      html += '<div class="wkrow"><span class="wkday">' + d.day + '</span><span class="wkitems">' +
        d.items.join("<br>") + '</span></div>';
    });
    if ((wp.notes || []).length) {
      html += '<div class="wknote">' + wp.notes.map(function (n) { return "· " + n; }).join("<br>") + '</div>';
    }
    $("#wkplanBody").innerHTML = html;
  }

  /* ------------------------------------------------------------------ *
   *  급식표 — 탄천초 주간식단 (hiclass.json > meals)
   * ------------------------------------------------------------------ */
  var mealWeek = null;

  function mealList() { return (HICLASS.meals && HICLASS.meals.days) || []; }
  function mealMap() {
    var m = {};
    mealList().forEach(function (d) { m[d.date] = d; });
    return m;
  }
  function clampMealWeek(w) {
    var list = mealList();
    if (!list.length) return null;
    var first = mondayOf(new Date(list[0].date + "T00:00:00"));
    var last = mondayOf(new Date(list[list.length - 1].date + "T00:00:00"));
    var t = w.getTime();
    if (t < first.getTime()) return first;
    if (t > last.getTime()) return last;
    return w;
  }
  function showMealWeek(w) {
    var c = clampMealWeek(w);
    if (!c) return;
    mealWeek = c;
    renderMealWeek();
  }
  function mealChips(items) {
    return (items || []).map(function (name, i) {
      return '<span class="menu-chip' + (i === 0 ? " main" : "") + '">' + escapeHtml(name) + '</span>';
    }).join("");
  }

  function renderMealToday() {
    var host = $("#mealToday");
    if (!host) return;
    var head = '<div class="mt-head"><span class="mt-date">' + md(now) + " " + WD[now.getDay()] + '요일';
    var t = mealMap()[iso(now)];
    if (!t) {
      var weekend = now.getDay() === 0 || now.getDay() === 6;
      host.innerHTML = head + '</span></div><div class="meal-off">오늘은 급식이 없어요' + (weekend ? " (주말)" : "") + '.</div>';
      return;
    }
    if (t.off) {
      host.innerHTML = head + ' <em>' + escapeHtml(t.off) + '</em></span></div>' +
        '<div class="meal-off">오늘은 급식이 없어요</div>';
      return;
    }
    host.innerHTML = head + (t.note ? ' <em>' + escapeHtml(t.note) + '</em>' : "") + '</span>' +
      '<span class="mt-kcal">' + (t.kcal ? Math.round(t.kcal) + " kcal" : "") + '</span></div>' +
      '<div class="menu-chips">' + mealChips(t.items) + '</div>';
  }

  function renderMealWeek() {
    var host = $("#mealDays");
    if (!host || !mealWeek) return;
    var map = mealMap();
    var diff = Math.round((mealWeek.getTime() - todayMonday.getTime()) / 604800000);
    var name = diff === 0 ? "이번 주" : (diff === 1 ? "다음 주" : (diff === -1 ? "지난 주" : md(mealWeek) + " 주"));
    $("#mealWeekLabel").textContent = name + " · " + md(mealWeek) + "~" + md(addDays(mealWeek, 4));
    var todayStr = iso(now), html = "";
    for (var i = 0; i < 5; i++) {
      var d = addDays(mealWeek, i), ds = iso(d), e = map[ds];
      var cls = "mrow" + (ds === todayStr ? " today" : "");
      var text, kcal = "";
      if (!e) { cls += " nodata"; text = '<span class="moff">급식 정보 없음</span>'; }
      else if (e.off) { cls += " off"; text = '<span class="moff">' + escapeHtml(e.off) + '</span>'; }
      else {
        text = escapeHtml((e.items || []).join(" · "));
        if (e.note) text = '<b class="mnote">' + escapeHtml(e.note) + '</b> ' + text;
        if (e.kcal) kcal = Math.round(e.kcal) + " kcal";
      }
      html += '<div class="' + cls + '">' +
        '<span class="mday">' + WD[d.getDay()] + '<small>' + md(d) + '</small></span>' +
        '<span class="mtext">' + text + '</span>' +
        (kcal ? '<span class="mkcal">' + kcal + '</span>' : '') +
        '</div>';
    }
    host.innerHTML = html;
  }

  function renderMeals() {
    var card = $("#mealCard");
    if (!card) return;
    if (!mealList().length) { card.style.display = "none"; return; }
    card.style.display = "";
    var m = HICLASS.meals;
    mealWeek = clampMealWeek(mealWeek ? mealWeek : new Date(todayMonday.getTime()));
    $("#mealPill").textContent = m.label ? m.label.replace(/^20\d\d년\s*/, "") : "주간식단";
    renderMealToday();
    renderMealWeek();
    var src = $("#mealSrc");
    if (src) src.textContent = "출처 · " + (m.source || "탄천초 홈페이지 주간식단") + (m.updated ? " · " + m.updated.replace(/-/g, ".") + " 기준" : "");
  }

  function toggleSupply(id) {
    var arr = loadSupplies(), item = null;
    arr.forEach(function (s) { if (s.id === id) item = s; });
    if (!item) return;
    item.checked = !item.checked;
    item.ts = new Date().toISOString();
    saveSupplies(arr);
    renderSupplies();
    pushSave({
      action: "save", weekKey: "supply", dayKey: "school", itemKey: "supply:" + id,
      value: item.checked, summary: "준비물 · " + item.text + (item.checked ? " 챙김" : " 미체크"),
      updatedAt: item.ts
    });
    if (item.checked) chime(false);
  }
  function removeSupply(id) {
    var arr = loadSupplies(), target = null;
    arr = arr.filter(function (s) { if (s.id === id) { target = s; return false; } return true; });
    saveSupplies(arr);
    renderSupplies();
    if (target) {
      pushSave({
        action: "save", weekKey: "supply", dayKey: "school", itemKey: "supply:" + id,
        value: false, summary: "준비물 · " + target.text + " 삭제", updatedAt: new Date().toISOString()
      });
    }
  }
  function addSupply(text) {
    text = text.trim();
    if (!text) return;
    var arr = loadSupplies();
    var item = { id: newId(), text: text, note: "", checked: false, ts: "" };
    arr.push(item);
    saveSupplies(arr);
    renderSupplies();
    pushSave({
      action: "save", weekKey: "supply", dayKey: "school", itemKey: "supply:" + item.id,
      value: false, summary: "준비물 · " + text + " 추가", updatedAt: new Date().toISOString()
    });
    toast("준비물에 추가했어요");
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ------------------------------------------------------------------ *
   *  구글 시트 동기화 (Apps Script)
   * ------------------------------------------------------------------ */
  function cfg() { var c = LS.getJSON(K.cfg, {}); return { url: c.url || "", lastSync: c.lastSync || "", error: c.error || "" }; }
  function setCfg(c) { LS.setJSON(K.cfg, c); }
  function queue() { var q = LS.getJSON(K.queue, []); return Array.isArray(q) ? q : []; }
  function setQueue(q) { LS.setJSON(K.queue, q); }

  function pushSave(payload) {
    if (!cfg().url) { updateChip(); return; }
    var q = queue(), key = payload.weekKey + "|" + payload.dayKey + "|" + payload.itemKey, found = false;
    q = q.map(function (p) {
      if (p.weekKey + "|" + p.dayKey + "|" + p.itemKey === key) { found = true; return payload; }
      return p;
    });
    if (!found) q.push(payload);
    setQueue(q);
    updateChip();
    clearTimeout(pushSave._t);
    pushSave._t = setTimeout(flush, 600);
  }

  var flushing = false;
  function flush() {
    if (flushing) return;
    var c = cfg();
    if (!c.url) return;
    var q = queue();
    if (!q.length) { updateChip(); return; }
    flushing = true;
    var remain = [], err = null;
    var chain = Promise.resolve();
    q.forEach(function (p) {
      chain = chain.then(function () {
        return postJSON(c.url, p).catch(function (e) { remain.push(p); err = e; });
      });
    });
    chain.then(function () {
      setQueue(remain);
      flushing = false;
      if (!remain.length) { c.error = ""; c.lastSync = new Date().toISOString(); setCfg(c); }
      else if (err) { c.error = String((err && err.message) || err); setCfg(c); }
      updateChip();
      renderSyncStatus();
      if (queue().length > 0) setTimeout(flush, 800);
    });
  }

  function postJSON(url, payload) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (e) {}
        if (!res.ok) throw new Error("HTTP " + res.status);
        if (data && data.ok === false) throw new Error(data.error || "저장 실패");
        return data;
      });
    });
  }

  function pull(silent) {
    var c = cfg();
    if (!c.url) return;
    var url = c.url + (c.url.indexOf("?") >= 0 ? "&" : "?") + "week=" + encodeURIComponent(weekKey());
    fetch(url, { method: "GET", redirect: "follow", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || data.ok === false) throw new Error((data && data.error) || "불러오기 실패");
        applyRows(data.rows || []);
        c.error = ""; c.lastSync = new Date().toISOString(); setCfg(c);
        render();
        renderSyncStatus();
        if (!silent) toast("구글 시트와 맞췄어요");
      })
      .catch(function (e) {
        c.error = String((e && e.message) || e); setCfg(c);
        renderSyncStatus();
        if (!silent) toast("구글 시트에서 불러오지 못했어요");
      });
  }

  function applyRows(rows) {
    var led = ledger(), touched = false;
    rows.forEach(function (r) {
      if (!r || !r.weekKey || !r.itemKey) return;
      var val = (r.value === true || r.value === 1 || r.value === "1" || String(r.value).toLowerCase() === "true");
      var ts = String(r.updatedAt || "");
      if (String(r.itemKey).indexOf("supply:") === 0) {
        var id = String(r.itemKey).slice(7), arr = loadSupplies(), hit = null;
        arr.forEach(function (s) { if (s.id === id) hit = s; });
        if (hit && (!hit.ts || ts > hit.ts)) { hit.checked = val; hit.ts = ts; saveSupplies(arr); }
        return;
      }
      if (r.itemKey === "morning" || r.itemKey === "used") {
        var flagKey = r.itemKey === "morning" ? K.morning(r.weekKey, r.dayKey) : K.used(r.weekKey, r.dayKey);
        var flagTs = LS.get(flagKey + ".ts", "");
        if (!flagTs || ts > flagTs) {
          if (val) LS.set(flagKey, "1"); else LS.del(flagKey);
          LS.set(flagKey + ".ts", ts || new Date().toISOString());
        }
        return;
      }
      var localTs = LS.get(K.ts(r.weekKey, r.dayKey, r.itemKey), "");
      if (!localTs || ts > localTs) {
        if (val) LS.set(K.quest(r.weekKey, r.dayKey, r.itemKey), "1");
        else LS.del(K.quest(r.weekKey, r.dayKey, r.itemKey));
        LS.set(K.ts(r.weekKey, r.dayKey, r.itemKey), ts || new Date().toISOString());
        var lk = r.weekKey + "|" + r.dayKey + "|" + r.itemKey;
        if (val) led[lk] = 10; else delete led[lk];
        touched = true;
      }
    });
    if (touched) LS.setJSON(K.xp, led);
  }

  function updateChip() {
    var chip = $("#syncChip"), txt = $("#syncText"), c = cfg(), q = queue().length;
    chip.classList.remove("on", "wait");
    if (!c.url) { txt.textContent = "로컬 저장"; return; }
    if (c.error) { chip.classList.add("wait"); txt.textContent = "동기화 확인 필요"; return; }
    if (q > 0) { chip.classList.add("wait"); txt.textContent = "동기화 대기 " + q; return; }
    chip.classList.add("on");
    txt.textContent = "구글 시트 동기화됨";
  }

  function renderSyncStatus() {
    var el = $("#syncStatus"), c = cfg();
    if (!el) return;
    el.classList.remove("ok", "err");
    if (!c.url) {
      el.textContent = "아직 연결되지 않았어요. 이 기기에만 저장됩니다.";
      return;
    }
    var when = c.lastSync ? new Date(c.lastSync) : null;
    var whenTxt = when ? (pad(when.getMonth() + 1) + "/" + pad(when.getDate()) + " " + pad(when.getHours()) + ":" + pad(when.getMinutes())) : "";
    if (c.error) {
      el.classList.add("err");
      el.textContent = "연결에 문제가 있어요 (" + c.error + "). URL과 배포 설정(액세스: 모든 사용자)을 확인해 주세요.";
      return;
    }
    el.classList.add("ok");
    el.textContent = "구글 시트와 연결됨" + (whenTxt ? " · 마지막 동기화 " + whenTxt : "") + ". 체크하면 자동으로 저장돼요.";
  }

  /* ------------------------------------------------------------------ *
   *  토스트 / 사운드 / 복사
   * ------------------------------------------------------------------ */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  var AC = null;
  function chime(big) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      AC = AC || new Ctx();
      if (AC.state === "suspended") AC.resume();
      var notes = big ? [660, 880, 1174.7] : [880];
      notes.forEach(function (f, i) {
        var o = AC.createOscillator(), g = AC.createGain();
        o.type = "sine";
        o.frequency.value = f;
        var t0 = AC.currentTime + i * 0.11;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
        o.connect(g); g.connect(AC.destination);
        o.start(t0); o.stop(t0 + 0.3);
      });
    } catch (e) {}
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast("복사했어요"); }, function () { legacyCopy(text); });
    } else legacyCopy(text);
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast("복사했어요");
    } catch (e) { toast("복사가 안 됐어요. 직접 적어 주세요."); }
  }

  /* ------------------------------------------------------------------ *
   *  테마
   * ------------------------------------------------------------------ */
  function applyTheme() {
    var t = LS.get(K.theme, "auto");
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
    $("#themeBtn").innerHTML = ico(t === "light" ? "sun" : t === "dark" ? "moon" : "auto");
  }
  function cycleTheme() {
    var t = LS.get(K.theme, "auto");
    var next = t === "auto" ? "light" : t === "light" ? "dark" : "auto";
    LS.set(K.theme, next);
    applyTheme();
    toast(next === "auto" ? "기기 설정을 따라가요" : next === "light" ? "밝은 화면" : "어두운 화면");
  }

  /* ------------------------------------------------------------------ *
   *  모달
   * ------------------------------------------------------------------ */
  var codeLoaded = false;
  function openSheet() {
    $("#overlay").hidden = false;
    $("#urlInput").value = cfg().url;
    renderSyncStatus();
    if (!codeLoaded) {
      codeLoaded = true;
      fetch("Code.gs", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.text() : Promise.reject(); })
        .then(function (t) { $("#codePre").textContent = t; })
        .catch(function () { $("#codePre").textContent = "Code.gs 파일을 열어 복사해 주세요 (같은 폴더에 있습니다)."; });
    }
  }
  function closeSheet() { $("#overlay").hidden = true; }

  /* ------------------------------------------------------------------ *
   *  렌더 전체
   * ------------------------------------------------------------------ */
  function render() {
    renderLevel();
    renderWeekHead();
    renderDays();
    renderQuests();
    renderReward();
    updateChip();
  }

  /* ------------------------------------------------------------------ *
   *  초기화
   * ------------------------------------------------------------------ */
  function init() {
    $("#logoBall").innerHTML = ballSVG("poke", 52);
    applyTheme();
    loadSupplies();

    renderEvents();
    renderWeekPlan();
    renderSupplies();
    renderMeals();
    render();

    $("#prevWeek").addEventListener("click", function () { weekStart = addDays(weekStart, -7); selIdx = 0; render(); });
    $("#nextWeek").addEventListener("click", function () { weekStart = addDays(weekStart, 7); selIdx = 0; render(); });
    $("#todayBtn").addEventListener("click", function () { weekStart = new Date(todayMonday.getTime()); selIdx = todayIdx; render(); });
    $("#themeBtn").addEventListener("click", cycleTheme);

    if ($("#mealPrev")) {
      $("#mealPrev").addEventListener("click", function () { if (mealWeek) showMealWeek(addDays(mealWeek, -7)); });
      $("#mealNext").addEventListener("click", function () { if (mealWeek) showMealWeek(addDays(mealWeek, 7)); });
      $("#mealTodayBtn").addEventListener("click", function () { showMealWeek(new Date(todayMonday.getTime())); });
    }

    $("#settingsBtn").addEventListener("click", openSheet);
    $("#syncChip").addEventListener("click", openSheet);
    $("#closeSheet").addEventListener("click", closeSheet);
    $("#overlay").addEventListener("click", function (e) { if (e.target === $("#overlay")) closeSheet(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("#overlay").hidden) closeSheet(); });

    $("#saveUrl").addEventListener("click", function () {
      var v = $("#urlInput").value.trim();
      if (v && !/^https:\/\//i.test(v)) { toast("https:// 로 시작하는 주소를 넣어 주세요"); return; }
      var c = cfg(); c.url = v; c.error = ""; setCfg(c);
      updateChip(); renderSyncStatus();
      if (v) { toast("저장했어요. 동기화할게요"); flush(); pull(false); }
      else toast("연결을 해제했어요");
    });
    $("#syncNow").addEventListener("click", function () {
      if (!cfg().url) { toast("먼저 웹 앱 URL을 저장해 주세요"); return; }
      flush();
      pull(false);
    });
    $("#disconnect").addEventListener("click", function () {
      var c = cfg(); c.url = ""; c.error = ""; c.lastSync = ""; setCfg(c);
      setQueue([]);
      $("#urlInput").value = "";
      updateChip(); renderSyncStatus();
      toast("연결을 해제했어요. 기록은 이 기기에 남아 있어요");
    });
    $("#copyCode").addEventListener("click", function () {
      copyText($("#codePre").textContent);
    });

    $("#supplyForm").addEventListener("submit", function (e) {
      e.preventDefault();
      addSupply($("#supplyInput").value);
      $("#supplyInput").value = "";
    });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) {
        var n = new Date();
        if (n.getDay() !== now.getDay()) {
          now = n; todayIdx = (n.getDay() + 6) % 7; todayMonday = mondayOf(n);
        }
        render();
      }
    });

    if (cfg().url) { pull(true); flush(); }

    fetch("hiclass.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.events) return;
        HICLASS = d;
        renderEvents();
        renderWeekPlan();
        renderMeals();
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
