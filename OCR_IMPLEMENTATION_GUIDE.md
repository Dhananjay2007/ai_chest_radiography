# Prescription OCR Implementation Guide
## Text Extraction from Doctor's Prescriptions

---

## 🎯 Goal
Extract text from uploaded prescription images and display structured medical information to doctors.

---

## 📋 Implementation Options

### **Option 1: Google Cloud Vision API** (Recommended)
**Best for:** Production-ready, high accuracy, medical document support

**Setup:**
```bash
# Install SDK
npm install @google-cloud/vision

# Backend (Python)
pip install google-cloud-vision
```

**Code Example (Backend):**
```python
from google.cloud import vision
import io

def extract_prescription_text(image_path):
    """Extract text from prescription image"""
    client = vision.ImageAnnotatorClient()
    
    with io.open(image_path, 'rb') as image_file:
        content = image_file.read()
    
    image = vision.Image(content=content)
    response = client.document_text_detection(image=image)
    
    # Extract full text
    full_text = response.full_text_annotation.text
    
    # Extract structured data
    entities = extract_medical_entities(full_text)
    
    return {
        "raw_text": full_text,
        "structured_data": entities
    }

def extract_medical_entities(text):
    """Extract medications, dosages, symptoms"""
    # Use regex or NER model
    import re
    
    # Example patterns
    medications = re.findall(r'[A-Z][a-z]+(?:cillin|mycin|prazole)\s+\d+\s*mg', text)
    
    return {
        "medications": medications,
        "symptoms": [],  # Add NER model here
        "instructions": text.split('\n')[-1]
    }
```

**Frontend Integration:**
```typescript
// Update UploadNotes.tsx
const handleFileUpload = async (file: File) => {
  const formData = new FormData();
  formData.append('prescription', file);
  
  try {
    setExtracting(true);
    const response = await fetch('http://localhost:8000/api/ocr/extract', {
      method: 'POST',
      body: formData,
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const data = await response.json();
    
    // Display extracted text
    setExtractedText(data.raw_text);
    setMedications(data.structured_data.medications);
    
  } catch (error) {
    console.error('OCR failed:', error);
  } finally {
    setExtracting(false);
  }
};
```

---

### **Option 2: Tesseract.js** (Free, Client-Side)
**Best for:** Quick prototype, no backend needed, privacy (data stays in browser)

**Setup:**
```bash
npm install tesseract.js
```

**Implementation:**
```typescript
import Tesseract from 'tesseract.js';

const extractTextFromImage = async (imageFile: File) => {
  try {
    const { data: { text } } = await Tesseract.recognize(
      imageFile,
      'eng',
      {
        logger: (m) => console.log(m) // Progress logs
      }
    );
    
    return text;
  } catch (error) {
    console.error('OCR Error:', error);
    return '';
  }
};

// Usage in UploadNotes.tsx
const handlePrescriptionUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  
  setIsExtracting(true);
  
  // Show preview
  const reader = new FileReader();
  reader.onloadend = () => {
    setPreviewUrl(reader.result as string);
  };
  reader.readAsDataURL(file);
  
  // Extract text
  const extractedText = await extractTextFromImage(file);
  setExtractedText(extractedText);
  
  // Parse medications (simple regex)
  const medications = extractMedications(extractedText);
  setMedications(medications);
  
  setIsExtracting(false);
};

const extractMedications = (text: string): string[] => {
  // Simple medication pattern matching
  const patterns = [
    /\b[A-Z][a-z]+(?:cillin|mycin|prazole|pril|sartan)\b/g,
    /\b(?:Aspirin|Paracetamol|Ibuprofen)\b/gi
  ];
  
  const found: string[] = [];
  patterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) found.push(...matches);
  });
  
  return [...new Set(found)]; // Remove duplicates
};
```

---

### **Option 3: Azure Computer Vision** (Enterprise)
**Best for:** High accuracy, HIPAA compliant, built-in medical features

**Setup:**
```bash
npm install @azure/cognitiveservices-computervision
pip install azure-cognitiveservices-vision-computervision
```

**Code:**
```python
from azure.cognitiveservices.vision.computervision import ComputerVisionClient
from azure.cognitiveservices.vision.computervision.models import OperationStatusCodes
from msrest.authentication import CognitiveServicesCredentials

def extract_text_azure(image_url):
    client = ComputerVisionClient(
        endpoint="YOUR_ENDPOINT",
        credentials=CognitiveServicesCredentials("YOUR_KEY")
    )
    
    # Read operation
    read_operation = client.read(image_url, raw=True)
    operation_id = read_operation.headers["Operation-Location"].split("/")[-1]
    
    # Wait for completion
    while True:
        result = client.get_read_result(operation_id)
        if result.status not in [OperationStatusCodes.running, OperationStatusCodes.not_started]:
            break
        time.sleep(1)
    
    # Extract text
    if result.status == OperationStatusCodes.succeeded:
        text_lines = []
        for page in result.analyze_result.read_results:
            for line in page.lines:
                text_lines.append(line.text)
        return "\n".join(text_lines)
```

---

## 🎨 Updated UploadNotes.tsx with OCR

