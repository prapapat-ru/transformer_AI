/**
 * Google Drive API Service
 * Handles uploading inspection photos directly into specified Google Drive Folder
 * Folder ID: 1NoKhSPpm0HWpHdLoKuAeay6HnkIeJ-s8
 */

export const DEFAULT_DRIVE_FOLDER_ID = '1NoKhSPpm0HWpHdLoKuAeay6HnkIeJ-s8';

export interface DriveUploadResult {
  id: string;
  name: string;
  webViewLink: string;
  webContentLink?: string;
  thumbnailLink?: string;
}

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
        console.warn(`[Google Drive] HTTP ${response.status}. Retrying in ${delay}ms (Attempt ${attempt}/${maxRetries})...`);
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2; // exponential backoff
        continue;
      }

      return response;
    } catch (err: any) {
      attempt++;
      if (attempt >= maxRetries) throw err;
      console.warn(`[Google Drive] Network error: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise((res) => setTimeout(res, delay));
      delay *= 2;
    }
  }

  throw new Error('Google Drive API request failed after maximum retries');
}

/**
 * Upload a photo file directly to the specified Google Drive folder
 */
export async function uploadPhotoToDrive(
  file: File | Blob,
  fileName: string,
  accessToken: string,
  folderId: string = DEFAULT_DRIVE_FOLDER_ID
): Promise<DriveUploadResult> {
  if (!accessToken) {
    throw new Error('ไม่พบ Access Token สำหรับเชื่อมต่อ Google Drive กรุณาเข้าสู่ระบบอีกครั้ง');
  }

  // 1. Prepare metadata
  const metadata = {
    name: fileName,
    parents: [folderId],
    description: 'รูปถ่ายตรวจสอบหม้อแปลงไฟฟ้า (ระบบ Transformer Inspection System)',
  };

  // 2. Build multipart body
  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  // Read file as ArrayBuffer or Base64
  const fileArrayBuffer = await file.arrayBuffer();
  const fileType = file.type || 'image/jpeg';

  const metadataPart = `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}`;
  const mediaHeader = `\r\n--${boundary}\r\nContent-Type: ${fileType}\r\nContent-Transfer-Encoding: binary\r\n\r\n`;

  const encoder = new TextEncoder();
  const metadataBytes = encoder.encode(metadataPart);
  const mediaHeaderBytes = encoder.encode(mediaHeader);
  const closeDelimiterBytes = encoder.encode(closeDelimiter);

  // Combine into single Uint8Array payload
  const bodyLength = metadataBytes.length + mediaHeaderBytes.length + fileArrayBuffer.byteLength + closeDelimiterBytes.length;
  const combinedBuffer = new Uint8Array(bodyLength);

  let offset = 0;
  combinedBuffer.set(metadataBytes, offset);
  offset += metadataBytes.length;
  combinedBuffer.set(mediaHeaderBytes, offset);
  offset += mediaHeaderBytes.length;
  combinedBuffer.set(new Uint8Array(fileArrayBuffer), offset);
  offset += fileArrayBuffer.byteLength;
  combinedBuffer.set(closeDelimiterBytes, offset);

  // 3. Send upload request with fields to get webViewLink
  const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,thumbnailLink`;

  const response = await resilientFetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: combinedBuffer,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsedMessage = errorText;
    try {
      const errJson = JSON.parse(errorText);
      parsedMessage = errJson.error?.message || errorText;
    } catch {}

    console.error('Google Drive Upload Failed:', response.status, errorText);
    throw new Error(`การอัปโหลดไฟล์ไป Google Drive ล้มเหลว (${response.status}): ${parsedMessage}`);
  }

  const result = await response.json();

  // If webViewLink is not in response, construct standard view link
  const webViewLink = result.webViewLink || `https://drive.google.com/file/d/${result.id}/view`;

  return {
    id: result.id,
    name: result.name || fileName,
    webViewLink: webViewLink,
    webContentLink: result.webContentLink,
    thumbnailLink: result.thumbnailLink,
  };
}

/**
 * Check Google Drive Folder access / info
 */
export async function getDriveFolderInfo(
  folderId: string,
  accessToken: string
): Promise<{ id: string; name: string } | null> {
  try {
    const res = await resilientFetch(
      `https://www.googleapis.com/drive/v3/files/${folderId}?fields=id,name,mimeType`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn('Cannot fetch folder info:', err);
    return null;
  }
}
