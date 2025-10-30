# OCR Integration Testing Guide

## 🚀 Quick Start

This guide will help you test the newly integrated OCR functionality for prescription text extraction.

---

## 📋 Prerequisites

### 1. System Requirements
- **Python 3.9+** installed and added to PATH
- **Node.js 18+** with npm
- **Windows PowerShell** (for setup scripts)
- **Tesseract OCR** (will be installed via setup script)

### 2. Frontend Running
Ensure your React frontend is already running:
```powershell
# In project root (d:\kpr 3)
npm run dev
```
Frontend should be accessible at: `http://localhost:5173`

---

## 🔧 Backend Setup

### Step 1: Run Automated Setup Script

Navigate to backend folder and run the setup script:

```powershell
cd backend
.\setup.ps1
```

**What this script does:**
- ✅ Checks Python installation
- ✅ Installs Tesseract OCR (via Chocolatey)
- ✅ Creates Python virtual environment
- ✅ Installs all Python dependencies
- ✅ Creates `.env` configuration file
- ✅ Starts the Flask server

**Expected Output:**
```
=== AI Radiologist Backend Setup ===

Checking Python installation...
✓ Found: Python 3.11.5

Checking Tesseract OCR installation...
✓ Tesseract OCR already installed at: C:\Program Files\Tesseract-OCR\tesseract.exe

Creating virtual environment...
✓ Virtual environment created

Installing Python dependencies...
✓ Dependencies installed successfully!

Configuring environment variables...
✓ Created .env file from template

Testing Flask server...
Starting server on http://localhost:5000

 * Running on http://127.0.0.1:5000
 * Press CTRL+C to quit
```

### Step 2: Manual Setup (If Script Fails)

If the automated script fails, follow these manual steps:

#### A. Install Tesseract OCR Manually

**Option 1: Chocolatey (Recommended)**
```powershell
choco install tesseract -y
```

**Option 2: Direct Download**
1. Download from: https://github.com/UB-Mannheim/tesseract/wiki
2. Run installer: `tesseract-ocr-w64-setup-5.3.3.20231005.exe`
3. Install to: `C:\Program Files\Tesseract-OCR`
4. Add to PATH: `C:\Program Files\Tesseract-OCR`

**Verify Installation:**
```powershell
tesseract --version
```

#### B. Create Virtual Environment
```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
```

#### C. Install Python Dependencies
```powershell
pip install -r requirements.txt
```

**Dependencies installed:**
- Flask 3.0.0 (Web framework)
- Flask-CORS 4.0.0 (CORS handling)
- pytesseract 0.3.10 (OCR wrapper)
- opencv-python 4.8.1.78 (Image preprocessing)
- Pillow 10.1.0 (Image handling)
- numpy 1.26.2 (Array operations)

#### D. Configure Environment
```powershell
copy .env.example .env
```

Edit `.env` file to set Tesseract path:
```env
TESSERACT_PATH=C:\Program Files\Tesseract-OCR\tesseract.exe
```

#### E. Start Flask Server
```powershell
python app.py
```

---

## 🧪 Testing the OCR Integration

### Test 1: Backend Health Check

Verify backend is running:

```powershell
# In a new PowerShell window
curl http://localhost:5000/api/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "message": "Backend server is running",
  "tesseract_available": true,
  "tesseract_version": "tesseract 5.3.3"
}
```

### Test 2: OCR Extraction via API

Test OCR endpoint with a sample image:

```powershell
# Upload a prescription image
curl -X POST http://localhost:5000/api/ocr/extract `
  -F "image=@sample_prescription.jpg" `
  -H "Content-Type: multipart/form-data"
```

**Expected Response:**
```json
{
  "success": true,
  "raw_text": "Patient: John Doe\nMedication: Amoxicillin 500mg\nDosage: Take 1 tablet 3 times daily\nDuration: 7 days",
  "structured_data": {
    "medications": ["Amoxicillin"],
    "dosages": ["500mg"],
    "frequencies": ["3 times daily"],
    "symptoms": []
  }
}
```

### Test 3: Frontend UI Testing

Now test the complete integration from the UI:

1. **Navigate to Upload Notes Page**
   - Open browser: `http://localhost:5173`
   - Click "Sign In" (use any test credentials)
   - Navigate to "Upload Notes" from bottom navigation

