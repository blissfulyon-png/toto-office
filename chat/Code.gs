// 우리집 톡톡 - 가족 채팅방 저장소 (Google Sheets + Apps Script)
// ------------------------------------------------------------------
// 시트: 우리집 가족 채팅방 (ID 1u5aoH-1itCUiw08qHaWe7nSqAgCFGgdU0K19z78kkSU)
// 시트 탭 '메시지' 열: id | ts | sender | text | kind
// 배포: 웹 앱 / 실행 계정 나 / 액세스 권한 모든 사용자
//   GET  ?pin=0406&after=<last_id>  -> 새 메시지 목록
//   POST { pin, sender, text, kind } -> 메시지 저장
// ------------------------------------------------------------------
var SHEET_NAME = '메시지';
var HEADERS = ['id', 'ts', 'sender', 'text', 'kind'];
var PIN = '0406';
var SENDERS = ['엄마', '아빠', '서율'];
var MAX_TEXT = 500;
var TZ = 'Asia/Seoul';
// 작은따옴표 문자(39)와 ISO 시각 포맷
var Q = String.fromCharCode(39);
var ISO_FMT = 'yyyy-MM-dd' + Q + 'T' + Q + 'HH:mm:ssXXX';

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return 'OK';
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    setup();
    sh = ss.getSheetByName(SHEET_NAME);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function iso_(d) {
  return Utilities.formatDate(d, TZ, ISO_FMT);
}

function isoText_(v) {
  if (v instanceof Date) return iso_(v);
  var s = String(v == null ? '' : v);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) && !/(Z|[+-]\d{2}:?\d{2})$/.test(s)) s += '+09:00';
  return s;
}

// 시트가 = + - @ 로 시작하는 글을 수식으로 해석하지 않게 앞에 따옴표를 붙여 저장
function esc_(t) {
  return /^[=+\-@]/.test(t) ? Q + t : t;
}

function unesc_(t) {
  if (t.charAt(0) === Q && /^[=+\-@]/.test(t.slice(1))) return t.slice(1);
  return t;
}

// GET ?pin=0406&after=0 : after 보다 큰 id 의 메시지를 오래된 순으로 반환
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (String(p.pin || '') !== PIN) {
    return json_({ ok: false, code: 403, error: 'wrong pin' });
  }
  try {
    var after = Number(p.after || 0);
    if (!isFinite(after) || after < 0) after = 0;
    var sh = sheet_();
    var last = sh.getLastRow();
    var msgs = [];
    var maxId = 0;
    if (last > 1) {
      var rows = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var id = Number(r[0]);
        if (!isFinite(id) || id <= 0) continue;
        if (id > maxId) maxId = id;
        if (id <= after) continue;
        msgs.push({
          id: id,
          ts: isoText_(r[1]),
          sender: String(r[2] == null ? '' : r[2]),
          text: unesc_(String(r[3] == null ? '' : r[3])),
          kind: String(r[4] == null ? '' : r[4]) || 'text'
        });
      }
    }
    return json_({ ok: true, count: msgs.length, lastId: maxId, now: iso_(new Date()), messages: msgs });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

// POST { pin, sender, text, kind } : 메시지 한 줄 추가
function doPost(e) {
  var lock = null;
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) body = JSON.parse(e.postData.contents);
    else if (e && e.parameter) body = e.parameter;
    if (String(body.pin || '') !== PIN) {
      return json_({ ok: false, code: 403, error: 'wrong pin' });
    }
    var sender = String(body.sender || '');
    if (SENDERS.indexOf(sender) < 0) return json_({ ok: false, error: 'unknown sender' });
    var text = String(body.text == null ? '' : body.text).replace(/\s+$/, '');
    if (!text) return json_({ ok: false, error: 'empty text' });
    if (text.length > MAX_TEXT) text = text.slice(0, MAX_TEXT);
    var kind = String(body.kind || 'text') === 'quick' ? 'quick' : 'text';

    lock = LockService.getScriptLock();
    lock.waitLock(10000);
    var sh = sheet_();
    var last = sh.getLastRow();
    var id = 1;
    if (last > 1) {
      var ids = sh.getRange(2, 1, last - 1, 1).getValues();
      var mx = 0;
      for (var i = 0; i < ids.length; i++) {
        var n = Number(ids[i][0]);
        if (isFinite(n) && n > mx) mx = n;
      }
      id = mx + 1;
    }
    var ts = iso_(new Date());
    sh.appendRow([id, ts, sender, esc_(text), kind]);
    lock.releaseLock();
    lock = null;
    return json_({ ok: true, message: { id: id, ts: ts, sender: sender, text: text, kind: kind }, lastId: id });
  } catch (err) {
    if (lock) {
      try { lock.releaseLock(); } catch (x) {}
    }
    return json_({ ok: false, error: String(err) });
  }
}

// 테스트 정리용: 머리글만 남기고 비움
function clearAll() {
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, HEADERS.length).clearContent();
  return 'OK';
}
