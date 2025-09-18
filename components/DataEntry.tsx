import React, { useState, useRef, useCallback, useEffect } from 'react';
import { extractBpDataFromImage } from '../services/geminiService';
import type { BloodPressureRecord, MedicationRecord } from '../types';

interface DataEntryProps {
  addRecord: (record: Omit<BloodPressureRecord, 'id'> | Omit<MedicationRecord, 'id'>) => void;
  showNotification: (message: string, type: 'success' | 'error') => void;
}

// Icons
const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
);
const CameraIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.776 48.776 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" /></svg>
);
const PillIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor"><path d="M10 3.5a1.5 1.5 0 011.5 1.5v1.5H10a2 2 0 104 0h1.5a1.5 1.5 0 011.5 1.5v1.5a2 2 0 11-4 0V8.5a1.5 1.5 0 01-1.5-1.5v-1.5A1.5 1.5 0 0110 3.5zM8.5 7H10a.5.5 0 000-1H8.5a1.5 1.5 0 00-1.5 1.5v1.5a2 2 0 11-4 0V8.5A1.5 1.5 0 014.5 7h1.5a.5.5 0 000-1H4.5A1.5 1.5 0 003 7.5v1.5a2 2 0 104 0v-1.5A1.5 1.5 0 005.5 6H7a.5.5 0 010 1H5.5A.5.5 0 015 6.5v1.5a1 1 0 102 0v-1.5a.5.5 0 01.5-.5H8a.5.5 0 010 1H7.5A.5.5 0 007 8.5v1.5a1 1 0 102 0v-1.5A.5.5 0 008.5 7zM10 12.5a1.5 1.5 0 011.5 1.5v1.5a2 2 0 11-4 0V14a1.5 1.5 0 011.5-1.5z" /></svg>
);
const SpinnerDark: React.FC = () => (
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
);

// Helper functions for time conversion
const toDateTimeLocal = (isoString: string): string => {
    const date = new Date(isoString);
    const tzoffset = date.getTimezoneOffset() * 60000;
    const localISOTime = new Date(date.getTime() - tzoffset).toISOString().slice(0, 16);
    return localISOTime;
};

const fromDateTimeLocal = (localString: string): string => {
    return new Date(localString).toISOString();
};