```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Tesseract from 'tesseract.js';

const UploadNotes = () => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState('');
  const [prescriptionFile, setPrescriptionFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [extractedText, setExtractedText] = useState('');
  const [medications, setMedications] = useState<string[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPrescriptionFile(file);
    
    // Preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);

    // OCR Extraction
    setIsExtracting(true);
    setOcrProgress(0);

    try {
      const { data: { text } } = await Tesseract.recognize(
        file,
        'eng',
        {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setOcrProgress(Math.round(m.progress * 100));
            }
          }
        }
      );

      setExtractedText(text);
      
      // Extract medications
      const meds = extractMedications(text);
      setMedications(meds);
      
    } catch (error) {
      console.error('OCR failed:', error);
      alert('Failed to extract text from image');
    } finally {
      setIsExtracting(false);
    }
  };

  const extractMedications = (text: string): string[] => {
    const medicationPatterns = [
      /\b[A-Z][a-z]+(?:cillin|mycin|prazole|pril|sartan|fenac|zolam|epam)\b/g,
      /\b(?:Aspirin|Paracetamol|Ibuprofen|Amoxicillin|Ciprofloxacin|Metformin)\b/gi
    ];
    
    const found: string[] = [];
    medicationPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) found.push(...matches);
    });
    
    return [...new Set(found)];
  };

  const handleContinue = () => {
    if (!notes && !extractedText) {
      alert('Please enter notes or upload a prescription');
      return;
    }

    // Save combined notes
    const combinedNotes = extractedText 
      ? `Manual Notes:\n${notes}\n\nExtracted from Prescription:\n${extractedText}`
      : notes;
    
    localStorage.setItem('clinicalNotes', combinedNotes);
    localStorage.setItem('extractedMedications', JSON.stringify(medications));
    
    navigate('/processing');
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-10 bg-white shadow-sm">
        <div className="flex items-center px-4 py-3">
          <button
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 className="ml-3 text-xl font-semibold">Clinical Notes</h1>
        </div>
      </header>

      <main className="flex-1 p-4 space-y-6">
        {/* Instructions */}
        <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-blue-600">info</span>
            <div className="flex-1">
              <h3 className="font-semibold text-blue-900 mb-1">How to use</h3>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Type clinical notes manually, or</li>
                <li>Upload a prescription image for automatic text extraction</li>
                <li>Medications will be auto-detected from prescriptions</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Manual Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Manual Clinical Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Enter patient symptoms, medical history, current medications, allergies, etc."
            className="w-full rounded-lg border-2 border-gray-200 px-4 py-3 text-sm focus:border-blue-600 focus:outline-none resize-none"
            rows={6}
          />
          <p className="mt-1 text-xs text-gray-500">
            {notes.length}/500 characters
          </p>
        </div>

        {/* Prescription Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload Prescription (OCR)
          </label>
          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center w-full px-6 py-8 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 hover:border-blue-600 transition-colors">
              <span className="material-symbols-outlined text-4xl text-gray-400 mb-2">
                upload_file
              </span>
              <span className="text-sm text-gray-600">
                Click to upload prescription image
              </span>
              <span className="text-xs text-gray-500 mt-1">
                Supports: JPG, PNG, PDF
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {/* Preview & Extraction */}
            {previewUrl && (
              <div className="border-2 border-gray-200 rounded-lg p-4 space-y-4">
                <img 
                  src={previewUrl} 
                  alt="Prescription preview"
                  className="w-full max-h-64 object-contain rounded"
                />

                {isExtracting && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="animate-spin h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                      <span className="text-sm text-gray-600">
                        Extracting text... {ocrProgress}%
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
                      <span className="text-sm font-medium">Text extracted successfully</span>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3">
                      <h4 className="text-sm font-semibold text-gray-900 mb-2">
                        Extracted Text:
                      </h4>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {extractedText}
                      </p>
                    </div>

                    {medications.length > 0 && (
                      <div className="bg-blue-50 rounded-lg p-3">
                        <h4 className="text-sm font-semibold text-blue-900 mb-2">
                          Detected Medications:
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
          </div>
        </div>
      </main>

      {/* Continue Button */}
      <div className="sticky bottom-0 bg-white border-t p-4">
        <button
          onClick={handleContinue}
          className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          disabled={isExtracting}
        >
          {isExtracting ? 'Extracting Text...' : 'Continue to Analysis'}
        </button>
      </div>
    </div>
  );
};

export default UploadNotes;
```

---

## 📦 Installation Steps

1. **Install Tesseract.js:**
```bash
cd "d:\kpr 3"
npm install tesseract.js
```

2. **Update UploadNotes.tsx** with the code above

3. **Test with sample prescription:**
   - Upload a clear prescription image
   - Wait for OCR processing (10-30 seconds)
   - View extracted text and medications

---

## 🎯 Benefits

✅ **Client-Side Processing** - No backend needed initially  
✅ **Privacy** - Data stays in browser  
✅ **Free** - No API costs  
✅ **Real-time** - Instant extraction  
✅ **Medication Detection** - Auto-identifies drugs  

---

## 🚀 Future Enhancements

1. **Medical NER Model:**
   - Use BioBERT for entity recognition
   - Extract: symptoms, conditions, dosages

2. **Structured Data:**
   ```json
   {
     "patient_name": "John Doe",
     "medications": [
       {
         "name": "Amoxicillin",
         "dosage": "500mg",
         "frequency": "3 times daily",
         "duration": "7 days"
       }
     ],
     "diagnosis": ["Pneumonia"],
     "instructions": "Complete full course"
   }
   ```

3. **Handwriting Recognition:**
   - Fine-tune on medical handwriting dataset
   - Better accuracy for cursive text

---

This implementation gives you **working OCR** today without backend!