2. **Upload Prescription Image**
   - Click "Upload Prescription (OCR)" button
   - Select a prescription image (JPG, PNG, PDF)
   - **Expected Behavior:**
     - ✅ Image preview appears immediately
     - ✅ Progress bar shows: "Extracting text... 30% → 60% → 90% → 100%"
     - ✅ Spinning loader during extraction
     - ✅ Green checkmark when complete

3. **Verify OCR Results**
   - **Extracted Text Box** should show:
     - Gray background box with prescription text
     - Full raw text extracted from image
     - Max height with scroll if long text
   
   - **Detected Medications** should show:
     - Blue background section
     - Pills/badges with medication names
     - Example: "Amoxicillin", "Ciprofloxacin", "Omeprazole"

4. **Backend Unavailable Warning**
   - Stop Flask server (Ctrl+C)
   - Try uploading again
   - **Expected Behavior:**
     - ✅ Orange warning box appears
     - ✅ Message: "Backend server not responding"
     - ✅ Instruction to run Flask server

5. **Continue to Processing**
   - Click "Continue" button
   - Verify extracted text + manual notes saved to localStorage
   - Check developer console: `localStorage.getItem('doctorNotes')`

---

## 📊 Test Data Samples

### Sample Prescription Images

Create test images with the following content:

#### Test Case 1: Basic Prescription
```
Dr. Sarah Johnson, MD
General Hospital

Patient: John Doe
Age: 45 years
Date: Jan 15, 2025

Rx:
1. Amoxicillin 500mg
   Take 1 tablet 3 times daily for 7 days
   
2. Ibuprofen 400mg
   Take 1 tablet every 6 hours as needed for pain

Signature: Dr. Sarah Johnson
```

#### Test Case 2: Multiple Medications
```
Patient: Jane Smith
DOB: 03/15/1980

Medications:
- Omeprazole 20mg - Once daily before breakfast
- Metformin 500mg - Twice daily with meals
- Lisinopril 10mg - Once daily in morning
- Atorvastatin 40mg - Once daily at bedtime

Follow-up: 2 weeks
```

#### Test Case 3: Specialist Prescription
```
Cardiology Department
Dr. Michael Chen

Patient: Robert Williams
MRN: 12345678

Diagnosis: Hypertension, Type 2 Diabetes

Treatment Plan:
1. Lisinopril 20mg PO daily
2. Hydrochlorothiazide 25mg PO daily
3. Metoprolol 50mg PO BID
4. Aspirin 81mg PO daily

Next appointment: Feb 1, 2025
```

### Expected OCR Results

For **Test Case 1**, OCR should detect:
- **Medications:** Amoxicillin, Ibuprofen
- **Dosages:** 500mg, 400mg
- **Frequencies:** "3 times daily", "every 6 hours"

For **Test Case 2**, OCR should detect:
- **Medications:** Omeprazole, Metformin, Lisinopril, Atorvastatin
- **Dosages:** 20mg, 500mg, 10mg, 40mg
- **Frequencies:** "Once daily", "Twice daily"

---

## 🐛 Troubleshooting

### Issue 1: Backend Not Starting

**Error:** `ModuleNotFoundError: No module named 'flask'`

**Solution:**
```powershell
# Ensure virtual environment is activated
cd backend
venv\Scripts\Activate.ps1

# Reinstall dependencies
pip install -r requirements.txt
```

---

### Issue 2: Tesseract Not Found

**Error:** `TesseractNotFoundError: tesseract is not installed or it's not in your PATH`

**Solution:**
```powershell
# Check Tesseract installation
tesseract --version

# If not found, install manually:
choco install tesseract -y

# Or download from:
# https://github.com/UB-Mannheim/tesseract/wiki
```

Update `.env` file:
```env
TESSERACT_PATH=C:\Program Files\Tesseract-OCR\tesseract.exe
```

---

### Issue 3: CORS Error in Browser

**Error:** `Access to XMLHttpRequest at 'http://localhost:5000' blocked by CORS policy`

**Solution:**
Ensure Flask-CORS is installed and configured in `app.py`:

```python
from flask_cors import CORS

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://localhost:5176"])
```

Restart Flask server after changes.

---

### Issue 4: Poor OCR Accuracy

**Problem:** Text extraction is incorrect or incomplete

**Solutions:**

1. **Image Quality**
   - Use high-resolution images (at least 300 DPI)
   - Ensure good lighting (no shadows)
   - Keep text horizontal (not tilted)

2. **Preprocessing Issues**
   - Backend applies automatic preprocessing:
     - Grayscale conversion
     - Thresholding (binarization)
     - Noise removal
     - Deskewing (rotation correction)
   
   - For very poor quality images, manual enhancement may be needed