export const DataEntry: React.FC<DataEntryProps> = ({ addRecord, showNotification }) => {
  const [bpData, setBpData] = useState({ sys: '', dia: '', pul: '' });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  
  const [bpTimestamp, setBpTimestamp] = useState(toDateTimeLocal(new Date().toISOString()));
  const [medTimestamp, setMedTimestamp] = useState(toDateTimeLocal(new Date().toISOString()));

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const userAgent = typeof window.navigator === "undefined" ? "" : navigator.userAgent;
    const mobile = Boolean(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent));
    setIsMobile(mobile);
  }, []);


  const handleImageChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showNotification('請上傳 JPG, PNG, 或 WEBP 格式的圖片。', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) { // 4MB limit
      showNotification('圖片檔案大小不能超過 4MB。', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const result = reader.result as string;
      const base64String = result.split(',')[1];
      setImagePreview(result);
      setIsProcessing(true);
      setBpData({ sys: '', dia: '', pul: '' }); // Clear previous data
      try {
        const extractedData = await extractBpDataFromImage(base64String, file.type);
        setBpData({
          sys: extractedData.sys.toString(),
          dia: extractedData.dia.toString(),
          pul: extractedData.pul.toString(),
        });
        showNotification('成功從圖片中提取數據！', 'success');
      } catch (error) {
        showNotification(error instanceof Error ? error.message : '提取數據失敗。', 'error');
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = ''; // Reset file input
  }, [showNotification]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (/^\d*$/.test(value) && value.length <= 3) {
      setBpData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSaveBp = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const sys = parseInt(bpData.sys, 10);
    const dia = parseInt(bpData.dia, 10);
    const pul = parseInt(bpData.pul, 10);

    if (isNaN(sys) || isNaN(dia) || isNaN(pul) || sys <= 20 || dia <= 20 || pul <= 20) {
      showNotification('請輸入有效的血壓和脈搏數值。', 'error');
      return;
    }
    if (!bpTimestamp) {
      showNotification('請選擇一個有效的日期和時間。', 'error');
      return;
    }

    const newRecord: Omit<BloodPressureRecord, 'id'> = {
      type: 'BP',
      timestamp: fromDateTimeLocal(bpTimestamp),
      sys,
      dia,
      pul,
      imageUrl: imagePreview || '',
    };

    addRecord(newRecord);
    showNotification('血壓記錄已成功儲存！', 'success');
    
    // Reset form
    setBpData({ sys: '', dia: '', pul: '' });
    setImagePreview(null);
    setBpTimestamp(toDateTimeLocal(new Date().toISOString()));
  }, [addRecord, showNotification, bpData, imagePreview, bpTimestamp]);

  const handleMedication = useCallback(() => {
    if (!medTimestamp) {
      showNotification('請選擇一個有效的日期和時間。', 'error');
      return;
    }
    const newRecord: Omit<MedicationRecord, 'id'> = {
      type: 'MED',
      timestamp: fromDateTimeLocal(medTimestamp),
    };
    addRecord(newRecord);
    showNotification('服藥時間已記錄！', 'success');
    setMedTimestamp(toDateTimeLocal(new Date().toISOString()));
  }, [addRecord, showNotification, medTimestamp]);

  const triggerFileUpload = () => fileInputRef.current?.click();
  const triggerCamera = () => cameraInputRef.current?.click();

  const isSaveDisabled = !bpData.sys || !bpData.dia || !bpData.pul || isProcessing;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">記錄血壓讀數</h3>
        <div className="relative mb-4">
             {isProcessing && (
                <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-lg z-10">
                    <SpinnerDark />
                </div>
            )}
            <div 
              className={`border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center text-gray-500 transition-colors ${ isProcessing ? 'opacity-50' : ''}`}
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Blood pressure monitor preview" className="w-full max-w-sm max-h-48 object-contain rounded-lg mb-4" />
              ) : (
                <div className="text-center mb-4">
                  <p className="font-semibold">從照片自動讀取數據</p>
                  <p className="text-sm text-gray-500">拍照或上傳血壓計的螢幕照片</p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
                <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleImageChange} className="hidden" />
                
                <button onClick={triggerFileUpload} disabled={isProcessing} className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                  <UploadIcon className="w-5 h-5" />
                  <span>{isMobile ? '從相簿上傳' : '從檔案上傳'}</span>
                </button>
                <button onClick={triggerCamera} disabled={isProcessing} className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                  <CameraIcon className="w-5 h-5" />
                  <span>開啟相機拍照</span>
                </button>
              </div>
            </div>
        </div>
        
        <form onSubmit={handleSaveBp} className="space-y-4">
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                    <label htmlFor="sys" className="block text-sm font-medium text-gray-700">收縮壓 (SYS)</label>
                    <input type="text" name="sys" id="sys" value={bpData.sys} onChange={handleInputChange} className="mt-1 block w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500 text-center" placeholder="120" />
                </div>
                <div>
                    <label htmlFor="dia" className="block text-sm font-medium text-gray-700">舒張壓 (DIA)</label>
                    <input type="text" name="dia" id="dia" value={bpData.dia} onChange={handleInputChange} className="mt-1 block w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500 text-center" placeholder="80" />
                </div>
                <div>
                    <label htmlFor="pul" className="block text-sm font-medium text-gray-700">脈搏 (PUL)</label>
                    <input type="text" name="pul" id="pul" value={bpData.pul} onChange={handleInputChange} className="mt-1 block w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500 text-center" placeholder="70" />
                </div>
             </div>
             <div>
                <label htmlFor="bpTime" className="block text-sm font-medium text-gray-700">記錄時間</label>
                <input type="datetime-local" id="bpTime" value={bpTimestamp} onChange={e => setBpTimestamp(e.target.value)} className="mt-1 block w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500" />
             </div>
            <button
                type="submit"
                disabled={isSaveDisabled}
                className="w-full bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 disabled:bg-green-300 transition-all duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 active:scale-95"
            >
                儲存血壓記錄
            </button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold text-gray-800 mb-2">記錄服藥</h3>
        <p className="text-sm text-gray-500 mb-4">記錄您服用降血壓藥的時間。</p>
        <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex-1 w-full">
                <label htmlFor="medTime" className="sr-only">服藥時間</label>
                <input type="datetime-local" id="medTime" value={medTimestamp} onChange={e => setMedTimestamp(e.target.value)} className="w-full p-2 text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded-md focus:ring-green-500 focus:border-green-500" />
            </div>
            <button
                onClick={handleMedication}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-500 text-white font-semibold py-3 px-6 rounded-lg hover:bg-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 active:scale-95"
            >
                <PillIcon className="w-5 h-5" />
                <span>我已服藥</span>
            </button>
        </div>
      </div>
    </div>
  );
};
