# AI Radiologist Backend Setup

## Prerequisites

1. **Python 3.8+** installed
2. **Tesseract OCR** installed

### Install Tesseract OCR

#### Windows:
```bash
# Download installer from:
# https://github.com/UB-Mannheim/tesseract/wiki

# Or use chocolatey:
choco install tesseract

# Default path: C:\Program Files\Tesseract-OCR\tesseract.exe
```

#### Mac:
```bash
brew install tesseract
```

#### Linux:
```bash
sudo apt-get install tesseract-ocr
```

---

## Installation Steps

### 1. Create Virtual Environment
```bash
cd backend
python -m venv venv
```

### 2. Activate Virtual Environment

**Windows:**
```bash
venv\Scripts\activate
```

**Mac/Linux:**
```bash
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Tesseract Path (Windows Only)
Edit `app.py` line 24:
```python
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
```

### 5. Run the Server
```bash
python app.py
```

Server will start at: **http://localhost:5000**

---

## API Endpoints

### 1. Health Check
```
GET /api/health
```

**Response:**
```json
{
  "status": "healthy",
  "message": "AI Radiologist Backend is running",
  "version": "1.0.0"
}
```

---

### 2. OCR Text Extraction
```
POST /api/ocr/extract
Content-Type: multipart/form-data
```

**Request (File Upload):**
```
image: [prescription.jpg]
```

**Request (Base64):**
```json
{
  "imageData": "data:image/jpeg;base64,/9j/4AAQ..."
}
```

**Response:**
```json
{
  "success": true,
  "raw_text": "Dr. John Smith\nRx: Amoxicillin 500mg\nTake 3 times daily for 7 days...",
  "structured_data": {
    "medications": ["Amoxicillin"],
    "dosages": ["500mg"],
    "frequencies": ["3 times daily"],
    "symptoms": ["Fever", "Cough"]
  },
  "metadata": {
    "text_length": 150,
    "medications_found": 1,
    "confidence": "medium"
  }
}
```

---

### 3. AI Analysis (Mock)
```
POST /api/analyze
Content-Type: application/json
```

**Request:**
```json
{
  "images": ["base64_image_1", "base64_image_2"],
  "clinical_notes": "Patient complains of chest pain and fever",
  "patient_info": {
    "name": "John Doe",
    "age": 58,
    "gender": "Male"
  }
}
```

**Response:**
```json
{
  "success": true,
  "analysis_id": "ANAL-123456",
  "findings": [
    {
      "label": "Pneumonia",
      "probability": 85,
      "severity": "high",
      "location": "Lower right lobe",
      "confidence": "high"
    }
  ],
  "overall_confidence": 88,
  "report": "Full radiology report...",
  "recommendations": [
    "Immediate antibiotic therapy",
    "Follow-up chest X-ray in 48 hours"
  ]
}
```

---

## Testing

### Test with cURL

**Health Check:**
```bash
curl http://localhost:5000/api/health
```

**OCR Test:**
```bash
curl -X POST -F "image=@prescription.jpg" http://localhost:5000/api/ocr/extract
```

### Test with Postman
1. Import the API endpoints
2. Use `multipart/form-data` for file uploads
3. Use `application/json` for base64 images

---

## Folder Structure

```
backend/
├── app.py              # Main Flask application
├── requirements.txt    # Python dependencies
├── uploads/           # Uploaded files (auto-created)
├── venv/             # Virtual environment
└── README.md         # This file
```

---

## Frontend Integration

Update your React frontend to call the backend:

```typescript
// Upload prescription for OCR
const uploadPrescription = async (file: File) => {
  const formData = new FormData();
  formData.append('image', file);
  
  const response = await fetch('http://localhost:5000/api/ocr/extract', {
    method: 'POST',
    body: formData
  });
  
  const data = await response.json();
  return data;
};

// Analyze medical images
const analyzeImages = async (images: string[], notes: string, patient: any) => {
  const response = await fetch('http://localhost:5000/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      images,
      clinical_notes: notes,
      patient_info: patient
    })
  });
  
  const data = await response.json();
  return data;
};
```

---

## Next Steps

1. ✅ Basic OCR working
2. 🔄 Add authentication (JWT)
3. 🔄 Integrate real AI model
4. 🔄 Add database (PostgreSQL)
5. 🔄 Deploy to cloud (AWS/Azure)

---

## Troubleshooting

### Issue: "Tesseract not found"
**Solution:** Install Tesseract and update path in `app.py`

### Issue: "ModuleNotFoundError"
**Solution:** Activate venv and run `pip install -r requirements.txt`

### Issue: "CORS error"
**Solution:** Flask-CORS is already configured, check if server is running

---

## Production Deployment

For production, use:
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

Or use Docker:
```dockerfile
FROM python:3.11-slim
RUN apt-get update && apt-get install -y tesseract-ocr
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "app.py"]
```

---

**Backend is ready for OCR and future AI model integration!** 🚀
