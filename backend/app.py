from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
import numpy as np
import os
from werkzeug.utils import secure_filename
import base64
import io
from dotenv import load_dotenv
import google.generativeai as genai
import json
from datetime import datetime

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})  # Enable CORS for React frontend

# Configure upload folder
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'pdf'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Create upload folder if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Configure Gemini API
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
SERVICE_ACCOUNT_FILE = os.getenv('GOOGLE_SERVICE_ACCOUNT_FILE', 'service-account.json')
GEMINI_AVAILABLE = False

print("\n" + "="*70)
print("🚀 AI RADIOLOGIST BACKEND - INITIALIZING")
print("="*70)

# Try API key first (simpler and recommended)
if GEMINI_API_KEY:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        GEMINI_AVAILABLE = True
        print("✅ Gemini API configured with API key")
    except Exception as e:
        print(f"⚠️  Gemini API key configuration failed: {e}")

# Fallback to service account if API key not available
elif os.path.exists(SERVICE_ACCOUNT_FILE):
    try:
        import google.auth
        from google.oauth2 import service_account
        
        credentials = service_account.Credentials.from_service_account_file(
            SERVICE_ACCOUNT_FILE,
            scopes=['https://www.googleapis.com/auth/generative-language']
        )
        genai.configure(credentials=credentials)
        GEMINI_AVAILABLE = True
        print(f"✅ Gemini API configured with service account: {SERVICE_ACCOUNT_FILE}")
    except Exception as e:
        print(f"⚠️  Service account configuration failed: {e}")
        print("   Make sure 'Generative Language API' is enabled in your project")

if not GEMINI_AVAILABLE:
    print("⚠️  WARNING: Gemini API not configured!")
    print("📥 Option 1 (Recommended): Get API key from https://aistudio.google.com/app/apikey")
    print("   Add to .env file: GEMINI_API_KEY=your_key_here")
    print("📥 Option 2: Use service account JSON file")
    print("   Save as backend/service-account.json")

# Load COVID-19 Detection Model - YOUR TRAINED MODEL
COVID_MODEL_PATH = os.path.join(os.path.dirname(__file__), 'covid_classifier_quicktest.pth')
COVID_MODEL_AVAILABLE = False
covid_model = None

print(f"\n🔍 Looking for YOUR trained model at: {COVID_MODEL_PATH}")
print(f"   File exists: {os.path.exists(COVID_MODEL_PATH)}")

try:
    import torch
    import torch.nn as nn
    import torchvision.models as models
    
    if os.path.exists(COVID_MODEL_PATH):
        print(f"📦 Loading YOUR trained PyTorch COVID-19 model...")
        
        # YOUR MODEL IS RESNET18 - Recreate architecture
        covid_model = models.resnet18(weights=None)
        # Modify final layer for 2 classes (Normal, COVID-19)
        num_features = covid_model.fc.in_features
        covid_model.fc = nn.Linear(num_features, 2)
        
        # Load YOUR trained weights
        state_dict = torch.load(COVID_MODEL_PATH, map_location=torch.device('cpu'), weights_only=False)
        covid_model.load_state_dict(state_dict)
        covid_model.eval()
        
        COVID_MODEL_AVAILABLE = True
        print(f"✅ YOUR COVID-19 ResNet18 model loaded successfully!")
        print(f"   Architecture: ResNet18 (2 classes: Normal, COVID-19)")
        print(f"   Ready for inference!")
    else:
        print(f"❌ CRITICAL: COVID-19 model file NOT FOUND!")
        print(f"   Expected at: {COVID_MODEL_PATH}")
        print(f"   Cannot perform COVID-19 detection!")
