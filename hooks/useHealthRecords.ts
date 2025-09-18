import { useState, useEffect, useCallback } from 'react';
import type { HealthRecord } from '../types';
import { initDB, getAllRecordsDB, addRecordDB, deleteRecordDB, updateRecordDB } from '../utils/db';


export const useHealthRecords = () => {
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initialize = async () => {
      try {
        await initDB();
        const storedRecords = await getAllRecordsDB();
        setRecords(storedRecords);
      } catch (error) {
        console.error('Failed to initialize and load records from DB:', error);
      } finally {
         setIsInitialized(true);
      }
    };

    initialize();
  }, []);


  const addRecord = useCallback(async <T extends HealthRecord>(newRecord: Omit<T, 'id'>) => {
    const recordWithId = { ...newRecord, id: new Date().toISOString() + Math.random() } as T;
    try {
        await addRecordDB(recordWithId);
        // Add to the top of the list for immediate UI update
        setRecords(prevRecords => [recordWithId, ...prevRecords]);
    } catch (error) {
        console.error("Failed to add record to DB", error);
        // In a real app, you might want to show an error notification to the user here
    }
  }, []);

  const deleteRecord = useCallback(async (id: string) => {
     try {
        await deleteRecordDB(id);
        setRecords(prevRecords => prevRecords.filter(record => record.id !== id));
     } catch (error) {
        console.error("Failed to delete record from DB", error);
     }
  }, []);

  const updateRecord = useCallback(async (id: string, updatedData: Partial<HealthRecord>) => {
    const originalRecord = records.find(r => r.id === id);
    if (!originalRecord) {
        console.error("Record to update not found in state:", id);
        return;
    }
    
    const updatedRecord = { ...originalRecord, ...updatedData } as HealthRecord;

    try {
        await updateRecordDB(updatedRecord);
        setRecords(prevRecords =>
          prevRecords.map(record =>
            record.id === id ? updatedRecord : record
          )
        );
    } catch (error) {
        console.error("Failed to update record in DB", error);
    }
  }, [records]);


  return { records, addRecord, deleteRecord, updateRecord, isInitialized };
};