3. **Tesseract Configuration**
   - Try different PSM (Page Segmentation Mode):
   ```python
   # In app.py, line 90
   text = pytesseract.image_to_string(processed, config='--psm 6')
   # PSM modes:
   # 3 = Fully automatic page segmentation (default)
   # 6 = Assume a single uniform block of text
   # 11 = Sparse text (find as much text as possible)
   ```

---

### Issue 5: Backend Timeout

**Error:** `Request timeout` or no response after 30 seconds

**Solution:**

Large images take longer to process. Increase timeout in `UploadNotes.tsx`:

```typescript
// Line 35 - Add timeout to fetch
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 seconds

const response = await fetch(`${API_BASE_URL}/ocr/extract`, {
  method: 'POST',
  body: formData,
  signal: controller.signal
});

clearTimeout(timeoutId);
```

Or resize images before upload:
```typescript
// Add image compression before sending
const compressedFile = await compressImage(file, 1920, 1080);
formData.append('image', compressedFile);
```

---

## 📈 Performance Benchmarks

Expected processing times:

| Image Size | Resolution | Processing Time |
|------------|------------|-----------------|
| 500 KB     | 1920x1080  | 2-3 seconds     |
| 1 MB       | 2560x1440  | 4-5 seconds     |
| 3 MB       | 4K (3840x2160) | 8-10 seconds |
| 5 MB+      | Very high  | 15+ seconds     |

**Optimization tips:**
- Resize images to max 1920px width before upload
- Use JPEG compression (quality 85%)
- Crop to relevant area (prescription only, not full page)

---

## ✅ Testing Checklist

Before marking OCR integration complete, verify:

### Backend Tests
- [ ] Flask server starts without errors
- [ ] `/api/health` endpoint returns 200 status
- [ ] Tesseract version detected correctly
- [ ] `/api/ocr/extract` accepts multipart/form-data
- [ ] `/api/ocr/extract` accepts base64 images
- [ ] Preprocessing pipeline works (grayscale, threshold, etc.)
- [ ] Medication extraction works
- [ ] Dosage extraction works
- [ ] Frequency extraction works

### Frontend Tests
- [ ] Upload button opens file picker
- [ ] Image preview displays after selection
- [ ] Progress bar animates (0% → 100%)
- [ ] Extracted text appears in gray box
- [ ] Medications show as blue badges
- [ ] Backend warning shows when server down
- [ ] Manual notes + extracted text combine
- [ ] Data saved to localStorage correctly
- [ ] Continue button navigates to processing

### Integration Tests
- [ ] End-to-end flow: upload → extract → display → save → continue
- [ ] Multiple uploads in same session
- [ ] Large image handling (3MB+)
- [ ] PDF upload support
- [ ] Error handling for invalid files
- [ ] Network error handling
- [ ] Timeout handling

---

## 🎯 Next Steps

After successful testing:

1. **Add Real AI Model Integration**
   - Replace mock predictions in `/api/analyze`
   - Integrate Vision-Language Fusion Network
   - Add multi-disease classification

2. **Improve OCR Accuracy**
   - Train custom Tesseract model for medical text
   - Add post-processing NLP for medication normalization
   - Implement confidence scores

3. **Add Database Storage**
   - Replace localStorage with PostgreSQL
   - Store prescription images in cloud storage (AWS S3)
   - Add user authentication with JWT

4. **HIPAA Compliance**
   - Add encryption for PHI data
   - Implement audit logging
   - Add access controls

5. **Production Deployment**
   - Dockerize Flask backend
   - Deploy to AWS/Azure/GCP
   - Set up CI/CD pipeline
   - Add monitoring (Sentry, DataDog)

---

## 📞 Support

If you encounter issues not covered in this guide:

1. Check Flask server logs in terminal
2. Check browser console for frontend errors
3. Verify Tesseract installation: `tesseract --version`
4. Review `backend/README.md` for detailed API documentation
5. Check `MISSING_FEATURES_ANALYSIS.md` for roadmap

---

## 📚 Additional Resources

- **Tesseract Documentation:** https://tesseract-ocr.github.io/
- **Flask Documentation:** https://flask.palletsprojects.com/
- **pytesseract Guide:** https://pypi.org/project/pytesseract/
- **OpenCV Python Tutorial:** https://docs.opencv.org/
- **React TypeScript:** https://react-typescript-cheatsheet.netlify.app/

---

**Last Updated:** January 2025  
**Version:** 1.0.0
