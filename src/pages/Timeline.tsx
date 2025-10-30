import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface AnalysisRecord {
  id: string;
  userId: string;
  patientName: string;
  date: string;
  findings: Array<{ label: string; probability: number; severity: string }>;
  confidence: number;
  status: string;
  imageCount?: number;
  images?: Array<{ name: string; size: number; preview: string }>;
  notes: string;
}

const Timeline = () => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  const [historyData, setHistoryData] = useState<AnalysisRecord[]>([]);
  
  const filters = ['All', 'Recent', 'High Risk', 'Normal'];

  useEffect(() => {
    // Load analysis history from localStorage
    const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');
    setHistoryData(history);
  }, []);

  // Group data by month
  const groupByMonth = (data: AnalysisRecord[]) => {
    const grouped: { [key: string]: AnalysisRecord[] } = {};
    
    data.forEach((record) => {
      const date = new Date(record.date);
      const monthYear = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      
      if (!grouped[monthYear]) {
        grouped[monthYear] = [];
      }
      grouped[monthYear].push(record);
    });
    
    return grouped;
  };

  const timelineData = groupByMonth(historyData);

  const getStatusColor = (findings: AnalysisRecord['findings']) => {
    const hasCritical = findings.some(f => f.severity === 'high');
    if (hasCritical) return 'text-red-600 bg-red-100';
    return 'text-blue-600 bg-blue-100';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-white">
      {/* Top App Bar */}
      <header className="sticky top-0 z-10 flex items-center bg-white/80 backdrop-blur-sm p-4 pb-2 justify-between border-b border-gray-200">
        <button
          onClick={() => navigate(-1)}
          className="flex size-10 shrink-0 items-center justify-center text-gray-900"
        >
          <span className="material-symbols-outlined text-2xl">arrow_back_ios_new</span>
        </button>
        <h1 className="font-heading text-gray-900 text-lg font-bold flex-1 text-center pr-10">
          Patient Timeline
        </h1>
      </header>

      {/* Filter Controls */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`flex h-9 shrink-0 cursor-pointer items-center justify-center gap-x-2 rounded-full px-4 ${
                activeFilter === filter
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700'
              }`}
            >
              <p className="text-sm font-medium">{filter}</p>
            </button>
          ))}
          <button className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-x-2 rounded-full bg-gray-100 pl-3 pr-4">
            <span className="material-symbols-outlined text-gray-700 text-lg">calendar_month</span>
            <p className="text-gray-700 text-sm font-medium">Date Range</p>
          </button>
        </div>
      </div>

      <main className="flex flex-col flex-1 px-4">
        {historyData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 mb-4">
              <span className="material-symbols-outlined text-5xl text-gray-400">history</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Analysis History</h3>
            <p className="text-sm text-gray-500 text-center max-w-xs mb-6">
              Your analysis history will appear here once you upload and process medical images
            </p>
            <button
              onClick={() => navigate('/upload')}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
            >
              Upload Images
            </button>
          </div>
        ) : (
          Object.entries(timelineData).map(([month, items]) => (
          <div key={month}>
            {/* Section Header */}
            <h2 className="font-heading text-gray-900 text-lg font-bold pt-4 pb-2">{month}</h2>

            {/* Timeline Items */}
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl min-h-[72px] justify-between mb-3 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => navigate('/results/1')}
              >
                <div className="flex items-start gap-4 w-full">
                  <div className={`flex items-center justify-center rounded-lg shrink-0 size-12 ${getStatusColor(item.findings)}`}>
                    <span className="material-symbols-outlined">
                      {item.findings.some(f => f.severity === 'high') ? 'warning' : 'check_circle'}
                    </span>
                  </div>
                  <div className="flex flex-col justify-center flex-1">
                    <p className="text-gray-900 text-base font-medium leading-tight">
                      AI Analysis - {item.patientName}
                    </p>
                    <p className="text-gray-700 text-sm leading-normal mt-1">
                      {item.findings.length > 0 
                        ? `${item.findings[0].label} detected (${item.findings[0].probability}% confidence)`
                        : 'Analysis completed'
                      }
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <p className="text-gray-500 text-xs font-medium">{formatDate(item.date)}</p>
                      <span className="text-gray-400">•</span>
                      <p className="text-gray-500 text-xs">{item.imageCount || item.images?.length || 0} images</p>
                    </div>
                  </div>
                </div>
                <div className="shrink-0">
                  <div className="text-gray-600 flex size-7 items-center justify-center">
                    <span className="material-symbols-outlined">chevron_right</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          ))
        )}
      </main>
    </div>
  );
};

export default Timeline;
