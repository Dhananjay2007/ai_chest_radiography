import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:5000/api';

interface OCRResponse {
  success: boolean;
  raw_text?: string;
  structured_data?: {
    medications: string[];
    dosages: string[];
    frequencies: string[];
    symptoms: string[];
  };
  error?: string;
}

const UploadNotes = () => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [extractedText, setExtractedText] = useState('');
  const [medications, setMedications] = useState<string[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [backendAvailable, setBackendAvailable] = useState(true);

  const handleFileUpload = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,.pdf';
    input.onchange = async (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files && target.files[0]) {
        const file = target.files[0];
        setUploadedFile(file);
        
        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);

        // Try to extract text using backend OCR
        await extractTextFromBackend(file);
      }
    };
    input.click();
  };

  const extractTextFromBackend = async (file: File) => {
    setIsExtracting(true);
    setOcrProgress(30);

    try {
      const formData = new FormData();
      formData.append('image', file);

      setOcrProgress(60);

      const response = await fetch(`${API_BASE_URL}/ocr/extract`, {
        method: 'POST',
        body: formData,
      });

      setOcrProgress(90);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (errorData.error && errorData.error.includes('Tesseract')) {
          throw new Error('TESSERACT_NOT_INSTALLED');
        }
        throw new Error(errorData.error || 'OCR extraction failed');
      }

      const data: OCRResponse = await response.json();

      if (data.success && data.raw_text) {
        setExtractedText(data.raw_text);
        setMedications(data.structured_data?.medications || []);
        setOcrProgress(100);
        setBackendAvailable(true); // Backend is working!
      } else {
        throw new Error(data.error || 'OCR failed');
      }
    } catch (error) {
      console.error('Backend OCR failed:', error);
      setBackendAvailable(false);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (errorMessage === 'TESSERACT_NOT_INSTALLED') {
        alert('⚠️ Tesseract OCR Not Installed\n\n' +
              'Please install Tesseract OCR:\n\n' +
              'Windows (PowerShell as Admin):\n' +
              '  choco install tesseract\n\n' +
              'Or download manually:\n' +
              '  https://github.com/UB-Mannheim/tesseract/wiki\n\n' +
              'After installation, restart the Flask server.');
        setExtractedText('❌ Tesseract OCR not installed. Please install Tesseract and restart backend.');
      } else if (errorMessage.includes('Failed to fetch')) {
        alert('Backend server is not running. Please start the Flask server.\n\nRun: cd backend && python app.py');
        setExtractedText('Backend OCR service unavailable. Please start the server.');
      } else {
        alert(`OCR extraction failed: ${errorMessage}`);
        setExtractedText(`Error: ${errorMessage}`);
      }
    } finally {
      setIsExtracting(false);
      setTimeout(() => setOcrProgress(0), 1000);
    }
  };

  const handleContinue = () => {
    if (!uploadedFile && !notes.trim() && !extractedText) {
      alert('Please upload a prescription or enter clinical notes!');
      return;
    }
    
    // Combine manual notes and extracted text
    const combinedNotes = extractedText 
      ? `Manual Notes:\n${notes}\n\nExtracted from Prescription:\n${extractedText}`
      : notes;
    
    // Store notes in localStorage
    localStorage.setItem('clinicalNotes', combinedNotes);
    localStorage.setItem('extractedMedications', JSON.stringify(medications));
    
    navigate('/processing');
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col font-body bg-white" style={{ maxWidth: '480px', margin: 'auto' }}>
      {/* Top App Bar */}
      <div className="flex items-center bg-white p-4 pb-2 justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex size-12 shrink-0 items-center justify-start text-gray-800"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h2 className="text-gray-800 text-lg font-bold leading-tight tracking-tight flex-1 text-center font-heading">
          Upload Doctor's Notes
        </h2>
        <div className="flex size-12 shrink-0 items-center"></div>
      </div>

      <div className="grow flex flex-col p-4">
        {/* Upload Button */}
        <div className="flex py-3">
          <button
            onClick={handleFileUpload}
            disabled={isExtracting}
            className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-14 px-5 flex-1 bg-gray-100 text-gray-800 gap-3 pl-5 text-base font-medium leading-normal tracking-wide border border-dashed border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-gray-800">upload_file</span>
            <span className="truncate">{uploadedFile ? uploadedFile.name : 'Upload Prescription (OCR)'}</span>
          </button>
        </div>

        {/* Preview & OCR Results */}
        {uploadedFile && (
          <div className="mx-4 mb-4 border-2 border-gray-200 rounded-lg p-4 space-y-4">
            {previewUrl && (
              <img 
                src={previewUrl} 
                alt="Prescription preview"
                className="w-full max-h-64 object-contain rounded"
              />
            )}

            {isExtracting && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="animate-spin h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                  <span className="text-sm text-gray-600">
                    Extracting text from prescription... {ocrProgress}%
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${ocrProgress}%` }}
                  />
                </div>
              </div>
            )}

            {extractedText && !isExtracting && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-green-600">
                  <span className="material-symbols-outlined">check_circle</span>
                  <span className="text-sm font-medium">Text extracted successfully!</span>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">
                    Extracted Text:
                  </h4>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap max-h-40 overflow-y-auto">
                    {extractedText}
                  </p>
                </div>

                {medications.length > 0 && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <h4 className="text-sm font-semibold text-blue-900 mb-2">
                      🔍 Detected Medications:
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {medications.map((med, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-full"
                        >
                          {med}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mx-4">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-blue-600 mt-0.5">info</span>
            <div>
              <p className="text-blue-900 font-semibold text-sm mb-1">Clinical Notes Instructions</p>
              <p className="text-blue-800 text-xs leading-relaxed">
                Upload doctor's reports, prescriptions, or clinical notes. Alternatively, type or paste medical history, symptoms, previous diagnoses, medications, or any relevant clinical information.
              </p>
            </div>
          </div>
        </div>

        {/* Meta Text */}
        <p className="text-gray-500 text-sm font-normal leading-normal pb-3 pt-1 px-4 text-center">
          Accepted formats: PDF, DOCX, TXT • Max size: 10MB
        </p>

        {/* Body Text Divider */}
        <p className="text-gray-500 text-base font-normal leading-normal py-4 px-4 text-center">Or type/paste clinical notes below</p>

        {/* Text Field */}
        <div className="flex max-w-[480px] flex-wrap items-end gap-4 py-3 flex-1 px-4">
          <label className="flex flex-col min-w-40 flex-1 h-full">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-800 focus:outline-0 focus:ring-2 focus:ring-yellow-500/50 border border-gray-300 bg-white focus:border-yellow-500 min-h-48 placeholder:text-gray-400 p-[15px] text-base font-normal leading-normal"
              placeholder="Example: Patient presents with chronic headaches, history of hypertension, currently on Lisinopril 10mg daily. Reports increased frequency of headaches over past 2 months..."
            ></textarea>
          </label>
        </div>

        {/* Character count */}
        <p className="text-right px-4 text-xs text-gray-500">{notes.length} characters</p>
      </div>

      {/* Backend Status Warning */}
      {!backendAvailable && uploadedFile && (
        <div className="mx-4 mb-4 p-3 bg-orange-50 border border-orange-300 rounded-lg flex items-start gap-2">
          <span className="material-symbols-outlined text-orange-600 text-xl">warning</span>
          <div className="text-sm text-orange-800">
            <p className="font-semibold">Backend server not responding</p>
            <p className="text-xs mt-1">
              OCR features require Flask backend. Run: <code className="bg-orange-100 px-1 rounded">cd backend && python app.py</code>
            </p>
          </div>
        </div>
      )}

      {/* Spacer */}
      <div className="grow"></div>

      {/* Continue Button */}
      <div className="sticky bottom-0 bg-white p-4 pt-2">
        <button
          onClick={handleContinue}
          disabled={!notes.trim() && !extractedText}
          className="flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl h-14 px-5 bg-(--accent-color) text-gray-900 text-lg font-bold leading-normal tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>Continue</span>
        </button>
      </div>
    </div>
  );
};

export default UploadNotes;
