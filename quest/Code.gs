/**
 * 우리집 공부퀘스트 ↔ Google Sheets 동기화 (Apps Script)
 * ------------------------------------------------------------------
 * 1) 새 구글 스프레드시트 > 확장 프로그램 > Apps Script
 * 2) 이 코드를 전부 붙여넣고 저장
 * 3) 함수 목록에서 setup 을 한 번 실행 (권한 승인 → '공부퀘스트' 시트 생성)
 * 4) 배포 > 새 배포 > 웹 앱
 *      - 실행 계정 : 나
 *      - 액세스 권한 : 모든 사용자
 * 5) 나온 웹 앱 URL(/exec 로 끝남)을 공부퀘스트 화면의 ⚙️ 구글 시트 연결에 붙여넣기
 * ------------------------------------------------------------------
 * 시트 열: 날짜/주차 | 요일 | 항목 | 상태 | 업데이트 시각 | 내용
 */

var SHEET_NAME = '공부퀘스트';
var HEADERS = ['날짜/주차', '요일', '항목', '상태', '업데이트 시각', '내용'];

/** 시트를 만들고 머리글을 넣습니다. 한 번만 실행하면 됩니다. */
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

/** GET ?week=2026-12-07 → 그 주에 저장된 항목들 */
function doGet(e) {
  var p = (e && e.parameter) || {};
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
  return json_({ ok: true, week: week, count: rows.length, rows: rows });
}

/** POST {action:"save", weekKey, dayKey, itemKey, value, summary, updatedAt} */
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

/** 같은 주차·요일·항목이 있으면 덮어쓰고, 없으면 새 줄로 추가합니다. */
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

/** 전체를 지우고 머리글만 남깁니다 (필요할 때 직접 실행). */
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
