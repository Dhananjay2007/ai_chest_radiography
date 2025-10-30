import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Case {
  id: string;
  patientName: string;
  caseId: string;
  modality: string;
  timestamp: string;
  aiPrediction: string;
  confidence: number;
  priority: 'high' | 'medium' | 'low';
}

const Worklist = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('STAT');
  
  const [cases] = useState<Case[]>([
    {
      id: '1',
      patientName: 'John Doe',
      caseId: '789-012',
      modality: 'CT Chest',
      timestamp: 'Today, 10:45 AM',
      aiPrediction: 'Suspected pulmonary nodule.',
      confidence: 92,
      priority: 'high'
    },
    {
      id: '2',
      patientName: 'Jane Smith',
      caseId: '456-789',
      modality: 'MRI Brain',
      timestamp: 'Yesterday, 3:20 PM',
      aiPrediction: 'No acute intracranial abnormality.',
      confidence: 98,
      priority: 'medium'
    },
    {
      id: '3',
      patientName: 'Robert Johnson',
      caseId: '123-456',
      modality: 'X-Ray Hand',
      timestamp: '02/28/2024',
      aiPrediction: 'Possible hairline fracture.',
      confidence: 85,
      priority: 'low'
    },
    {
      id: '4',
      patientName: 'Maria Garcia',
      caseId: '321-654',
      modality: 'CT Abdomen',
      timestamp: '02/27/2024',
      aiPrediction: 'Findings consistent with appendicitis.',
      confidence: 95,
      priority: 'medium'
    }
  ]);

  const priorityColors = {
    high: 'bg-red-600',
    medium: 'bg-yellow-500',
    low: 'bg-green-600'
  };

  const confidenceColors = {
    high: 'text-red-600 bg-red-50',
    medium: 'text-yellow-600 bg-yellow-50',
    low: 'text-green-600 bg-green-50'
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return confidenceColors.high;
    if (confidence >= 80) return confidenceColors.medium;
    return confidenceColors.low;
  };

  const handleCaseClick = (caseId: string) => {
    navigate(`/results/${caseId}`);
  };

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col bg-white text-gray-900">
      {/* Top App Bar */}
      <header className="sticky top-0 z-10 flex items-center bg-white/80 backdrop-blur-sm p-4 pb-3 justify-between border-b border-gray-200">
        <h1 className="text-xl font-bold tracking-tight">Triage Worklist</h1>
        <button className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 w-12 bg-transparent text-gray-900">
          <span className="material-symbols-outlined text-2xl">tune</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex flex-col flex-1">
        {/* Search and Filter Chips */}
        <div className="p-4 pb-2 bg-white">
          <div className="pb-3">
            <label className="flex flex-col min-w-40 h-12 w-full">
              <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                <div className="text-gray-500 flex bg-gray-100 items-center justify-center pl-4 rounded-l-lg">
                  <span className="material-symbols-outlined text-2xl">search</span>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-r-lg text-gray-900 focus:outline-0 focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 border-none bg-gray-100 h-full placeholder:text-gray-500 px-4 pl-2 text-base font-normal leading-normal"
                  placeholder="Search by Patient or Case ID"
                />
              </div>
            </label>
          </div>
          
          <div className="flex gap-2.5 overflow-x-auto pb-2 -mx-4 px-4">
            <button 
              onClick={() => setActiveFilter('STAT')}
              className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-full px-4 ${
                activeFilter === 'STAT' ? 'bg-blue-500/20' : 'bg-gray-100'
              }`}
            >
              <p className={`text-sm font-medium ${activeFilter === 'STAT' ? 'text-blue-600' : 'text-gray-900'}`}>
                Priority: STAT
              </p>
              {activeFilter === 'STAT' && (
                <span className="material-symbols-outlined text-blue-600 text-lg">close</span>
              )}
            </button>
            <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-full bg-gray-100 px-4">
              <p className="text-gray-900 text-sm font-medium">Modality</p>
              <span className="material-symbols-outlined text-gray-500 text-lg">arrow_drop_down</span>
            </button>
            <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-full bg-gray-100 px-4">
              <p className="text-gray-900 text-sm font-medium">Date Range</p>
              <span className="material-symbols-outlined text-gray-500 text-lg">arrow_drop_down</span>
            </button>
            <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-full bg-gray-100 px-4">
              <p className="text-gray-900 text-sm font-medium">Anatomy</p>
              <span className="material-symbols-outlined text-gray-500 text-lg">arrow_drop_down</span>
            </button>
          </div>
        </div>

        {/* Study List */}
        <div className="flex flex-col gap-3 p-4 pt-2">
          {cases.map((caseItem) => (
            <div
              key={caseItem.id}
              onClick={() => handleCaseClick(caseItem.id)}
              className="flex gap-3 bg-white border border-gray-200 p-3.5 rounded-xl justify-between shadow-sm cursor-pointer hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3 w-full">
                <div className={`w-1.5 h-16 shrink-0 rounded-full ${priorityColors[caseItem.priority]}`}></div>
                <div className="flex flex-1 flex-col justify-center gap-1">
                  <div className="flex justify-between items-start">
                    <p className="text-gray-900 text-base font-semibold leading-tight">
                      Patient: {caseItem.patientName}
                    </p>
                    <p className="text-gray-600 text-xs font-medium">{caseItem.timestamp}</p>
                  </div>
                  <p className="text-gray-600 text-sm font-normal">
                    Case ID: {caseItem.caseId} | Modality: {caseItem.modality}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <p className="text-gray-900 text-sm font-normal truncate">
                      AI: {caseItem.aiPrediction}
                    </p>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${getConfidenceColor(caseItem.confidence)}`}>
                      {caseItem.confidence}% Conf.
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-4 items-center justify-center shrink-0">
                  <button className="text-blue-600">
                    <span className="material-symbols-outlined">arrow_forward_ios</span>
                  </button>
                  <button className="text-gray-500">
                    <span className="material-symbols-outlined">person_add</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => navigate('/upload')}
        className="fixed bottom-6 right-6 flex items-center justify-center w-14 h-14 bg-[var(--accent-color)] rounded-full shadow-lg text-gray-900 hover:shadow-xl transition-shadow"
      >
        <span className="material-symbols-outlined text-2xl">add</span>
      </button>
    </div>
  );
};

export default Worklist;
