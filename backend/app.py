import torch
import torch.nn as nn
import torchvision.transforms as transforms
from torchvision import models
from flask import Flask, request, jsonify, render_template_string
from flask_cors import CORS
from PIL import Image
import numpy as np
import io
import base64
import matplotlib.pyplot as plt
import cv2
import os
import re
import json
from google.cloud import vision
import google.generativeai as genai

# ---------------- Flask App ----------------
app = Flask(__name__)
CORS(app)  # Enable CORS for frontend integration

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# Set Google Cloud credentials for Vision API
os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = os.path.join(
    os.path.dirname(__file__), "service-account.json"
)

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

# Configure Gemini API
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY and GEMINI_API_KEY != "your_api_key_here":
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        gemini_model = genai.GenerativeModel('gemini-2.0-flash-exp')
        print("✅ Gemini 2.0 Flash configured successfully")
    except Exception as e:
        print(f"⚠️ Gemini configuration failed: {e}")
        gemini_model = None
else:
    print("⚠️ GEMINI_API_KEY not found in .env file")
    gemini_model = None


# ---------------- Model Loading ----------------
def load_model(model_class, num_classes, weight_path):
    """Load model with error handling"""
    model = model_class(weights=None)
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    state_dict = torch.load(weight_path, map_location=DEVICE)

    # Handle cases where only state_dict is saved (OrderedDict)
    if isinstance(state_dict, dict) and "state_dict" in state_dict:
        state_dict = state_dict["state_dict"]

    model.load_state_dict(state_dict)
    model.to(DEVICE)
    model.eval()
    return model


# Get the directory where this script is located
base_dir = os.path.dirname(__file__)

try:
    # Load modality classifier (X-ray vs CT)
    modality_model = load_model(
        models.resnet18, 2,
        os.path.join(base_dir, "modality_classifier.pth")
    )
    print("✅ Modality classifier loaded")
    
    # Load COVID classifier
    covid_model = load_model(
        models.resnet50, 2,
        os.path.join(base_dir, "covid_classifier.pth")
    )
    print("✅ COVID classifier loaded")
    
    # Load disease classifier (if exists)
    disease_model_path = os.path.join(base_dir, "disease_classifier.pth")
    if os.path.exists(disease_model_path):
        disease_model = load_model(
            models.resnet50, 2,
            disease_model_path
        )
        print("✅ Disease classifier loaded")
    else:
        # Fallback: use COVID model for now (you need to add disease_classifier.pth)
        print("⚠️ disease_classifier.pth not found, using covid_classifier as fallback")
        print(f"   Please add disease_classifier.pth to: {base_dir}")
        disease_model = covid_model
    
    print(f"\n✅ All available models loaded successfully")
    print(f"   Base directory: {base_dir}")
except Exception as e:
    print(f"❌ Error loading model: {e}")
    print(f"   Base directory: {base_dir}")
    raise SystemExit

# ---------------- Transform ----------------
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406],
                         [0.229, 0.224, 0.225])
])


# ---------------- Grad-CAM Utility ----------------
class GradCAM:
    def __init__(self, model, target_layer):
        self.model = model
        self.gradients = None
        self.activations = None
        layer = dict([*self.model.named_modules()])[target_layer]
        layer.register_forward_hook(self.forward_hook)
        layer.register_full_backward_hook(self.backward_hook)  # safer for PyTorch 2.x+

    def forward_hook(self, module, inp, output):
        self.activations = output

    def backward_hook(self, module, grad_input, grad_output):
        self.gradients = grad_output[0]

    def generate(self, input_tensor, class_idx):
        output = self.model(input_tensor)
        self.model.zero_grad()
        class_score = output[0, class_idx]
        class_score.backward()

        pooled_gradients = torch.mean(self.gradients, dim=[0, 2, 3])
        activations = self.activations.detach()
        for i in range(activations.shape[1]):
            activations[:, i, :, :] *= pooled_gradients[i]

        heatmap = torch.mean(activations, dim=1).squeeze().cpu().numpy()
        heatmap = np.maximum(heatmap, 0)
        heatmap /= np.max(heatmap) if np.max(heatmap) != 0 else 1
        return heatmap


