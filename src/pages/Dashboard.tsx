import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { translationService, LANGUAGE_CODES } from '../services/translationService';

interface AnalysisRecord {
  id: string;
  patientName: string;
  date: string;
  findings: Array<{ label: string; probability: number }>;
  confidence: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { currentLanguage } = useTranslation();
  const [recentAnalyses, setRecentAnalyses] = useState<AnalysisRecord[]>([]);
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  
  const [t, setT] = useState({
    dashboard: 'Dashboard',
    welcomeBack: 'Welcome back',
    quickActions: 'Quick Actions',
    uploadImages: 'Upload Images',
    startNew: 'Start new analysis',
    viewHistory: 'View History',
    pastAnalyses: 'Past analyses',
    recentAnalyses: 'Recent Analyses',
    viewAll: 'View All',
    findings: 'findings',
    noAnalyses: 'No analyses yet',
    uploadToStart: 'Upload chest X-rays to get started with AI-powered analysis',
    systemStatus: 'System Status',
    online: 'Online'
  });

  useEffect(() => {
    // Load recent analyses from localStorage
    const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');
    setRecentAnalyses(history.slice(0, 5)); // Show last 5
  }, []);
  
  useEffect(() => {
    const translateUI = () => {
      if (currentLanguage === 'English') return;
      
      const langCode = LANGUAGE_CODES[currentLanguage] || 'en';
      const keys = [
        'dashboard', 'welcomeBack', 'quickActions', 'uploadImages', 'startNew',
        'viewHistory', 'pastAnalyses', 'recentAnalyses', 'viewAll', 'findings',
        'noAnalyses', 'uploadToStart', 'systemStatus', 'online'
      ];
      
      // Instant translation from dictionary!
      const translated = translationService.getPageTranslations(keys, langCode);
      setT(translated as typeof t);
      console.log(`✅ Dashboard translated to ${currentLanguage} (instant)`);
    };
    
    translateUI();
  }, [currentLanguage]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600">
            <span className="material-symbols-outlined text-white text-xl">health_and_safety</span>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">{t.dashboard}</h1>
            <p className="text-sm text-gray-600">{t.welcomeBack}, {currentUser.fullName || 'User'}</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/settings')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200"
        >
          <span className="material-symbols-outlined text-gray-600">settings</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 space-y-6">
        {/* Quick Actions */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">{t.quickActions}</h2>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/upload')}
              className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-blue-600 bg-blue-50 p-6 hover:bg-blue-100 transition-colors"
            >
              <span className="material-symbols-outlined text-blue-600 text-4xl">upload_file</span>
              <div className="text-center">
                <p className="font-semibold text-blue-900">{t.uploadImages}</p>
                <p className="text-xs text-blue-700">{t.startNew}</p>
              </div>
            </button>

            <button
              onClick={() => navigate('/timeline')}
              className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-gray-300 bg-gray-50 p-6 hover:bg-gray-100 transition-colors"
            >
              <span className="material-symbols-outlined text-gray-600 text-4xl">history</span>
              <div className="text-center">
                <p className="font-semibold text-gray-900">{t.viewHistory}</p>
                <p className="text-xs text-gray-600">{t.pastAnalyses}</p>
              </div>
            </button>
          </div>
        </section>

        {/* Recent Analyses */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">{t.recentAnalyses}</h2>
            <button
              onClick={() => navigate('/timeline')}
              className="text-sm text-blue-600 font-medium hover:text-blue-700"
            >
              {t.viewAll} →
            </button>
          </div>

          {recentAnalyses.length > 0 ? (
            <div className="space-y-3">
              {recentAnalyses.map((analysis) => (
                <div
                  key={analysis.id}
                  className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4 hover:border-blue-300 transition-colors cursor-pointer"
                  onClick={() => navigate('/timeline')}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                    <span className="material-symbols-outlined text-blue-600">analytics</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{analysis.patientName}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(analysis.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex h-8 items-center justify-center rounded-full bg-green-100 px-3">
                      <p className="text-xs font-bold text-green-700">{analysis.confidence}%</p>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {analysis.findings.length} {t.findings}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center">
              <span className="material-symbols-outlined text-gray-400 text-5xl mb-3">folder_open</span>
              <p className="text-gray-600 font-medium mb-2">{t.noAnalyses}</p>
              <p className="text-sm text-gray-500 mb-4">
                {t.uploadToStart}
              </p>
              <button
                onClick={() => navigate('/upload')}
                className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {t.uploadImages}
              </button>
            </div>
          )}
        </section>

        {/* System Status */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">{t.systemStatus}</h2>
          <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-sm text-gray-700">COVID-19 AI Model</span>
              </div>
              <span className="text-xs font-semibold text-green-600">{t.online}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-sm text-gray-700">Gemini Vision API</span>
              </div>
              <span className="text-xs font-semibold text-green-600">{t.online}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-sm text-gray-700">RAG Chatbot</span>
              </div>
              <span className="text-xs font-semibold text-green-600">{t.online}</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
