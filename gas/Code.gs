/**
 * 抽牌選號器_網頁轉盤看手氣lucky — 選用 Google Apps Script 雲端安全備份模組
 * 遵守系統開發 5 大原則：
 * - Principle #2: 敏感密碼雲端比對 (PropertiesService SHA-256)、試算表 ID 白名單鎖定、輸入消毒
 * - Principle #3: 軟刪除機制 (is_deleted / deleted_at 欄位) + clasp 雙向版控
 * - Principle #4: 零花費 (僅用免費 GAS + Google Sheets + Google Drive)
 */

const SHEET_NAME_BACKUP = 'LuckyPickerBackups';

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'LuckyPickerGAS', status: 'ready' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const req = JSON.parse(raw);

    // 1. 白名單鎖定 Spreadsheet ID
    if (!isAllowedSpreadsheet_(req.spreadsheetId)) {
      return jsonResponse_({ ok: false, error: '試算表 ID 未通過白名單驗證' });
    }

    // 2. 敏感密碼僅在雲端 ScriptProperties 比對 (SHA-256 加鹽雜湊)
    if (!verifyAdminPin_(req.pin)) {
      return jsonResponse_({ ok: false, error: '管理員 PIN 碼錯誤或尚未設定' });
    }

    const ss = SpreadsheetApp.openById(req.spreadsheetId);
    let sheet = ss.getSheetByName(SHEET_NAME_BACKUP);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME_BACKUP);
      sheet.appendRow(['id', 'updated_at', 'backup_json', 'is_deleted', 'deleted_at']);
    }

    if (req.action === 'push') {
      if (typeof req.backupJson !== 'string' || req.backupJson.length > 48000) {
        return jsonResponse_({ ok: false, error: '備份資料超過單格上限或格式無效' });
      }
      const id = 'bk_' + Date.now();
      sheet.appendRow([id, new Date().toISOString(), req.backupJson, false, '']);
      return jsonResponse_({ ok: true, id: id });
    }

    if (req.action === 'pull') {
      const values = sheet.getDataRange().getValues();
      for (let i = values.length - 1; i >= 1; i--) {
        const isDeleted = values[i][3] === true || values[i][3] === 'TRUE';
        if (!isDeleted && values[i][2]) {
          return jsonResponse_({ ok: true, backupJson: String(values[i][2]), updatedAt: String(values[i][1]) });
        }
      }
      return jsonResponse_({ ok: false, error: '試算表尚無有效備份' });
    }

    return jsonResponse_({ ok: false, error: '不支援的操作指令' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: '伺服器處理失敗: ' + String(err.message || err) });
  }
}

function isAllowedSpreadsheet_(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{20,80}$/.test(id)) return false;
  const props = PropertiesService.getScriptProperties();
  const whitelistRaw = props.getProperty('ALLOWED_SPREADSHEET_IDS') || '';
  const list = whitelistRaw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  return list.indexOf(id) !== -1;
}

function verifyAdminPin_(pin) {
  if (typeof pin !== 'string' || !pin) return false;
  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty('ADMIN_PIN_SALT') || '';
  const expectedHash = props.getProperty('ADMIN_PIN_HASH') || '';
  if (!salt || !expectedHash) return false;
  const actualHash = sha256Hex_(salt + ':' + pin);
  return constantTimeEquals_(actualHash, expectedHash);
}

function sha256Hex_(input) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8);
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function constantTimeEquals_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * 首次部署請在 GAS 編輯器手動執行一次此函式完成白名單與 PIN 初始化（勿寫死真實密碼於程式碼）
 */
function setupSecurityProperties(spreadsheetId, plainPin) {
  if (!spreadsheetId || !plainPin) throw new Error('請傳入 spreadsheetId 與 plainPin');
  const salt = Utilities.getUuid();
  const hash = sha256Hex_(salt + ':' + plainPin);
  PropertiesService.getScriptProperties().setProperties({
    ALLOWED_SPREADSHEET_IDS: String(spreadsheetId).trim(),
    ADMIN_PIN_SALT: salt,
    ADMIN_PIN_HASH: hash
  });
}
