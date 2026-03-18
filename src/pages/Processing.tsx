import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Processing = () => {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const steps = [
    'Loading images and clinical notes...',
    'Running COVID-19 CNN model...',
    'Analyzing with Gemini Vision AI...',
    'Combining AI findings...',
    'Generating medical report...',
    'Finalizing results...'
  ];

  useEffect(() => {
    // Call the REAL AI analysis API
    const performAnalysis = async () => {
      try {
        // Get uploaded data from localStorage
        const uploadedImages = JSON.parse(localStorage.getItem('uploadedImages') || '[]');
        const clinicalNotes = localStorage.getItem('clinicalNotes') || '';
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

        if (uploadedImages.length === 0) {
          setError('No images uploaded');
          setTimeout(() => navigate('/upload-images'), 2000);
          return;
        }

        // Helper function for smooth progress increment
        const smoothProgress = async (from: number, to: number, stepDuration: number = 100) => {
          const steps = to - from;
          for (let i = 0; i <= steps; i++) {
            setProgress(from + i);
            await new Promise(resolve => setTimeout(resolve, stepDuration));
          }
        };

        // Step 1: Loading data (0-15%)
        setCurrentStep(0);
        await smoothProgress(0, 15, 120);

        // Prepare the API request
        const requestData = {
          images: uploadedImages,
          clinical_notes: clinicalNotes,
          patient_info: {
            name: currentUser.fullName || 'Unknown',
            age: currentUser.age || 'Unknown',
            gender: currentUser.gender || 'Unknown'
          }
        };

        // Step 2: Running COVID-19 model (15-35%)
        setCurrentStep(1);
        await smoothProgress(15, 35, 150);

        // Call the REAL backend API
        const response = await fetch('http://localhost:5000/api/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestData)
        });

        // Step 3: Analyzing with AI (35-60%)
        setCurrentStep(2);
        await smoothProgress(35, 60, 130);

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const analysisResult = await response.json();

        // Step 4: Combining findings (60-75%)
        setCurrentStep(3);
        await smoothProgress(60, 75, 140);

        // Store the REAL results in localStorage
        localStorage.setItem('currentAnalysisResult', JSON.stringify(analysisResult));

        // Step 5: Generating report (75-90%)
        setCurrentStep(4);
        await smoothProgress(75, 90, 130);

        // Step 6: Finalizing (90-100%)
        setCurrentStep(5);
        await smoothProgress(90, 100, 100);

        // Navigate to results after showing completion
        await new Promise(resolve => setTimeout(resolve, 800));
        navigate('/results/1');

      } catch (err) {
        console.error('Analysis error:', err);
        setError(err instanceof Error ? err.message : 'Analysis failed');
        setProgress(0);
        
        // Navigate back after error
        setTimeout(() => {
          alert('Analysis failed. Please try again or check if the backend is running.');
          navigate('/upload-images');
        }, 3000);
      }
    };

    performAnalysis();
  }, [navigate]);

  return (
    <div className="relative flex h-screen min-h-screen w-full flex-col bg-white">
      {/* Top App Bar */}
      <div className="flex shrink-0 items-center bg-white p-4 pb-2 justify-between border-b border-gray-100">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-900 flex size-12 items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h2 className="font-heading text-gray-900 text-lg font-bold leading-tight tracking-tight flex-1 text-center pr-12">
          AI Analysis in Progress
        </h2>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        {/* Central Animation Area - Clean and Subtle */}
        <div className="relative flex h-40 w-40 items-center justify-center mb-12">
          {/* Single rotating ring with clean design - SLOWER ANIMATION */}
          <div className="absolute h-full w-full rounded-full border-[3px] border-gray-200">
            <div 
              className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-blue-600"
              style={{
                animation: 'spin 3s linear infinite' // Slowed from 1s to 3s
              }}
            ></div>
          </div>
          
          {/* Central Icon - Static and Professional */}
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50">
            <span className="material-symbols-outlined text-4xl text-blue-600">psychology</span>
          </div>
        </div>

        {/* Dynamic Step Text */}
        <div className="min-h-[100px] flex flex-col items-center justify-center gap-3">
          <h3 className="font-heading text-gray-900 tracking-tight text-xl font-semibold leading-tight transition-all duration-700 ease-in-out">
            {steps[currentStep]}
          </h3>

          {/* Body Text */}
          <p className="text-gray-500 text-sm font-normal leading-relaxed max-w-sm transition-opacity duration-500">
            AI is analyzing your medical data with advanced deep learning
          </p>
        </div>
      </div>

      {/* Progress Bar Section */}
      <div className="w-full p-6 pb-8 bg-gray-50">
        <div className="max-w-md mx-auto">
          <div className="flex flex-col gap-3">
            <div className="flex gap-6 justify-between items-center">
              <p className="font-heading text-gray-900 text-base font-semibold leading-normal">
                Overall Progress
              </p>
              <p className="text-gray-800 text-sm font-bold">{progress}%</p>
            </div>
            <div className="w-full rounded-full bg-gray-200 h-2.5 overflow-hidden">
              <div 
                className="h-2.5 rounded-full bg-blue-600 transition-all duration-1000 ease-in-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 text-center mt-2 transition-all duration-500">
              Estimated time remaining: {Math.max(0, Math.ceil((100 - progress) / 15))} seconds
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Processing;
