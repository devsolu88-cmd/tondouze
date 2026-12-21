/**
 * ==========================================
 * XL-005 Order Handler - Google Apps Script
 * ==========================================
 * 1) Create/open a Google Spreadsheet and copy its ID from the URL:
 *    https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit
 *    (Use the Spreadsheet ID only, NOT the Apps Script deployment ID / /exec URL)
 * 2) Extensions -> Apps Script; replace Code.gs with this file.
 * 3) Paste the real Spreadsheet ID below (or set Script Property "SPREADSHEET_ID").
 * 4) Save, run setupSheet once, grant permissions.
 * 5) Deploy -> Manage deployments -> Edit -> Version: New version -> Deploy.
 *    Execute as: Me | Who has access: Anyone.
 * 6) Keep the /exec Web App URL in script.js (GOOGLE_SCRIPT_URL).
 */

const SPREADSHEET_ID = "PUT_REAL_GOOGLE_SHEET_ID_HERE";
const SHEET_NAME = "tondouze";

const HEADERS = [
  "Date",
  "Order ID",
  "Customer Name",
  "Phone",
  "City",
  "Address",
  "Product Color",
  "Quantity",
  "Total Price",
  "Notes",
  "Status"
];

const HEADER_ALIASES = {
  "Date": ["date", "تاريخ", "التاريخ"],
  "Order ID": ["order id", "orderid", "رقم الطلب"],
  "Customer Name": ["customer name", "full name", "name", "الاسم", "الاسم الكامل"],
  "Phone": ["phone", "tel", "رقم الهاتف", "الهاتف"],
  "City": ["city", "المدينة"],
  "Address": ["address", "full address", "العنوان", "العنوان بالتفصيل"],
  "Product Color": ["product color", "color", "colour", "اللون"],
  "Quantity": ["quantity", "qty", "الكمية"],
  "Total Price": ["total price", "final total", "total", "المجموع", "المجموع النهائي"],
  "Notes": ["notes", "note", "ملاحظات"],
  "Status": ["status", "order status", "الحالة"]
};

const COL = {
  DATE: 0,
  ORDER_ID: 1,
  NAME: 2,
  PHONE: 3,
  CITY: 4,
  ADDRESS: 5,
  COLOR: 6,
  QTY: 7,
  TOTAL: 8,
  NOTES: 9,
  STATUS: 10
};

const PRICE_ONE = 120;
const PRICE_TWO = 200;
const MAX_QUANTITY = 2;
const MAX_BODY_LENGTH = 12000;
const DUP_WINDOW_MS = 60 * 1000;
const ORDER_STATUS = "New";

const COLOR_ALIASES = {
  "pink": "وردي",
  "وردي": "وردي",
  "rose": "وردي",
  "purple": "بنفسجي",
  "بنفسجي": "بنفسجي",
  "violet": "بنفسجي"
};

function doOptions() {
  return createJsonResponse({ success: true, message: "OK" });
}

