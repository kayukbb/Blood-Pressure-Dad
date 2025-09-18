import React, { useState, useCallback, useEffect } from 'react';
import { getAiAdvice } from '../services/geminiService';
import type { HealthRecord, BloodPressureRecord } from '../types';
import { HistoryGraph } from './HistoryGraph';

interface AnalyticsProps {
  records: HealthRecord[];
  deleteRecord: (id: string) => void;
  updateRecord: (id: string, updatedData: Partial<HealthRecord>) => void;
  showNotification: (message: string, type: 'success' | 'error') => void;
}

// Icons
const PillIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor"><path d="M10 3.5a1.5 1.5 0 011.5 1.5v1.5H10a2 2 0 104 0h1.5a1.5 1.5 0 011.5 1.5v1.5a2 2 0 11-4 0V8.5a1.5 1.5 0 01-1.5-1.5v-1.5A1.5 1.5 0 0110 3.5zM8.5 7H10a.5.5 0 000-1H8.5a1.5 1.5 0 00-1.5 1.5v1.5a2 2 0 11-4 0V8.5A1.5 1.5 0 014.5 7h1.5a.5.5 0 000-1H4.5A1.5 1.5 0 003 7.5v1.5a2 2 0 104 0v-1.5A1.5 1.5 0 005.5 6H7a.5.5 0 010 1H5.5A.5.5 0 015 6.5v1.5a1 1 0 102 0v-1.5a.5.5 0 01.5-.5H8a.5.5 0 010 1H7.5A.5.5 0 007 8.5v1.5a1 1 0 102 0v-1.5A.5.5 0 008.5 7zM10 12.5a1.5 1.5 0 011.5 1.5v1.5a2 2 0 11-4 0V14a1.5 1.5 0 011.5-1.5z" /></svg>
);
const HeartRateIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
);
const TrashIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" /></svg>
);
const EditIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
);
const Spinner: React.FC = () => (
    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
);

const toDateTimeLocal = (isoString: string): string => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const tzoffset = date.getTimezoneOffset() * 60000;
    const localISOTime = new Date(date.getTime() - tzoffset).toISOString().slice(0, 16);
    return localISOTime;
};

const fromDateTimeLocal = (localString: string): string => {
    if (!localString) return new Date().toISOString();
    return new Date(localString).toISOString();
};


