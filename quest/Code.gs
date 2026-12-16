// 우리집 공부퀘스트 <-> Google Sheets 동기화 (Apps Script)
// ------------------------------------------------------------------
// 1) 새 구글 스프레드시트 > 확장 프로그램 > Apps Script
// 2) 이 코드를 전부 붙여넣고 저장
// 3) 함수 목록에서 setup 을 한 번 실행 (권한 승인 > '공부퀘스트' 시트 생성)
//    - 02. 율 캘린더 일정도 읽으므로 구글 캘린더 권한 승인이 함께 뜹니다.
// 4) 배포 > 새 배포 > 웹 앱
//      - 실행 계정 : 나
//      - 액세스 권한 : 모든 사용자
// 5) 나온 웹 앱 URL(/exec 로 끝남)을 공부퀘스트 화면의 구글 시트 연결에 붙여넣기
// 6) 코드를 고친 뒤에는 배포 관리 > 수정 > 새 버전으로 다시 배포해야 반영됩니다.
// ------------------------------------------------------------------
// 시트 열: 날짜/주차 | 요일 | 항목 | 상태 | 업데이트 시각 | 내용

var SHEET_NAME = '공부퀘스트';
var HEADERS = ['날짜/주차', '요일', '항목', '상태', '업데이트 시각', '내용'];

// 율이 일정을 읽어 올 캘린더 — 공개 웹 앱이므로 이 캘린더 하나만 읽는다.
var YUL_CALENDAR_ID = 'loi8norrbhks2a4r7hbf1qqh7k@group.calendar.google.com';
var EVENTS_TZ = 'Asia/Seoul';
var EVENTS_PAST_DAYS = 14;
var EVENTS_FUTURE_DAYS = 30;
var EVENTS_MAX = 200;

// 시트를 만들고 머리글을 넣습니다. 한 번만 실행하면 됩니다.
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 110);
    sh.setColumnWidth(2, 74);
    sh.setColumnWidth(3, 160);
    sh.setColumnWidth(4, 74);
    sh.setColumnWidth(5, 170);
    sh.setColumnWidth(6, 260);
  }
  return 'OK';
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    setup();
    sh = ss.getSheetByName(SHEET_NAME);
  }
  return sh;
}

// GET ?week=2026-12-07 : 그 주에 저장된 항목들 + 02. 율 캘린더 일정
// GET ?action=events    : 02. 율 캘린더 일정만
function doGet(e) {
  var p = (e && e.parameter) || {};
  var action = String(p.action || '');
  if (action === 'events') {
    var only = yulEvents_();
    return json_({ ok: true, eventsOk: only.ok, events: only.events });
  }
  var week = String(p.week || '');
  var sh = getSheet_();
  var last = sh.getLastRow();
  var rows = [];
  if (last > 1) {
    var values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      if (!r[0]) continue;
      var wk = toText_(r[0]);
      if (week && wk !== week && wk !== 'supply') continue;
      rows.push({
        weekKey: wk,
        dayKey: toText_(r[1]),
        itemKey: toText_(r[2]),
        value: isTrue_(r[3]),
        updatedAt: toIso_(r[4]),
        summary: toText_(r[5])
      });
    }
  }
  var yul = yulEvents_();
  return json_({ ok: true, week: week, count: rows.length, rows: rows, eventsOk: yul.ok, events: yul.events, eventsError: String(yul.err || '') });
}

// ------------------------------------------------------------------
// 02. 율 캘린더 일정 읽기 (오늘 기준 -14일 ~ +30일)
//   - 공개 엔드포인트라 YUL_CALENDAR_ID 한 곳만 읽고,
//     날짜·끝날짜·제목·시간대만 돌려준다 (설명·위치·참석자 등은 내보내지 않음)
//   - 날짜는 Asia/Seoul 기준, end는 '마지막 날 포함'(앱의 date <= d <= end 비교에 맞춤)
//   - 반환: [{date, end, title, timeLabel}]
// ------------------------------------------------------------------
function yulEvents_() {
  var errs = [];
  try {
    var cal = CalendarApp.getCalendarById(YUL_CALENDAR_ID);
    if (!cal) return { ok: false, err: 'calendar not found', events: [] };

    var todayStr = Utilities.formatDate(new Date(), EVENTS_TZ, 'yyyy-MM-dd');
    var base = new Date(todayStr + 'T00:00:00+09:00');
    var startStr = dayStr_(base.getTime() - EVENTS_PAST_DAYS * 86400000);
    var endStr = dayStr_(base.getTime() + EVENTS_FUTURE_DAYS * 86400000);
    // 여러 날 일정이 창 시작 전에 시작한 경우까지 잡히도록 조회 범위는 조금 넓게
    var qFrom = new Date(base.getTime() - (EVENTS_PAST_DAYS + 7) * 86400000);
    var qTo = new Date(base.getTime() + (EVENTS_FUTURE_DAYS + 7) * 86400000);

    var timed = [];
    try { timed = cal.getEvents(qFrom, qTo) || []; } catch (e1) { errs.push('getEvents: ' + e1); }
    var allDay = [];
    try { allDay = cal.getAllDayEvents(qFrom, qTo) || []; } catch (e2) { errs.push('getAllDayEvents: ' + e2); }
    var raw = timed.concat(allDay);
    var out = [], seen = {};
    for (var i = 0; i < raw.length; i++) {
      var ev = raw[i];
      if (!ev) continue;
      var id = '';
      try { id = String(ev.getId() || ''); } catch (e0) { id = ''; }
      var item = eventItem_(ev);
      if (!item) continue;
      if (item.end < startStr || item.date > endStr) continue;
      var key = id + '|' + item.date + '|' + item.end + '|' + item.timeLabel + '|' + item.title;
      if (seen[key]) continue;
      seen[key] = 1;
      out.push(item);
    }
    out.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.timeLabel !== b.timeLabel) return a.timeLabel < b.timeLabel ? -1 : 1;
      return a.title < b.title ? -1 : (a.title > b.title ? 1 : 0);
    });
    if (out.length > EVENTS_MAX) out = out.slice(0, EVENTS_MAX);
    return { ok: true, events: out, err: errs.join(' | ') };
  } catch (err) {
    errs.push(String(err));
    return { ok: false, err: errs.join(' | '), events: [] };
  }
}