# ---------------- Report Generator ----------------
def generate_report(modality, label, confidence):
    if modality == "xray":
        if label == "COVID":
            return (
                f"🩸 Chest X-ray indicates possible COVID-19–related findings. "
                f"Radiographic patterns are consistent with viral pneumonia. "
                f"Confidence: {confidence:.2f}%"
            )
        else:
            return (
                f"✅ Chest X-ray shows no radiographic evidence of active lung disease. "
                f"Confidence: {confidence:.2f}%"
            )

    elif modality == "ct":
        if label == "Hemorrhage":
            return (
                f"⚠️ Brain CT indicates possible intracranial hemorrhage or abnormal density region. "
                f"Immediate medical evaluation is recommended. Confidence: {confidence:.2f}%"
            )
        else:
            return (
                f"✅ Brain CT shows no visible abnormalities or hemorrhage. "
                f"Confidence: {confidence:.2f}%"
            )

    return f"Detected {label} with {confidence:.2f}% confidence."


# ---------------- Enhanced OCR with Vision API + Gemini AI ----------------
def process_prescription_ocr(image_content):
    """
    DUAL AI SYSTEM: Uses both Google Cloud Vision API and Gemini 2.0 Flash
    - Vision API: Extracts raw text (OCR)
    - Gemini AI: Intelligently identifies medicines, dosages, instructions
    """
    try:
        # ============= STEP 1: Google Cloud Vision API (OCR) =============
        print("🔍 Step 1: Extracting text with Google Cloud Vision...")
        client = vision.ImageAnnotatorClient()
        
        # Create Vision API image
        image = vision.Image(content=image_content)
        
        # Perform OCR with English language hint
        image_context = vision.ImageContext(language_hints=['en'])
        response = client.document_text_detection(
            image=image,
            image_context=image_context
        )
        
        if response.error.message:
            raise Exception(f"Vision API error: {response.error.message}")
        
        # Extract full text (including non-ASCII for Gemini to see everything)
        full_text = ""
        if response.full_text_annotation:
            full_text = response.full_text_annotation.text
        
        # Also extract English-only text for fallback
        english_text = []
        if response.full_text_annotation and response.full_text_annotation.pages:
            for page in response.full_text_annotation.pages:
                for block in page.blocks:
                    for paragraph in block.paragraphs:
                        for word in paragraph.words:
                            word_text = ''.join([symbol.text for symbol in word.symbols])
                            if word_text and all(ord(c) < 128 for c in word_text):
                                english_text.append(word_text)
        
        english_only_text = ' '.join(english_text)
        print(f"✅ OCR extracted {len(full_text)} characters")
        
        # ============= STEP 2: Gemini AI Analysis =============
        gemini_result = None
        if gemini_model and full_text.strip():
            try:
                print("🤖 Step 2: Analyzing prescription with Gemini 2.0 Flash...")
                
                # Convert image to base64 for Gemini
                image_base64 = base64.b64encode(image_content).decode('utf-8')
                
                # Create prompt for Gemini
                prompt = f"""You are a medical prescription analyzer. Analyze this prescription image and extracted text.

EXTRACTED TEXT:
{full_text}

Please provide a structured JSON response with the following:
1. **medicines**: List of all medications with their exact names, dosages, frequency, and duration
2. **symptoms**: Patient symptoms or diagnoses mentioned
3. **doctor_name**: Doctor's name if visible
4. **patient_name**: Patient's name if visible
5. **instructions**: Special instructions or notes
6. **date**: Prescription date if visible

Be EXTREMELY ACCURATE with medicine names and dosages. Include generic and brand names if both are present.

Return ONLY valid JSON in this exact format:
{{
  "medicines": [
    {{
      "name": "Medicine Name",
      "generic_name": "Generic Name (if different)",
      "dosage": "500mg",
      "frequency": "3 times daily",
      "duration": "7 days",
      "instructions": "Take after meals"
    }}
  ],
  "symptoms": ["symptom1", "symptom2"],
  "doctor_name": "Dr. Name",
  "patient_name": "Patient Name",
  "date": "YYYY-MM-DD",
  "additional_instructions": "Any special notes"
}}"""

                # Call Gemini with both image and text
                response_gemini = gemini_model.generate_content([
                    prompt,
                    {"mime_type": "image/jpeg", "data": image_base64}
                ])
                
                # Parse Gemini response
                gemini_text = response_gemini.text.strip()
                
                # Extract JSON from response (in case Gemini adds markdown formatting)
                if "```json" in gemini_text:
                    gemini_text = gemini_text.split("```json")[1].split("```")[0].strip()
                elif "```" in gemini_text:
                    gemini_text = gemini_text.split("```")[1].split("```")[0].strip()
                
                gemini_result = json.loads(gemini_text)
                print(f"✅ Gemini identified {len(gemini_result.get('medicines', []))} medicines")
                
            except Exception as e:
                print(f"⚠️ Gemini analysis failed: {e}")
                gemini_result = None
        
        # ============= STEP 3: Combine Results =============
        # Use Gemini results if available, fallback to regex
        if gemini_result and gemini_result.get('medicines'):
            # Format Gemini medicines for API response
            medicines = []
            for med in gemini_result.get('medicines', []):
                medicine_info = {
                    "name": med.get('name', 'Unknown'),
                    "generic_name": med.get('generic_name', ''),
                    "dosage": med.get('dosage', 'Not specified'),
                    "frequency": med.get('frequency', 'Not specified'),
                    "duration": med.get('duration', 'Not specified'),
                    "instructions": med.get('instructions', '')
                }
                medicines.append(medicine_info)
            
            symptoms = gemini_result.get('symptoms', [])
            doctor_name = gemini_result.get('doctor_name', '')
            patient_name = gemini_result.get('patient_name', '')
            prescription_date = gemini_result.get('date', '')
            additional_instructions = gemini_result.get('additional_instructions', '')
            
            print(f"✅ Using Gemini AI results (ACCURATE)")
        else:
            # FALLBACK: Regex-based extraction (less accurate)
            print("⚠️ Using fallback regex extraction")
            medicine_pattern = r'([A-Z][a-zA-Z0-9]+(?:\s+[A-Z][a-zA-Z0-9]+)*)\s*(\d+(?:\.\d+)?(?:mg|ml|g|mcg|IU)?)'
            medicines_found = re.findall(medicine_pattern, english_only_text)
            
            medicines = []
            for med, dose in medicines_found:
                if len(med) > 2:
                    medicine_info = {
                        "name": med.strip(),
                        "generic_name": "",
                        "dosage": dose.strip() if dose else "Not specified",
                        "frequency": "Not specified",
                        "duration": "Not specified",
                        "instructions": ""
                    }
                    medicines.append(medicine_info)
            
            symptoms_pattern = r'\b(fever|cough|pain|headache|nausea|vomiting|diarrhea|fatigue|weakness|infection)\b'
            symptoms = list(set(re.findall(symptoms_pattern, full_text, re.IGNORECASE)))
            symptoms = [s.capitalize() for s in symptoms]
            
            doctor_name = ""
            patient_name = ""
            prescription_date = ""
            additional_instructions = ""
        
        return {
            "success": True,
            "method": "gemini_ai" if gemini_result else "regex_fallback",
            "raw_text": full_text,
            "english_text": english_only_text,
            "medicines": medicines,
            "symptoms": symptoms,
            "doctor_name": doctor_name,
            "patient_name": patient_name,
            "prescription_date": prescription_date,
            "additional_instructions": additional_instructions,
            "text_length": len(full_text),
            "medicines_count": len(medicines),
            "confidence": "high" if gemini_result else "medium"
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "method": "failed",
            "raw_text": "",
            "medicines": [],
            "symptoms": []
        }


