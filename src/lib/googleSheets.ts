import { InspectionFormData, SavedInspectionRecord, InspectionStatus } from '../types';

export const DEFAULT_SHEET_ID = '1NY3uzQddmiLfuXUI6tD32SFsvhYWtT-Aay86Mv4cUQ0';

export const SHEET_COLUMNS = [
  'วันที่บันทึก (Timestamp)',
  'วันและเวลาตรวจสอบ',
  'หมายเลขหม้อแปลง (Transformer ID)',
  'ผลการตรวจสอบ (Status)',
  'รายละเอียดผลการตรวจสอบ',
  'ละติจูด (Latitude)',
  'ลองจิจูด (Longitude)',
  'ลิงก์แผนที่ (Google Maps)',
  'ลิงก์รูปถ่าย (Google Drive Photo)',
  'ชื่อผู้ตรวจสอบ',
  'อีเมลผู้ตรวจสอบ',
  'ผลการตรวจรายการย่อย (Checklist)',
  'หมายเหตุเพิ่มเติม',
];

/**
 * Resilient fetch with Exponential Backoff & Retry
 */
async function resilientFetch(
  url: string,
  options: RequestInit,
  maxRetries = 3,
  initialDelayMs = 1000
): Promise<Response> {
  let attempt = 0;
  let delay = initialDelayMs;

  while (attempt < maxRetries) {
    try {
      const response = await fetch(url, options);

      // If Rate limited (429) or Server Unavailable (503/500), retry with backoff
      if (response.status === 429 || response.status === 503 || response.status === 502) {
        attempt++;
        if (attempt >= maxRetries) return response;
        console.warn(`[Google Sheets] HTTP ${response.status}. Retrying in ${delay}ms (Attempt ${attempt}/${maxRetries})...`);
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2;
        continue;
      }

      return response;
    } catch (err: any) {
      attempt++;
      if (attempt >= maxRetries) throw err;
      console.warn(`[Google Sheets] Network error: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise((res) => setTimeout(res, delay));
      delay *= 2;
    }
  }

  throw new Error('Google Sheets API request failed after maximum retries');
}

/**
 * Fetch spreadsheet metadata to get the first sheet's title
 */
export async function getFirstSheetTitle(
  spreadsheetId: string,
  accessToken: string
): Promise<string> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`;
  const response = await resilientFetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`ไม่สามารถเปิดสเปรดชีตได้ (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  if (data.sheets && data.sheets.length > 0) {
    return data.sheets[0].properties.title;
  }
  return 'Sheet1';
}

/**
 * Check if the sheet has header row. If not, write headers.
 */
export async function ensureHeaderRow(
  spreadsheetId: string,
  sheetTitle: string,
  accessToken: string
): Promise<void> {
  const range = `'${sheetTitle}'!A1:M1`;
  const checkUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;

  const checkRes = await resilientFetch(checkUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (checkRes.ok) {
    const data = await checkRes.json();
    if (data.values && data.values.length > 0 && data.values[0].length > 0) {
      // Header already exists
      return;
    }
  }

  // Write header row
  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  await resilientFetch(updateUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range: range,
      majorDimension: 'ROWS',
      values: [SHEET_COLUMNS],
    }),
  });
}

/**
 * Append an inspection record row to Google Sheets
 */
export async function appendInspectionToSheet(
  data: InspectionFormData,
  driveFileUrl: string,
  accessToken: string,
  spreadsheetId: string = DEFAULT_SHEET_ID
): Promise<{ updatedRange: string }> {
  if (!accessToken) {
    throw new Error('ไม่พบ Access Token สำหรับเชื่อมต่อ Google Sheets กรุณาเข้าสู่ระบบ');
  }

  // 1. Get first sheet name
  const sheetTitle = await getFirstSheetTitle(spreadsheetId, accessToken);

  // 2. Ensure header row is set
  try {
    await ensureHeaderRow(spreadsheetId, sheetTitle, accessToken);
  } catch (headerErr) {
    console.warn('Could not auto-write header:', headerErr);
  }

  // 3. Format inspection data
  const nowStr = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
  const inspectionDateTimeFormatted = data.inspectionDateTime ? 
    new Date(data.inspectionDateTime).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) : nowStr;

  const statusLabel = 
    data.status === 'NORMAL' ? '🟢 สภาพปกติ (Normal)' :
    data.status === 'WARNING' ? '🟡 ผิดปกติเล็กน้อย/ต้องเฝ้าระวัง (Warning)' :
    '🔴 ชำรุด/วิกฤตอันตราย (Critical)';

  const lat = data.coordinates?.latitude || '';
  const lng = data.coordinates?.longitude || '';
  const mapLink = (lat && lng) ? `https://www.google.com/maps?q=${lat},${lng}` : '';

  // Format checklist summary
  const checklistSummary = Object.entries(data.checklists)
    .map(([key, val]) => `${key}: ${val === 'pass' ? 'ผ่าน' : val === 'fail' ? 'ไม่ผ่าน' : 'N/A'}`)
    .join(' | ');

  const rowValues = [
    nowStr,                                  // A: Timestamp
    inspectionDateTimeFormatted,             // B: Inspection Date & Time
    data.transformerId.trim(),               // C: Transformer ID
    statusLabel,                             // D: Status
    data.inspectionResultText.trim(),        // E: Findings text
    lat ? String(lat) : '',                  // F: Latitude
    lng ? String(lng) : '',                  // G: Longitude
    mapLink,                                 // H: Maps link
    driveFileUrl,                            // I: Google Drive Photo link
    data.inspectorName || 'เจ้าหน้าที่ตรวจสอบ',// J: Inspector Name
    data.inspectorEmail || '',               // K: Inspector Email
    checklistSummary || '-',                 // L: Checklist items
    data.additionalNotes?.trim() || '-',     // M: Additional notes
  ];

  // 4. Append row to Google Sheets
  const appendRange = `'${sheetTitle}'!A:M`;
  const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const response = await resilientFetch(appendUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range: appendRange,
      majorDimension: 'ROWS',
      values: [rowValues],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsedMessage = errorText;
    try {
      const errJson = JSON.parse(errorText);
      parsedMessage = errJson.error?.message || errorText;
    } catch {}
    throw new Error(`บันทึกลง Google Sheets ไม่สำเร็จ (${response.status}): ${parsedMessage}`);
  }

  const result = await response.json();
  return {
    updatedRange: result.updates?.updatedRange || `${sheetTitle}!A:M`,
  };
}

/**
 * Fetch all inspection records from Google Sheets
 */
export async function fetchInspectionRecords(
  accessToken: string,
  spreadsheetId: string = DEFAULT_SHEET_ID
): Promise<SavedInspectionRecord[]> {
  if (!accessToken) {
    return [];
  }

  const sheetTitle = await getFirstSheetTitle(spreadsheetId, accessToken);
  const range = `'${sheetTitle}'!A1:M500`;
  const fetchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;

  const response = await resilientFetch(fetchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    console.error('Fetch sheets error:', response.status);
    return [];
  }

  const data = await response.json();
  const rows: string[][] = data.values || [];

  if (rows.length <= 1) {
    // Only header or empty
    return [];
  }

  // Determine if first row is header
  const dataRows = rows.slice(1);
  const records: SavedInspectionRecord[] = [];

  dataRows.forEach((row, index) => {
    if (!row || row.length === 0 || !row[2]) return; // Skip empty rows

    const timestamp = row[0] || '';
    const inspectionDateTime = row[1] || '';
    const transformerId = row[2] || 'ไม่ระบุ';
    const statusText = row[3] || '';
    const resultSummary = row[4] || '';
    const lat = parseFloat(row[5]) || 0;
    const lng = parseFloat(row[6]) || 0;
    const mapLink = row[7] || (lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : '');
    const driveFileUrl = row[8] || '';
    const inspectorName = row[9] || '';
    const inspectorEmail = row[10] || '';

    let status: InspectionStatus = 'NORMAL';
    if (statusText.includes('วิกฤต') || statusText.includes('Critical') || statusText.includes('🔴')) {
      status = 'CRITICAL';
    } else if (statusText.includes('ผิดปกติ') || statusText.includes('Warning') || statusText.includes('🟡')) {
      status = 'WARNING';
    }

    records.push({
      id: `record-${index + 1}-${Date.now()}`,
      rowIndex: index + 2,
      timestamp,
      inspectionDateTime,
      transformerId,
      status,
      resultSummary,
      latitude: lat,
      longitude: lng,
      mapLink,
      driveFileUrl,
      inspectorName,
      inspectorEmail,
      rawValues: row,
    });
  });

  // Return records sorted with newest first
  return records.reverse();
}