function doGet() {
  return createJsonResponse({
    success: true,
    message: "XL-005 Web App is active.",
    spreadsheetConfigured: Boolean(getSpreadsheetId()),
    sheetName: SHEET_NAME,
    headers: HEADERS
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const data = parseIncomingData(e);
    if (!data || data.__error) {
      return fail(data && data.__error ? data.__error : "البيانات غير صالحة أو ناقصة.");
    }

    const validation = validateOrderData(data);
    if (!validation.valid) {
      return fail(validation.message);
    }

    const spreadsheetId = getSpreadsheetId();
    if (!spreadsheetId) {
      return fail("SPREADSHEET_ID غير مضبوط. ضع Google Sheet ID الحقيقي في google-apps-script.gs (وليس Deployment ID).");
    }

    let ss;
    try {
      ss = SpreadsheetApp.openById(spreadsheetId);
    } catch (err) {
      console.error("openById error:", err);
      return fail("تعذر فتح Google Sheet. تأكد أن SPREADSHEET_ID صحيح وأن الحساب لديه صلاحية الوصول.");
    }

    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    try {
      ensureHeaders(sheet);
    } catch (err) {
      console.error("ensureHeaders error:", err);
      return fail("تعذر تجهيز أعمدة الشيت \"" + SHEET_NAME + "\". شغّل setupSheet من Apps Script ثم جرّب من جديد.");
    }
    if (isDuplicateRecentOrder(sheet, validation.order)) {
      return fail("هذا الطلب تسجل من قبل. إلا بغيتي طلب جديد، بدّلي المعلومات.");
    }

    const orderId = generateUniqueOrderId(sheet);
    const now = new Date();
    const order = validation.order;

    sheet.appendRow([
      now,
      orderId,
      order.customerName,
      order.phone,
      order.city,
      order.address,
      order.color,
      order.quantity,
      order.totalPrice,
      order.notes,
      ORDER_STATUS
    ]);

    return createJsonResponse({
      success: true,
      orderId: orderId,
      message: "Order saved successfully",
      color: order.color,
      totalPrice: order.totalPrice,
      totalPriceFormatted: order.totalPrice + " درهم",
      date: now.toISOString()
    });

  } catch (err) {
    console.error("doPost error:", err);
    return fail("وقع خطأ فالخادم ما قدرش يحفظ الطلب. عافاك جرب مرة أخرى من بعد.");
  } finally {
    lock.releaseLock();
  }
}

function fail(description) {
  return createJsonResponse({
    success: false,
    error: String(description),
    message: String(description)
  });
}

function parseIncomingData(e) {
  if (e && e.parameter && Object.keys(e.parameter).length > 0) {
    return e.parameter;
  }

  if (e && e.postData && e.postData.contents) {
    const raw = String(e.postData.contents);
    if (raw.length > MAX_BODY_LENGTH) {
      return { __error: "البيانات كبيرة زيدة." };
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch (ignored) {
      // Fall through to URL-encoded parsing.
    }
    try {
      const params = {};
      raw.split("&").forEach(function (pair) {
        if (!pair) return;
        const parts = pair.split("=");
        const key = decodeURIComponent(parts[0] || "").trim();
        const value = decodeURIComponent((parts.slice(1).join("=") || "").replace(/\+/g, " "));
        if (key) params[key] = value;
      });
      if (Object.keys(params).length > 0) {
        return params;
      }
    } catch (ignored) {
      return null;
    }
  }

  return null;
}

function validateOrderData(data) {
  if (!data || typeof data !== "object") {
    return { valid: false, message: "البيانات غير صالحة أو ناقصة." };
  }

  if (data.website && String(data.website).trim() !== "") {
    return { valid: false, message: "تم رفض الطلب." };
  }

  const customerName = cleanString(data.name || data.customerName, 120);
  const phone = normalizePhoneForStorage(cleanString(data.phone, 30));
  const city = cleanString(data.city, 80);
  const address = cleanString(data.address || data.fullAddress, 300);
  const color = COLOR_ALIASES[cleanString(data.color || data.colorLabel, 20).toLowerCase()] || null;
  const notes = cleanString(data.notes, 500);
  const quantity = Number(data.quantity);
  const totalPrice = Number(data.totalPrice);

  if (customerName.length < 3) {
    return { valid: false, message: "الاسم الكامل قصير." };
  }
  if (!isValidPhone(phone)) {
    return { valid: false, message: "رقم الهاتف غير صحيح." };
  }
  if (city.length < 2) {
    return { valid: false, message: "المدينة مطلوبة." };
  }
  if (address.length < 5) {
    return { valid: false, message: "العنوان بالتفصيل قصير." };
  }
  if (!color) {
    return { valid: false, message: "اللون المختار غير صحيح." };
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    return { valid: false, message: "الكمية غير صالحة. اختاري 1 أو 2." };
  }

  const expectedTotal = quantity === 1 ? PRICE_ONE : PRICE_TWO;
  if (!Number.isFinite(totalPrice) || Math.abs(totalPrice - expectedTotal) > 0.001) {
    return { valid: false, message: "المجموع غير صحيح." };
  }

  return {
    valid: true,
    order: {
      customerName: customerName,
      phone: phone,
      city: city,
      address: address,
      color: color,
      quantity: quantity,
      totalPrice: totalPrice,
      notes: notes,
      clientRef: cleanString(data.clientRef, 60)
    }
  };
}

function cleanString(value, maxLength) {
  if (value === undefined || value === null) return "";
  return String(value).trim().replace(/[\u0000-\u001F\u007F]/g, "").substring(0, maxLength);
}

function normalizePhoneForStorage(phone) {
  let p = String(phone).trim().replace(/[\s\-\.\(\)]/g, "");
  if (p.startsWith("00212")) {
    p = "0" + p.substring(5);
  } else if (p.startsWith("+212")) {
    p = "0" + p.substring(4);
  }
  return p;
}

function isValidPhone(phone) {
  return /^0[67]\d{8}$/.test(phone);
}

function getSpreadsheetId() {
  let configured = String(SPREADSHEET_ID || "").trim();

  // Optional fallback: Script Properties key "SPREADSHEET_ID"
  if (!configured || /PUT_REAL_|PASTE_|YOUR_|HERE|REPLACE_ME/i.test(configured)) {
    try {
      const prop = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
      if (prop && String(prop).trim()) {
        configured = String(prop).trim();
      }
    } catch (err) {
      // Script properties are optional.
    }
  }

  configured = String(configured || "").trim();
  if (!configured) return "";

  // Reject placeholders and common wrong values.
  if (/PUT_REAL_|PASTE_|YOUR_|HERE|REPLACE_ME/i.test(configured)) return "";

  // Reject Apps Script deployment IDs / web app IDs mistakenly used as spreadsheet IDs.
  if (/^AKfycb/i.test(configured)) return "";

  // Reject full URLs; the ID is the segment between /d/ and /edit in a Sheets URL.
  if (/^https?:\/\//i.test(configured) || configured.indexOf("/") !== -1) return "";

  // Basic Google Sheet ID shape check (letters, numbers, - and _)
  if (!/^[A-Za-z0-9_-]{20,}$/.test(configured)) return "";

  return configured;
}

function sameHeaders(existing) {
  if (existing.length < HEADERS.length) return false;
  for (let i = 0; i < HEADERS.length; i++) {
    const actual = String(existing[i] == null ? "" : existing[i]).trim().toLowerCase();
    if (actual !== HEADERS[i].toLowerCase()) return false;
  }
  return true;
}

function mapHeaders(existing) {
  const normalized = existing.map(function (value) {
    return String(value == null ? "" : value).trim().toLowerCase();
  });
  const mapping = {};
  for (let i = 0; i < HEADERS.length; i++) {
    const header = HEADERS[i];
    const aliases = HEADER_ALIASES[header] || [header.toLowerCase()];
    let found = -1;
    for (let j = 0; j < aliases.length; j++) {
      const idx = normalized.indexOf(String(aliases[j]).trim().toLowerCase());
      if (idx >= 0) {
        found = idx;
        break;
      }
    }
    if (found < 0) return null;
    mapping[header] = found;
  }
  return mapping;
}

function ensureHeaders(sheet) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();

  if (lastRow === 0 || lastCol === 0 || lastRow <= 1) {
    writeHeaderRow(sheet);
    return;
  }

  const existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  if (sameHeaders(existing)) {
    formatHeaderRow(sheet);
    return;
  }

  const mapping = mapHeaders(existing);
  if (!mapping) {
    throw new Error("Unsupported headers in sheet " + SHEET_NAME);
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const mapped = rows.map(function (row) {
    return HEADERS.map(function (header) {
      const index = mapping[header];
      return index >= 0 ? row[index] : "";
    });
  });

  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.getRange(2, 1, mapped.length, HEADERS.length).setValues(mapped);
  formatHeaderRow(sheet);
}

function writeHeaderRow(sheet) {
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  formatHeaderRow(sheet);
}

function formatHeaderRow(sheet) {
  sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  sheet.setFrozenRows(1);
  autoResizeColumns(sheet);
}

function autoResizeColumns(sheet) {
  try {
    for (let i = 1; i <= HEADERS.length; i++) {
      sheet.autoResizeColumn(i);
    }
  } catch (err) {
    // Auto-resize can fail on very large sheets.
  }
}

function isDuplicateRecentOrder(sheet, order) {
  if (!order.phone || !order.customerName) return false;

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;

  const startRow = Math.max(2, lastRow - 49);
  const rows = sheet.getRange(startRow, 1, lastRow - startRow + 1, HEADERS.length).getValues();
  const nowMs = Date.now();

  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    const dateValue = row[COL.DATE];
    const rowMs = dateValue instanceof Date ? dateValue.getTime() : new Date(dateValue).getTime();
    if (!Number.isFinite(rowMs) || (nowMs - rowMs) > DUP_WINDOW_MS) continue;

    const samePhone = String(row[COL.PHONE] || "").trim() === order.phone;
    const sameName = String(row[COL.NAME] || "").trim() === order.customerName;
    const sameColor = String(row[COL.COLOR] || "").trim() === order.color;
    const sameQty = Number(row[COL.QTY]) === order.quantity;
    const sameTotal = Number(row[COL.TOTAL]) === order.totalPrice;

    if (samePhone && sameName && sameColor && sameQty && sameTotal) {
      return true;
    }
  }

  return false;
}

function generateUniqueOrderId(sheet) {
  const now = new Date();
  const stamp = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const existing = getExistingOrderIds(sheet);

  for (let i = 0; i < 8; i++) {
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderId = "XL-" + stamp + "-" + random;
    if (!existing.has(orderId)) {
      return orderId;
    }
  }

  return "XL-" + stamp + "-" + Utilities.getUuid().replace(/-/g, "").substring(0, 8).toUpperCase();
}

function getExistingOrderIds(sheet) {
  const lastRow = sheet.getLastRow();
  const ids = new Set();
  if (lastRow < 2) return ids;

  const startRow = Math.max(2, lastRow - 499);
  const values = sheet.getRange(startRow, COL.ORDER_ID + 1, lastRow - startRow + 1, 1).getValues();
  values.forEach(function (row) {
    if (row[0]) ids.add(String(row[0]).trim());
  });
  return ids;
}

function createJsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function setupSheet() {
  const spreadsheetId = getSpreadsheetId();
  if (!spreadsheetId) {
    throw new Error("SPREADSHEET_ID is not configured. Put the real Google Sheet ID in google-apps-script.gs (not the Apps Script deployment ID).");
  }
  const ss = SpreadsheetApp.openById(spreadsheetId);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  ensureHeaders(sheet);
  console.log("setupSheet OK: " + ss.getName() + " / " + SHEET_NAME);
}