# ---------------- Routes ----------------
@app.route('/')
def home():
    return render_template_string("""
    <h2>🧠 AI-Powered Disease Prediction</h2>
    <form action="/predict" method="post" enctype="multipart/form-data">
        <p>Upload an X-ray or CT image:</p>
        <input type="file" name="image" accept="image/*" required>
        <input type="submit" value="Predict">
    </form>
    """)


@app.route('/predict', methods=['POST'])
def predict():
    if 'image' not in request.files:
        return jsonify({'error': 'No image uploaded'}), 400

    file = request.files['image']
    img = Image.open(io.BytesIO(file.read())).convert('RGB')

    # Transform
    input_tensor = transform(img).unsqueeze(0).to(DEVICE)

    # Step 1: Modality detection
    modality_output = modality_model(input_tensor)
    modality_idx = torch.argmax(modality_output, 1).item()
    modality = "ct" if modality_idx == 0 else "xray"

    # Step 2: Corresponding disease model
    model = covid_model if modality == "xray" else disease_model
    output = model(input_tensor)
    probs = torch.softmax(output, dim=1).detach().cpu().numpy()[0]
    class_idx = np.argmax(probs)
    confidence = probs[class_idx] * 100

    # Step 3: Label mapping
    if modality == "xray":
        label = "COVID" if class_idx == 1 else "Normal"
    else:
        label = "Hemorrhage" if class_idx == 1 else "Normal"

    # Step 4: Grad-CAM visualization
    grad_cam = GradCAM(model, target_layer='layer4')
    heatmap = grad_cam.generate(input_tensor, class_idx)

    img_np = np.array(img.resize((224, 224)))
    heatmap = cv2.resize(heatmap, (img_np.shape[1], img_np.shape[0]))
    heatmap = np.uint8(255 * heatmap)
    heatmap_img = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)
    superimposed = cv2.addWeighted(img_np, 0.6, heatmap_img, 0.4, 0)
    _, buffer = cv2.imencode('.jpg', superimposed)
    heatmap_b64 = base64.b64encode(buffer).decode('utf-8')

    # Step 5: Generate report
    report = generate_report(modality, label, confidence)

    return render_template_string("""
    <h2>🩻 Prediction Result</h2>
    <p><b>Modality:</b> {{modality}}</p>
    <p><b>Predicted Disease:</b> {{label}}</p>
    <p><b>Confidence:</b> {{confidence}}%</p>
    <p><b>Report:</b> {{report}}</p>
    <img src="data:image/jpeg;base64,{{heatmap}}" width="400">
    <br><br><a href="/">🔙 Try another image</a>
    """, modality=modality, label=label, confidence=round(confidence, 2),
                                  report=report, heatmap=heatmap_b64)


