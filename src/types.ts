export type InspectionStatus = 'NORMAL' | 'WARNING' | 'CRITICAL';

export interface ChecklistItem {
  id: string;
  label: string;
  category: 'physical' | 'electrical' | 'oil' | 'environment';
  status: 'pass' | 'fail' | 'na';
  note?: string;
}

export interface PhotoData {
  file?: File;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
  base64?: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number | null;
  timestamp?: number;
  address?: string;
}

export interface InspectionFormData {
  transformerId: string;
  transformerType?: string;
  kvaRating?: string;
  inspectionDateTime: string; // ISO or YYYY-MM-DDTHH:mm
  inspectorName: string;
  inspectorEmail: string;
  status: InspectionStatus;
  inspectionResultText: string;
  checklists: { [key: string]: 'pass' | 'fail' | 'na' };
  temperatureOil?: string;
  temperatureWinding?: string;
  loadCurrent?: string;
  coordinates: Coordinates | null;
  photos: PhotoData[];
  additionalNotes?: string;
}

export interface SavedInspectionRecord {
  id: string;
  rowIndex?: number;
  timestamp: string;
  inspectionDateTime: string;
  transformerId: string;
  status: InspectionStatus;
  resultSummary: string;
  latitude: number;
  longitude: number;
  mapLink: string;
  driveFileUrl: string;
  driveFileId?: string;
  inspectorName: string;
  inspectorEmail: string;
  kvaRating?: string;
  temperature?: string;
  rawValues?: string[];
}

export interface UploadProgress {
  step: 'idle' | 'uploading_photo' | 'updating_sheet' | 'completed' | 'error';
  percent: number;
  message: string;
  error?: string;
}
