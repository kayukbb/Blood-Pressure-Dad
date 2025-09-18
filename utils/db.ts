import type { HealthRecord } from '../types';

const DB_NAME = 'HealthTrackerDB';
const STORE_NAME = 'records';
const DB_VERSION = 1;

let db: IDBDatabase;

export const initDB = (): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    // Prevent errors in non-browser environments during SSR
    if (typeof indexedDB === 'undefined') {
        console.warn('IndexedDB is not available.');
        return reject(false);
    }
      
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('Error opening IndexedDB:', request.error);
      reject(false);
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(true);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
};

export const addRecordDB = (record: HealthRecord): Promise<HealthRecord> => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.add(record);

    request.onsuccess = () => resolve(record);
    request.onerror = () => {
        console.error('Error adding record:', request.error);
        reject(request.error)
    };
  });
};

export const getAllRecordsDB = (): Promise<HealthRecord[]> => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
        // Sort by timestamp descending to show newest first
        const sortedRecords = request.result.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        resolve(sortedRecords);
    }
    request.onerror = () => {
        console.error('Error getting all records:', request.error);
        reject(request.error)
    };
  });
};

export const deleteRecordDB = (id: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve(id);
    request.onerror = () => {
        console.error('Error deleting record:', request.error);
        reject(request.error);
    };
  });
};


export const updateRecordDB = (record: HealthRecord): Promise<HealthRecord> => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(record);

    request.onsuccess = () => resolve(record);
    request.onerror = () => {
        console.error('Error updating record:', request.error);
        reject(request.error);
    };
  });
};