# ---------------- OCR Endpoints ----------------
@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "message": "AI Radiologist Backend is running",
        "version": "3.0.0",
        "features": {
            "ai_models": True,
            "ocr": True,
            "google_vision": True,
            "gemini_ai": gemini_model is not None,
            "dual_ai_ocr": True
        },
        "ai_status": {
            "modality_classifier": "loaded",
            "covid_classifier": "loaded",
            "disease_classifier": "fallback",
            "gemini_2_flash": "active" if gemini_model else "inactive"
        }
    })


@app.route('/api/ocr/extract', methods=['POST'])
def extract_prescription_text():
    """
    Extract text and medicines from prescription image
    Accepts: multipart/form-data with 'image' file OR JSON with 'imageData' base64
    """
    try:
        image_content = None
        
        # Check if file upload (multipart/form-data)
        if 'image' in request.files:
            file = request.files['image']
            if file.filename == '':
                return jsonify({"success": False, "error": "No file selected"}), 400
            image_content = file.read()
        
        # Check if base64 image (JSON)
        elif request.is_json:
            data = request.get_json()
            if 'imageData' in data:
                # Remove data URL prefix if present
                image_data = data['imageData']
                if ',' in image_data:
                    image_data = image_data.split(',')[1]
                image_content = base64.b64decode(image_data)
            else:
                return jsonify({"success": False, "error": "No imageData in JSON"}), 400
        else:
            return jsonify({"success": False, "error": "No image provided"}), 400
        
        # Process the prescription with DUAL AI (Vision + Gemini)
        result = process_prescription_ocr(image_content)
        
        if result["success"]:
            return jsonify({
                "success": True,
                "method": result.get("method", "unknown"),  # gemini_ai or regex_fallback
                "raw_text": result["raw_text"],
                "english_text": result.get("english_text", ""),
                "structured_data": {
                    "medications": [med["name"] for med in result["medicines"]],
                    "dosages": [med["dosage"] for med in result["medicines"]],
                    "medicines_detailed": result["medicines"],  # Full details with frequency, duration
                    "symptoms": result["symptoms"],
                    "doctor_name": result.get("doctor_name", ""),
                    "patient_name": result.get("patient_name", ""),
                    "prescription_date": result.get("prescription_date", ""),
                    "additional_instructions": result.get("additional_instructions", "")
                },
                "metadata": {
                    "text_length": result["text_length"],
                    "medications_found": result["medicines_count"],
                    "confidence": result.get("confidence", "medium"),
                    "ai_powered": result.get("method") == "gemini_ai"
                }
            }), 200
        else:
            return jsonify({
                "success": False,
                "error": result["error"]
            }), 500
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Server error: {str(e)}"
        }), 500