function dayStr_(ms) {
  return Utilities.formatDate(new Date(ms), EVENTS_TZ, 'yyyy-MM-dd');
}

// CalendarApp 이벤트 하나 -> {date, end, title, timeLabel} (형식이 이상하면 null)
function eventItem_(ev) {
  try {
    var title = String(ev.getTitle() == null ? '' : ev.getTitle()).replace(/\s+/g, ' ').trim();
    if (!title) return null;
    var s = ev.getStartTime(), e = ev.getEndTime();
    if (!s || !e || isNaN(s.getTime()) || isNaN(e.getTime())) return null;

    var date, end, timeLabel;
    if (ev.isAllDayEvent()) {
      date = Utilities.formatDate(s, EVENTS_TZ, 'yyyy-MM-dd');
      // 구글 종일 일정의 종료일은 '다음 날'(제외) -> 마지막 날로 바꾼다
      var ex = Utilities.formatDate(e, EVENTS_TZ, 'yyyy-MM-dd');
      end = dayStr_(new Date(ex + 'T00:00:00+09:00').getTime() - 86400000);
      if (end < date) end = date;
      timeLabel = '종일';
    } else {
      date = Utilities.formatDate(s, EVENTS_TZ, 'yyyy-MM-dd');
      var endClock = Utilities.formatDate(e, EVENTS_TZ, 'HHmm');
      var endDate = Utilities.formatDate(e, EVENTS_TZ, 'yyyy-MM-dd');
      if (endClock === '0000') endDate = dayStr_(new Date(endDate + 'T00:00:00+09:00').getTime() - 86400000);
      end = endDate < date ? date : endDate;
      var sClock = Utilities.formatDate(s, EVENTS_TZ, 'HH:mm');
      var eShow = endClock === '0000' ? '24:00' : Utilities.formatDate(e, EVENTS_TZ, 'HH:mm');
      if (end === date) {
        timeLabel = sClock + '~' + eShow;
      } else {
        timeLabel = Utilities.formatDate(s, EVENTS_TZ, 'M/d') + ' ' + sClock + ' ~ ' +
          Utilities.formatDate(e, EVENTS_TZ, 'M/d') + ' ' + (endClock === '0000' ? '00:00' : eShow);
      }
    }
    return { date: date, end: end, title: title, timeLabel: timeLabel };
  } catch (err2) {
    return null;
  }
}

// POST {action:'save', weekKey, dayKey, itemKey, value, summary, updatedAt}
function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) body = JSON.parse(e.postData.contents);
    else if (e && e.parameter) body = e.parameter;

    var action = String(body.action || 'save');
    if (action === 'save') {
      var row = upsert_(body);
      return json_({ ok: true, saved: true, itemKey: String(body.itemKey || ''), row: row });
    }
    if (action === 'list') {
      return doGet({ parameter: { week: String(body.weekKey || '') } });
    }
    return json_({ ok: false, error: 'unknown action: ' + action });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

// 같은 주차/요일/항목이 있으면 덮어쓰고, 없으면 새 줄로 추가합니다.
function upsert_(b) {
  var sh = getSheet_();
  var wk = String(b.weekKey || '');
  var dk = String(b.dayKey || '');
  var ik = String(b.itemKey || '');
  if (!wk || !ik) throw new Error('weekKey와 itemKey가 필요합니다');

  var val = isTrue_(b.value);
  var ts = b.updatedAt ? new Date(b.updatedAt) : new Date();
  if (isNaN(ts.getTime())) ts = new Date();

  var row = [wk, dk, ik, val ? '완료' : '미완료', ts, String(b.summary || '')];
  var last = sh.getLastRow();
  var found = 0;

  if (last > 1) {
    var keys = sh.getRange(2, 1, last - 1, 3).getValues();
    for (var i = 0; i < keys.length; i++) {
      if (toText_(keys[i][0]) === wk && toText_(keys[i][1]) === dk && toText_(keys[i][2]) === ik) {
        found = i + 2;
        break;
      }
    }
  }

  if (found) sh.getRange(found, 1, 1, row.length).setValues([row]);
  else {
    sh.appendRow(row);
    found = sh.getLastRow();
  }
  SpreadsheetApp.flush();
  return found;
}

// 전체를 지우고 머리글만 남깁니다 (필요할 때 직접 실행).
function clearAll() {
  var sh = getSheet_();
  sh.clear();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  return 'cleared';
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function toText_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v == null ? '' : v).trim();
}

function toIso_(v) {
  if (v instanceof Date) return v.toISOString();
  return String(v == null ? '' : v).trim();
}

function isTrue_(v) {
  if (v === true || v === 1) return true;
  var s = String(v == null ? '' : v).trim().toLowerCase();
  return s === 'true' || s === '1' || s === '완료' || s === 'o' || s === 'y' || s === 'yes';
}