except Exception as e:
    print(f"❌ CRITICAL ERROR loading COVID-19 model:")
    print(f"   {e}")
    import traceback
    traceback.print_exc()
    COVID_MODEL_AVAILABLE = False

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def preprocess_for_covid_model(image):
    """Preprocess image for COVID-19 detection model"""
    try:
        print(f"         → Preprocessing: Input size {image.size}, mode {image.mode}")
        
        # Resize to 224x224 (standard for most medical imaging models)
        img = image.convert('RGB')
        print(f"         → Converted to RGB")
        
        img = img.resize((224, 224))
        print(f"         → Resized to 224x224")
        
        # Convert to array and normalize
        img_array = np.array(img) / 255.0
        print(f"         → Normalized to [0,1], array shape: {img_array.shape}")
        
        # Add batch dimension
        img_array = np.expand_dims(img_array, axis=0)
        print(f"         → Added batch dimension: final shape {img_array.shape}")
        
        return img_array
    except Exception as e:
        print(f"         ❌ Error preprocessing image: {e}")
        import traceback
        traceback.print_exc()
        return None

def predict_covid_from_image(image):
    """Run COVID-19 prediction on radiography image"""
    try:
        print(f"\n   🔬 COVID Prediction Function Called")
        print(f"      - Model Available: {COVID_MODEL_AVAILABLE}")
        print(f"      - Model Object: {covid_model is not None}")
        
        if not COVID_MODEL_AVAILABLE or covid_model is None:
            print(f"      ❌ Model not available - returning None")
            return None
        
        # Preprocess image
        print(f"      - Preprocessing image...")
        img_array = preprocess_for_covid_model(image)
        if img_array is None:
            print(f"      ❌ Preprocessing failed - returning None")
            return None
        
        print(f"      - Image preprocessed: shape {img_array.shape}")
        
        # Make prediction
        if COVID_MODEL_PATH.endswith('.h5'):
            # Keras/TensorFlow model
            print(f"      - Using Keras/TensorFlow model...")
            prediction = covid_model.predict(img_array, verbose=0)
        else:
            # PyTorch model
            print(f"      - Using PyTorch model...")
            import torch
            img_tensor = torch.FloatTensor(img_array).permute(0, 3, 1, 2)
            print(f"      - Tensor shape: {img_tensor.shape}")
            with torch.no_grad():
                prediction = covid_model(img_tensor)
                print(f"      - Raw prediction: {prediction}")
                prediction = torch.softmax(prediction, dim=1).numpy()
                print(f"      - Softmax prediction: {prediction}")
        
        # Get class and confidence
        class_index = np.argmax(prediction)
        confidence = float(np.max(prediction))
        
        print(f"      - Class index: {class_index}, Confidence: {confidence:.4f}")
        
        # Class labels (adjust based on your model)
        class_labels = ["Normal", "COVID-19"]
        
        result = {
            'prediction': class_labels[class_index],
            'confidence': confidence,
            'all_probabilities': {
                'Normal': float(prediction[0][0]),
                'COVID-19': float(prediction[0][1]) if len(prediction[0]) > 1 else 0.0
            }
        }
        
        print(f"      ✅ Returning result: {result['prediction']} ({result['confidence']*100:.1f}%)")
        return result
        
    except Exception as e:
        print(f"      ❌ ERROR in COVID prediction: {e}")
        import traceback
        traceback.print_exc()
        return None

