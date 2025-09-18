import React, { useState, useEffect } from 'react';
import { DataEntry } from './components/DataEntry';
import { Analytics } from './components/Analytics';
import { useHealthRecords } from './hooks/useHealthRecords';

type View = 'entry' | 'analytics';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('entry');
  const { records, addRecord, deleteRecord, updateRecord, isInitialized } = useHealthRecords();
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
  };

  const Header = () => (
    <header className="bg-white shadow-md">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center space-x-2">
            <svg className="w-8 h-8 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            <h1 className="text-2xl font-bold text-gray-800">智能血壓健康助手</h1>
          </div>
          <nav className="flex space-x-1 bg-gray-200 p-1 rounded-lg">
            <button
              onClick={() => setCurrentView('entry')}
              className={`px-4 py-1 text-sm font-semibold rounded-md transition-colors ${currentView === 'entry' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-600 hover:bg-gray-300'}`}
            >
              記錄
            </button>
            <button
              onClick={() => setCurrentView('analytics')}
              className={`px-4 py-1 text-sm font-semibold rounded-md transition-colors ${currentView === 'analytics' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-600 hover:bg-gray-300'}`}
            >
              分析與歷史
            </button>
          </nav>
        </div>
      </div>
    </header>
  );

  if (!isInitialized) {
    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-600"></div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      {notification && (
        <div 
            className={`fixed bottom-5 left-1/2 z-50 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium animate-fade-in-up-center
            ${notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
            {notification.message}
        </div>
      )}

      <Header />
      <main className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
        {currentView === 'entry' && <DataEntry addRecord={addRecord} showNotification={showNotification} />}
        {currentView === 'analytics' && <Analytics records={records} deleteRecord={deleteRecord} updateRecord={updateRecord} showNotification={showNotification} />}
      </main>
      <footer className="text-center py-4 text-sm text-gray-500">
        <p>此應用程式僅供參考，不能替代專業醫療建議。請諮詢醫生以獲取準確的醫療信息。</p>
      </footer>
    </div>
  );
};

export default App;