const formatTimestamp = (isoString: string): string => {
  return new Date(isoString).toLocaleString('zh-HK', {
    timeZone: 'Asia/Hong_Kong',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const RecordItem: React.FC<{ record: HealthRecord, onDelete: (id: string) => void, onEdit: (record: HealthRecord) => void }> = ({ record, onDelete, onEdit }) => {
  const isBP = record.type === 'BP';
  const bpRecord = isBP ? (record as BloodPressureRecord) : null;

  const handleDelete = () => {
    if (window.confirm('您確定要刪除這條記錄嗎？')) {
      onDelete(record.id);
    }
  };
  
  return (
    <li className="flex items-center space-x-4 p-4 bg-white rounded-lg shadow-sm">
      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${isBP ? 'bg-green-100 text-green-600' : 'bg-green-100 text-green-600'}`}>
        {isBP ? <HeartRateIcon className="w-6 h-6" /> : <PillIcon className="w-6 h-6" />}
      </div>
      <div className="flex-1">
        <div className="font-semibold text-gray-800">{isBP ? '血壓記錄' : '服藥記錄'}</div>
        <div className="text-sm text-gray-500">{formatTimestamp(record.timestamp)}</div>
      </div>
      {bpRecord && (
        <div className="hidden sm:flex items-center space-x-4 text-sm text-right">
          <div><span className="font-semibold">{bpRecord.sys}</span><span className="text-gray-500">/收縮壓</span></div>
          <div><span className="font-semibold">{bpRecord.dia}</span><span className="text-gray-500">/舒張壓</span></div>
          <div><span className="font-semibold">{bpRecord.pul}</span><span className="text-gray-500">/脈搏</span></div>
        </div>
      )}
      <div className="flex items-center space-x-2">
        <button onClick={() => onEdit(record)} aria-label="Edit record" className="text-gray-400 hover:text-green-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 rounded-full p-1 transition-colors">
            <EditIcon className="w-5 h-5" />
        </button>
        <button onClick={handleDelete} aria-label="Delete record" className="text-gray-400 hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 rounded-full p-1 transition-colors">
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>
    </li>
  );
};

const EditRecordModal: React.FC<{ record: HealthRecord, onSave: (id: string, data: Partial<HealthRecord>) => void, onCancel: () => void }> = ({ record, onSave, onCancel }) => {
    const isBP = record.type === 'BP';
    const bpRecord = isBP ? (record as BloodPressureRecord) : null;

    const [timestamp, setTimestamp] = useState(record.timestamp);
    const [bpData, setBpData] = useState({
        sys: bpRecord?.sys ?? 0,
        dia: bpRecord?.dia ?? 0,
        pul: bpRecord?.pul ?? 0,
    });

    const handleBpChange = (field: 'sys' | 'dia' | 'pul', value: string) => {
        const numericValue = parseInt(value, 10);
        if (!isNaN(numericValue)) {
            setBpData(prev => ({ ...prev, [field]: numericValue }));
        }
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        const updatedData: Partial<HealthRecord> = { timestamp };
        if (isBP) {
            Object.assign(updatedData, bpData);
        }
        onSave(record.id, updatedData);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <form onSubmit={handleSave}>
                    <div className="p-6">
                        <h3 className="text-xl font-semibold text-gray-800 mb-4">編輯記錄</h3>
                        <div className="space-y-4">
                             <div>
                                <label className="text-sm text-gray-600 block mb-1">記錄時間</label>
                                <input type="datetime-local" value={toDateTimeLocal(timestamp)} onChange={e => setTimestamp(fromDateTimeLocal(e.target.value))} className="w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500" />
                            </div>
                            {isBP && (
                                <>
                                    <div>
                                        <label className="text-sm text-gray-600 block mb-1">收縮壓 (mmHg)</label>
                                        <input type="number" value={bpData.sys} onChange={e => handleBpChange('sys', e.target.value)} className="w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500" />
                                    </div>
                                    <div>
                                        <label className="text-sm text-gray-600 block mb-1">舒張壓 (mmHg)</label>
                                        <input type="number" value={bpData.dia} onChange={e => handleBpChange('dia', e.target.value)} className="w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500" />
                                    </div>
                                    <div>
                                        <label className="text-sm text-gray-600 block mb-1">脈搏 (/min)</label>
                                        <input type="number" value={bpData.pul} onChange={e => handleBpChange('pul', e.target.value)} className="w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500" />
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                    <div className="bg-gray-50 px-6 py-3 flex justify-end space-x-3 rounded-b-xl">
                        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400">
                            取消
                        </button>
                        <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                            儲存更新
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};


export const Analytics: React.FC<AnalyticsProps> = ({ records, deleteRecord, updateRecord, showNotification }) => {
  const [advice, setAdvice] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'graph' | 'list'>('graph');
  const [recordToEdit, setRecordToEdit] = useState<HealthRecord | null>(null);

  const bpRecords = records.filter(r => r.type === 'BP') as BloodPressureRecord[];

  useEffect(() => {
      if (bpRecords.length < 2) {
          setView('list');
      } else if(view !== 'list') { // Only default to graph if user hasn't selected list
          setView('graph');
      }
  }, [records, bpRecords.length]);


  const handleGetAdvice = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setAdvice('');
    try {
      const result = await getAiAdvice(records);
      setAdvice(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '發生未知錯誤。');
    } finally {
      setIsLoading(false);
    }
  }, [records]);
  
  const handleEdit = (record: HealthRecord) => {
      setRecordToEdit(record);
  };
  
  const handleUpdate = (id: string, data: Partial<HealthRecord>) => {
      updateRecord(id, data);
      showNotification('記錄已成功更新！', 'success');
      setRecordToEdit(null);
  };

  return (
    <div className="space-y-6">
        {recordToEdit && <EditRecordModal record={recordToEdit} onSave={handleUpdate} onCancel={() => setRecordToEdit(null)} />}
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">AI 健康建議</h3>
        <button
          onClick={handleGetAdvice}
          disabled={isLoading || records.length === 0}
          className="w-full flex justify-center items-center gap-2 bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 disabled:bg-green-300 transition-all duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 active:scale-95"
        >
          {isLoading ? <Spinner /> : '獲取 AI 專業建議'}
        </button>
        {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-md text-sm">{error}</div>}
        {advice && (
          <div className="mt-4 p-4 bg-green-50 border-l-4 border-green-500 rounded-r-lg">
            <p className="text-gray-700 whitespace-pre-wrap">{advice}</p>
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-gray-800">歷史記錄</h3>
          {bpRecords.length > 1 && (
             <div className="flex space-x-1 bg-gray-200 p-1 rounded-lg">
                <button
                onClick={() => setView('graph')}
                className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${view === 'graph' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-600 hover:bg-gray-300'}`}
                >
                圖表視圖
                </button>
                <button
                onClick={() => setView('list')}
                className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${view === 'list' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-600 hover:bg-gray-300'}`}
                >
                列表視圖
                </button>
            </div>
          )}
        </div>
        
        {view === 'graph' && bpRecords.length > 1 ? (
             <HistoryGraph records={bpRecords} />
        ) : (
            records.length > 0 ? (
                <ul className="space-y-3">
                {records.map(record => (
                    <RecordItem key={record.id} record={record} onDelete={deleteRecord} onEdit={handleEdit} />
                ))}
                </ul>
            ) : (
                <p className="text-center text-gray-500 py-4">暫無歷史記錄。</p>
            )
        )}
      </div>
    </div>
  );
};

export default Analytics;