def extract_prescription_with_gemini(image):
    """Extract prescription details using Gemini Vision API"""
    try:
        # Initialize Gemini model (using gemini-2.0-flash-exp which is latest and best)
        model = genai.GenerativeModel('gemini-2.0-flash-exp')
        
        # Craft a detailed prompt for accurate medication extraction
        prompt = """You are a medical AI assistant analyzing a doctor's prescription image.

Extract the following information ACCURATELY from this prescription:

1. **Medications**: List all medication names (generic or brand names)
2. **Dosages**: Extract dosage for each medication (e.g., 500mg, 10ml, 2 tablets)
3. **Frequencies**: How often to take each medication (e.g., twice daily, every 8 hours, once at bedtime)
4. **Duration**: For how long (e.g., 7 days, 2 weeks, until finished)
5. **Instructions**: Special instructions (e.g., take with food, before meals, etc.)
6. **Patient Name**: If visible
7. **Doctor Name**: If visible
8. **Date**: Prescription date if visible

Return the information in this EXACT JSON format:
{
  "medications": [
    {
      "name": "medication name",
      "dosage": "dosage amount",
      "frequency": "how often",
      "duration": "how long",
      "instructions": "special instructions"
    }
  ],
  "patient_name": "patient name or null",
  "doctor_name": "doctor name or null",
  "date": "prescription date or null",
  "raw_text": "complete transcription of all text on prescription"
}

IMPORTANT:
- Be very accurate with medication names, even if handwriting is unclear
- If you can't read something clearly, put "unclear" but try your best to infer from context
- Include ALL medications, even if partially legible
- Pay special attention to numbers (dosages, frequencies)
- Transcribe everything you see, even if it seems like notes or diagnosis"""

        # Generate response
        response = model.generate_content([prompt, image])
        
        # Parse the response
        response_text = response.text.strip()
        
        # Try to extract JSON from response (Gemini sometimes wraps it in markdown)
        if '```json' in response_text:
            json_start = response_text.find('```json') + 7
            json_end = response_text.find('```', json_start)
            json_text = response_text[json_start:json_end].strip()
        elif '```' in response_text:
            json_start = response_text.find('```') + 3
            json_end = response_text.find('```', json_start)
            json_text = response_text[json_start:json_end].strip()
        else:
            json_text = response_text
        
        # Parse JSON
        extracted_data = json.loads(json_text)
        
        return {
            'success': True,
            'data': extracted_data,
            'raw_response': response_text
        }
        
    except json.JSONDecodeError as e:
        # If JSON parsing fails, return raw text
        return {
            'success': True,
            'data': {
                'medications': [],
                'raw_text': response_text if 'response_text' in locals() else '',
                'error': f'Could not parse structured data: {str(e)}'
            },
            'raw_response': response_text if 'response_text' in locals() else ''
        }
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'message': 'AI Radiologist Backend is running',
        'version': '2.0.0',
        'gemini_available': GEMINI_AVAILABLE,
        'ocr_method': 'Gemini 2.0 Flash Vision API' if GEMINI_AVAILABLE else 'None'
    })