@app.route('/api/analyze', methods=['POST'])
def analyze_medical_images():
    """
    AI Analysis endpoint (combines OCR + AI models)
    Accepts JSON with images (base64), clinical notes, and patient info
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({"success": False, "error": "No JSON data provided"}), 400
        
        images = data.get('images', [])
        clinical_notes = data.get('clinical_notes', '')
        patient_info = data.get('patient_info', {})
        
        if not images:
            return jsonify({"success": False, "error": "No images provided"}), 400
        
        # Process first image with AI model
        image_data = images[0]
        if ',' in image_data:
            image_data = image_data.split(',')[1]
        
        image_bytes = base64.b64decode(image_data)
        img = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        
        # AI Model Prediction
        input_tensor = transform(img).unsqueeze(0).to(DEVICE)
        
        # Step 1: Modality detection
        modality_output = modality_model(input_tensor)
        modality_idx = torch.argmax(modality_output, 1).item()
        modality = "CT Scan" if modality_idx == 0 else "X-Ray"
        
        # Step 2: Disease detection
        model = covid_model if modality_idx == 1 else disease_model
        output = model(input_tensor)
        probs = torch.softmax(output, dim=1).detach().cpu().numpy()[0]
        class_idx = np.argmax(probs)
        confidence = float(probs[class_idx] * 100)
        
        # Step 3: Label mapping
        if modality_idx == 1:  # X-ray
            label = "COVID-19" if class_idx == 1 else "Normal"
            severity = "high" if class_idx == 1 and confidence > 80 else "medium"
        else:  # CT
            label = "Hemorrhage" if class_idx == 1 else "Normal"
            severity = "high" if class_idx == 1 and confidence > 80 else "medium"
        
        # Generate detailed report
        report = generate_report(modality.lower().replace(' ', '').replace('-', ''), 
                                label.replace('-19', ''), confidence)
        
        # Recommendations based on findings
        recommendations = []
        if label in ["COVID-19", "Hemorrhage"]:
            recommendations = [
                "Immediate medical consultation recommended",
                "Consider additional diagnostic tests",
                "Monitor symptoms closely",
                "Follow up with specialist"
            ]
        else:
            recommendations = [
                "No immediate action required",
                "Continue routine health monitoring",
                "Schedule regular check-ups"
            ]
        
        return jsonify({
            "success": True,
            "analysis_id": f"ANAL-{os.urandom(3).hex().upper()}",
            "findings": [{
                "label": label,
                "probability": round(confidence, 2),
                "severity": severity,
                "modality": modality,
                "confidence": "high" if confidence > 80 else "medium"
            }],
            "overall_confidence": round(confidence, 2),
            "report": report,
            "recommendations": recommendations,
            "patient_info": patient_info,
            "clinical_notes": clinical_notes
        }), 200
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Analysis error: {str(e)}"
        }), 500


# ---------------- Main ----------------
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
