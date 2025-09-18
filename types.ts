export interface BloodPressureRecord {
  id: string;
  type: 'BP';
  timestamp: string;
  sys: number;
  dia: number;
  pul: number;
  imageUrl: string; 
}

export interface MedicationRecord {
  id: string;
  type: 'MED';
  timestamp: string;
}

export type HealthRecord = BloodPressureRecord | MedicationRecord;

export interface ExtractedBpData {
  sys: number;
  dia: number;
  pul: number;
  labels: {
    sys: string;
    dia: string;
    pul: string;
  };
}