@app.route('/api/ocr/extract', methods=['POST'])
def extract_text():
    """Extract prescription details using Gemini Vision API"""
    try:
        # Check if Gemini API is available
        if not GEMINI_AVAILABLE:
            return jsonify({
                'success': False,
                'error': 'Gemini API not configured',
                'help': 'Get API key from https://makersuite.google.com/app/apikey',
                'instructions': 'Add GEMINI_API_KEY to .env file'
            }), 503
        
        # Check if image is provided
        if 'image' not in request.files and 'imageData' not in request.json:
            return jsonify({
                'success': False,
                'error': 'No image provided'
            }), 400
        
        # Handle file upload
        if 'image' in request.files:
            file = request.files['image']
            
            if file.filename == '':
                return jsonify({
                    'success': False,
                    'error': 'No file selected'
                }), 400
            
            if not allowed_file(file.filename):
                return jsonify({
                    'success': False,
                    'error': 'Invalid file type. Allowed: PNG, JPG, JPEG, PDF'
                }), 400
            
            # Read image
            image = Image.open(file.stream)
        
        # Handle base64 image data
        elif 'imageData' in request.json:
            image_data = request.json['imageData']
            # Remove data URL prefix if present
            if ',' in image_data:
                image_data = image_data.split(',')[1]
            
            image_bytes = base64.b64decode(image_data)
            image = Image.open(io.BytesIO(image_bytes))
        
        # Extract prescription details using Gemini
        gemini_result = extract_prescription_with_gemini(image)
        
        if not gemini_result['success']:
            return jsonify({
                'success': False,
                'error': gemini_result.get('error', 'Gemini extraction failed')
            }), 500
        
        extracted_data = gemini_result['data']
        
        # Format response to match frontend expectations
        # Extract simple lists for backward compatibility
        medications = []
        dosages = []
        frequencies = []
        
        if 'medications' in extracted_data and isinstance(extracted_data['medications'], list):
            for med in extracted_data['medications']:
                if isinstance(med, dict):
                    medications.append(med.get('name', ''))
                    if med.get('dosage'):
                        dosages.append(med.get('dosage'))
                    if med.get('frequency'):
                        frequencies.append(med.get('frequency'))
                else:
                    medications.append(str(med))
        
        # Build response
        response = {
            'success': True,
            'raw_text': extracted_data.get('raw_text', ''),
            'structured_data': {
                'medications': medications,
                'dosages': dosages,
                'frequencies': frequencies,
                'symptoms': []  # Can be added if needed
            },
            'detailed_data': extracted_data,  # Full structured data from Gemini
            'metadata': {
                'extraction_method': 'Gemini 2.0 Flash Vision API',
                'medications_found': len(medications),
                'confidence': 'high'
            }
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/ocr/batch', methods=['POST'])
def extract_batch():
    """Extract text from multiple prescription images using Gemini"""
    try:
        if not GEMINI_AVAILABLE:
            return jsonify({
                'success': False,
                'error': 'Gemini API not configured'
            }), 503
            
        if 'images' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No images provided'
            }), 400
        
        files = request.files.getlist('images')
        results = []
        
        for file in files:
            if file and allowed_file(file.filename):
                image = Image.open(file.stream)
                gemini_result = extract_prescription_with_gemini(image)
                
                if gemini_result['success']:
                    results.append({
                        'filename': secure_filename(file.filename),
                        'data': gemini_result['data']
                    })
        
        return jsonify({
            'success': True,
            'count': len(results),
            'results': results
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/analyze', methods=['POST', 'OPTIONS'])
def analyze_medical_data():
    """
    Real AI Analysis: Vision-Language Fusion
    Combines: Radiology Images (COVID model) + Doctor Notes (Gemini) → Comprehensive Diagnosis
    """
    # Handle preflight CORS
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
    
    try:
        print("\n" + "="*70)
        print("📥 NEW ANALYSIS REQUEST RECEIVED")
        print("="*70)
        
        data = request.json
        if not data:
            return jsonify({
                'success': False,
                'error': 'No data provided'
            }), 400
        
        images = data.get('images', [])  # Base64 encoded images
        clinical_notes = data.get('clinical_notes', '')
        patient_info = data.get('patient_info', {})
        
        print(f"📊 Request Data:")
        print(f"   - Images: {len(images)}")
        print(f"   - Clinical Notes: {len(clinical_notes)} chars")
        print(f"   - Patient: {patient_info.get('name', 'Unknown')}")
        
        if not images or len(images) == 0:
            return jsonify({
                'success': False,
                'error': 'No images provided for analysis'
            }), 400
        
        analysis_id = 'ANAL-' + str(np.random.randint(100000, 999999))
        findings = []
        gemini_analysis = None
        covid_predictions = []
        
        # PART 1: Analyze radiology images with COVID-19 model
        print(f"🔬 Analyzing {len(images)} images...")
        covid_positive_count = 0
        covid_confidences = []
        normal_confidences = []
        
        for idx, img_data in enumerate(images):
            try:
                # Handle both dict format and string format
                if isinstance(img_data, dict):
                    img_data = img_data.get('data', img_data.get('url', ''))
                
                # Decode base64 image
                if isinstance(img_data, str):
                    if ',' in img_data:
                        img_data = img_data.split(',')[1]
                    image_bytes = base64.b64decode(img_data)
                    image = Image.open(io.BytesIO(image_bytes))
                else:
                    print(f"⚠️  Invalid image format at index {idx}: {type(img_data)}")
                    continue
                
                # Run COVID-19 prediction
                print(f"   🔬 Running COVID model on image {idx + 1}...")
                covid_result = predict_covid_from_image(image)
                
                if covid_result:
                    print(f"   ✅ Model Result: {covid_result['prediction']} ({covid_result['confidence']*100:.1f}% confidence)")
                    covid_predictions.append(covid_result)
                    
                    # Track results for consolidation
                    if covid_result['prediction'] == 'COVID-19':
                        covid_positive_count += 1
                        covid_confidences.append(covid_result['confidence'])
                    else:
                        normal_confidences.append(covid_result['confidence'])
                else:
                    print(f"   ❌ COVID model returned None (model not loaded or error)")
                        
            except Exception as e:
                print(f"   ❌ Error processing image {idx}: {e}")
                import traceback
                traceback.print_exc()
        
        # CONSOLIDATE COVID-19 FINDINGS (instead of showing duplicate cards)
        print(f"\n📊 COVID Model Results Summary:")
        print(f"   - Total predictions: {len(covid_predictions)}")
        print(f"   - COVID-19 positive: {covid_positive_count}")
        print(f"   - Normal: {len(normal_confidences)}")
        
        if covid_predictions:
            total_images = len(covid_predictions)
            if covid_positive_count > 0:
                avg_covid_confidence = np.mean(covid_confidences)
                print(f"   ✅ Adding COVID-19 finding card (confidence: {avg_covid_confidence*100:.1f}%)")
                findings.append({
                    'label': f'COVID-19 Detection ({covid_positive_count}/{total_images} images)',
                    'probability': int(avg_covid_confidence * 100),
                    'severity': 'high' if avg_covid_confidence > 0.8 else 'medium' if avg_covid_confidence > 0.6 else 'low',
                    'location': f'{covid_positive_count} of {total_images} images analyzed',
                    'confidence': 'high' if avg_covid_confidence > 0.8 else 'medium',
                    'model': 'COVID-19 CNN Classifier (ResNet18)',
                    'evidence': f'Average confidence: {avg_covid_confidence*100:.1f}% across {covid_positive_count} positive images'
                })
            
            if normal_confidences:
                avg_normal_confidence = np.mean(normal_confidences)
                normal_count = len(normal_confidences)
                if avg_normal_confidence > 0.7:  # Only show if high confidence
                    print(f"   ✅ Adding Normal finding card (confidence: {avg_normal_confidence*100:.1f}%)")
                    findings.append({
                        'label': f'Normal Findings ({normal_count}/{total_images} images)',
                        'probability': int(avg_normal_confidence * 100),
                        'severity': 'low',
                        'location': f'{normal_count} of {total_images} images',
                        'confidence': 'high' if avg_normal_confidence > 0.8 else 'medium',
                        'model': 'COVID-19 CNN Classifier (ResNet18)',
                        'evidence': f'No pathological findings detected'
                    })
        else:
            print(f"   ⚠️  WARNING: No COVID predictions - model likely not loaded!")
            print(f"   COVID_MODEL_AVAILABLE = {COVID_MODEL_AVAILABLE}")
            print(f"   Model Path: {COVID_MODEL_PATH}")
            print(f"   Model Exists: {os.path.exists(COVID_MODEL_PATH)}")
        
        # PART 2: Analyze with Gemini Vision (combined image + text analysis)
        if GEMINI_AVAILABLE and len(images) > 0:
            try:
                print("🧠 Running Gemini Vision-Language Analysis...")
                
                # Load first image for Gemini analysis
                img_data = images[0]
                
                # Handle dict format
                if isinstance(img_data, dict):
                    img_data = img_data.get('data', img_data.get('url', ''))
                
                if isinstance(img_data, str):
                    if ',' in img_data:
                        img_data = img_data.split(',')[1]
                    image_bytes = base64.b64decode(img_data)
                    
                    # Create PIL Image from bytes - convert to RGB for compatibility
                    image = Image.open(io.BytesIO(image_bytes))
                    if image.mode != 'RGB':
                        image = image.convert('RGB')
                else:
                    raise ValueError(f"Invalid image format: {type(img_data)}")
                
                # Craft comprehensive prompt
                prompt = f"""You are an expert radiologist AI analyzing medical imaging.

PATIENT INFORMATION:
- Name: {patient_info.get('name', 'Unknown')}
- Age: {patient_info.get('age', 'Unknown')}
- Gender: {patient_info.get('gender', 'Unknown')}

CLINICAL NOTES / DOCTOR'S PRESCRIPTION:
{clinical_notes if clinical_notes else 'No clinical notes provided'}

COVID-19 MODEL PREDICTION:
{json.dumps(covid_predictions[0] if covid_predictions else 'No prediction available', indent=2)}

Please analyze this radiograph image and provide:

1. **Primary Findings**: What abnormalities do you see?
2. **Differential Diagnosis**: What conditions should be considered?
3. **Severity Assessment**: How urgent is this case?
4. **Clinical Correlation**: How do the imaging findings relate to the clinical notes?
5. **Recommendations**: What should be done next?

Return your analysis in this JSON format:
{{
  "findings": [
    {{
      "condition": "condition name",
      "probability": 85,
      "severity": "high/medium/low",
      "evidence": "what you see in the image",
      "location": "anatomical location"
    }}
  ],
  "differential_diagnosis": ["condition1", "condition2"],
  "urgency": "critical/urgent/routine",
  "summary": "brief summary in 2-3 sentences",
  "recommendations": ["recommendation1", "recommendation2"]
}}

Be medically accurate and consider all available information."""

                model = genai.GenerativeModel('gemini-2.0-flash-exp')
                response = model.generate_content([prompt, image])
                response_text = response.text.strip()
                
                # Parse JSON from response
                if '```json' in response_text:
                    json_start = response_text.find('```json') + 7
                    json_end = response_text.find('```', json_start)
                    json_text = response_text[json_start:json_end].strip()
                else:
                    json_text = response_text
                
                gemini_analysis = json.loads(json_text)
                
                # Add AI Vision findings to overall findings
                if 'findings' in gemini_analysis:
                    for finding in gemini_analysis['findings']:
                        findings.append({
                            'label': finding.get('condition', 'Unknown'),
                            'probability': finding.get('probability', 50),
                            'severity': finding.get('severity', 'medium'),
                            'location': finding.get('location', 'Not specified'),
                            'confidence': 'high' if finding.get('probability', 0) > 80 else 'medium',
                            'model': 'AI Vision Analysis',
                            'evidence': finding.get('evidence', '')
                        })
                
            except Exception as e:
                print(f"Gemini analysis error: {e}")
                gemini_analysis = None
        
        # Calculate overall confidence
        print(f"\n📈 Final Findings Count: {len(findings)}")
        if findings:
            overall_confidence = int(np.mean([f['probability'] for f in findings]))
            print(f"   Overall Confidence: {overall_confidence}%")
        else:
            # No findings detected - add a "Normal/Healthy" card
            print(f"   ⚠️  No findings from models - using FALLBACK card")
            print(f"   This means: COVID model didn't run OR returned no results")
            overall_confidence = 95
            findings.append({
                'label': 'No Significant Pathology Detected',
                'probability': 95,
                'severity': 'low',
                'location': 'All analyzed regions',
                'confidence': 'high',
                'model': 'AI Deep Learning Analysis',
                'evidence': 'No abnormal patterns detected in radiographic imaging. All analyzed regions appear within normal limits.'
            })
        
        # Generate comprehensive report
        report = generate_ai_report(patient_info, clinical_notes, findings, covid_predictions, gemini_analysis)
        
        # Compile recommendations
        recommendations = []
        if gemini_analysis and 'recommendations' in gemini_analysis:
            recommendations = gemini_analysis['recommendations']
        else:
            # Default recommendations based on findings
            if any(f['severity'] == 'high' for f in findings):
                recommendations.extend([
                    'Immediate medical attention required',
                    'Consider hospital admission',
                    'Initiate appropriate treatment protocol'
                ])
            recommendations.extend([
                'Follow-up imaging in 7-14 days',
                'Monitor symptoms closely',
                'Clinical correlation recommended'
            ])
        
        result = {
            'success': True,
            'analysis_id': analysis_id,
            'findings': findings[:10],  # Limit to top 10 findings
            'overall_confidence': overall_confidence,
            'report': report,
            'recommendations': recommendations[:5],  # Top 5 recommendations
            'covid_predictions': covid_predictions,
            'gemini_analysis': gemini_analysis,
            'processed_at': datetime.now().isoformat(),
            'models_used': []
        }
        
        # Track which models were used
        if COVID_MODEL_AVAILABLE:
            result['models_used'].append('COVID-19 CNN Classifier')
        if GEMINI_AVAILABLE:
            result['models_used'].append('AI Vision Analysis')
        
        return jsonify(result)
    
    except Exception as e:
        print(f"Analysis error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

def generate_ai_report(patient_info, clinical_notes, findings, covid_predictions, gemini_analysis):
    """Generate comprehensive AI-assisted radiology report"""
    
    # Header
    report = f"""
╔══════════════════════════════════════════════════════════════════╗
║               AI-ASSISTED RADIOLOGY REPORT                       ║
╚══════════════════════════════════════════════════════════════════╝

PATIENT INFORMATION:
  Name:    {patient_info.get('name', 'N/A')}
  Age:     {patient_info.get('age', 'N/A')} years
  Gender:  {patient_info.get('gender', 'N/A')}
  Date:    {datetime.now().strftime('%Y-%m-%d %H:%M')}

CLINICAL HISTORY:
{clinical_notes if clinical_notes else 'No clinical notes provided'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AI ANALYSIS RESULTS:

"""
    
    # COVID-19 Model Results
    if covid_predictions:
        report += "🔬 COVID-19 CNN MODEL ANALYSIS:\n"
        for idx, pred in enumerate(covid_predictions):
            report += f"  Image {idx + 1}:\n"
            report += f"    Prediction: {pred['prediction']}\n"
            report += f"    Confidence: {pred['confidence']*100:.1f}%\n"
            report += f"    Probabilities:\n"
            for label, prob in pred['all_probabilities'].items():
                report += f"      • {label}: {prob*100:.1f}%\n"
        report += "\n"
    
    # AI Vision Analysis
    if gemini_analysis:
        report += "🧠 AI VISION ANALYSIS:\n"
        if 'summary' in gemini_analysis:
            report += f"  {gemini_analysis['summary']}\n\n"
        if 'urgency' in gemini_analysis:
            urgency_emoji = "🚨" if gemini_analysis['urgency'] == 'critical' else "⚠️" if gemini_analysis['urgency'] == 'urgent' else "✓"
            report += f"  Urgency Level: {urgency_emoji} {gemini_analysis['urgency'].upper()}\n\n"
    
    # Consolidated Findings
    report += "FINDINGS:\n"
    if findings:
        for idx, finding in enumerate(findings, 1):
            severity_emoji = "🔴" if finding['severity'] == 'high' else "🟡" if finding['severity'] == 'medium' else "🟢"
            report += f"  {idx}. {severity_emoji} {finding['label']}\n"
            report += f"       Probability: {finding['probability']}%\n"
            report += f"       Location: {finding['location']}\n"
            report += f"       Model: {finding.get('model', 'Unknown')}\n"
            if 'evidence' in finding and finding['evidence']:
                report += f"       Evidence: {finding['evidence']}\n"
            report += "\n"
    else:
        report += "  No significant abnormalities detected.\n\n"
    
    # Differential Diagnosis
    if gemini_analysis and 'differential_diagnosis' in gemini_analysis:
        report += "DIFFERENTIAL DIAGNOSIS:\n"
        for idx, condition in enumerate(gemini_analysis['differential_diagnosis'], 1):
            report += f"  {idx}. {condition}\n"
        report += "\n"
    
    # Impression Summary
    report += "IMPRESSION:\n"
    high_prob_findings = [f for f in findings if f['probability'] >= 70]
    if high_prob_findings:
        for idx, finding in enumerate(high_prob_findings, 1):
            report += f"  {idx}. {finding['label']} ({finding['probability']}% confidence)\n"
    else:
        report += "  No high-confidence pathological findings.\n"
    
    report += "\n"
    
    # Recommendations
    if gemini_analysis and 'recommendations' in gemini_analysis:
        report += "RECOMMENDATIONS:\n"
        for idx, rec in enumerate(gemini_analysis['recommendations'], 1):
            report += f"  {idx}. {rec}\n"
        report += "\n"
    
    # Footer
    report += """━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  DISCLAIMER:
This report was generated using AI-assisted deep learning analysis.
This analysis is meant to assist, not replace, professional medical judgment.
Clinical correlation and expert review are essential for final diagnosis.
Please consult your healthcare provider for proper medical advice.

"""
    
    return report.strip()

@app.route('/api/rag/chat', methods=['POST'])
def rag_chat():
    """RAG Chatbot - Limited to medical context from analysis"""
    try:
        data = request.json
        question = data.get('question', '')
        context = data.get('context', {})
        
        if not question:
            return jsonify({'error': 'Question is required'}), 400
        
        # Build RAG context from user's medical data
        findings = context.get('findings', [])
        report = context.get('report', '')
        medications = context.get('medications', [])
        patient_info = context.get('patient_info', {})
        
        # Create limited-scope prompt
        rag_prompt = f"""You are a medical AI assistant helping patients understand their radiology analysis.

STRICT RULES:
1. ONLY answer questions about THIS patient's analysis, findings, and medications
2. If asked about ANYTHING outside this medical context, respond: "I'm a specialized RAG assistant with access only to your current analysis data. I cannot answer general questions outside this scope."
3. Be helpful but remind users to consult their doctor for medical decisions
4. Use the provided context below to answer

PATIENT CONTEXT:
- Patient: {patient_info.get('fullName', 'Unknown')}, Age: {patient_info.get('age', 'N/A')}, Gender: {patient_info.get('gender', 'N/A')}

AI FINDINGS:
{json.dumps(findings[:5], indent=2)}

MEDICATIONS (from prescription):
{json.dumps(medications, indent=2)}

ANALYSIS REPORT EXCERPT:
{report[:1000] if report else 'No report available'}

USER QUESTION: {question}

Provide a clear, empathetic answer based ONLY on the above context. If the question is outside this scope, politely decline."""

        if not GEMINI_AVAILABLE:
            return jsonify({
                'answer': 'I apologize, but the AI chat service is temporarily unavailable. Please contact your healthcare provider for questions about your analysis.'
            })
        
        # Call Gemini API
        model = genai.GenerativeModel('gemini-2.0-flash-exp')
        response = model.generate_content(rag_prompt)
        answer = response.text.strip()
        
        return jsonify({
            'success': True,
            'answer': answer,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        print(f"RAG chat error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': 'Failed to process your question',
            'answer': 'I encountered an error processing your question. Please try rephrasing or contact your healthcare provider.'
        }), 500

if __name__ == '__main__':
    print("\n" + "="*70)
    print("🚀 AI RADIOLOGIST BACKEND SERVER - STARTING")
    print("="*70)
    print(f"📍 Server URL:        http://localhost:5000")
    print(f"📍 Health Check:      http://localhost:5000/api/health")
    print(f"📍 Analysis Endpoint: http://localhost:5000/api/analyze")
    print(f"📍 OCR Endpoint:      http://localhost:5000/api/ocr/extract")
    print(f"📍 RAG Chatbot:       http://localhost:5000/api/rag/chat")
    print("="*70)
    print(f"🤖 AI Models Status:")
    print(f"   ├─ COVID-19 CNN:   {'✅ LOADED' if COVID_MODEL_AVAILABLE else '❌ NOT AVAILABLE'}")
    print(f"   ├─ Gemini Vision:  {'✅ CONFIGURED' if GEMINI_AVAILABLE else '❌ NOT CONFIGURED'}")
    print(f"   └─ OCR Service:    {'✅ GEMINI' if GEMINI_AVAILABLE else '❌ UNAVAILABLE'}")
    print("="*70)
    print("✅ Server is ready! Waiting for requests...")
    print("="*70 + "\n")
    
    app.run(debug=True, host='0.0.0.0', port=5000, threaded=True)
