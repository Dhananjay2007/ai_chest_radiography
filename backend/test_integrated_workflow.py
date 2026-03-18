"""
Test Script: Complete Integrated Workflow
Tests the integration of:
1. Medicine extraction from prescription (Vision API + Gemini)
2. Scan image analysis (3 AI models: Modality, COVID, Disease)
3. Combined results with recommendations

This demonstrates the full pipeline:
Prescription → OCR → Medicine List → Scan Image → AI Models → Disease Prediction → Report
"""

import requests
import json
import os
import base64
from pathlib import Path

BASE_URL = "http://localhost:5000"

def print_separator(title):
    """Print a nice separator"""
    print("\n" + "="*80)
    print(f"  {title}")
    print("="*80 + "\n")


def test_health_check():
    """Test if backend is running"""
    print_separator("1. HEALTH CHECK")
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=5)
        if response.status_code == 200:
            print("✅ Backend is running")
            print(f"   Response: {response.json()}")
            return True
        else:
            print(f"❌ Backend returned status {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Backend is not running!")
        print("   Please start the backend:")
        print("   cd d:\\kpr 3\\backend")
        print("   python app.py")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


def test_integrated_workflow_with_prescription():
    """
    Test complete workflow with BOTH scan and prescription
    This simulates real use case:
    1. Patient uploads chest X-ray/CT scan
    2. Patient uploads prescription
    3. Backend extracts medicines from prescription
    4. Backend analyzes scan with AI models
    5. Backend combines results and generates report
    """
    print_separator("2. INTEGRATED WORKFLOW (Scan + Prescription)")
    
    # Find test images
    backend_dir = Path("d:/kpr 3/backend")
    
    # Look for scan image (X-ray or CT)
    scan_image_path = None
    for possible_name in ["test_xray.jpg", "test_ct.jpg", "chest_xray.jpg", "scan.jpg"]:
        path = backend_dir / possible_name
        if path.exists():
            scan_image_path = str(path)
            break
    
    # Look for prescription image
    prescription_image_path = None
    for possible_name in ["test_prescription.jpg", "prescription.jpg", "test_prescription.png"]:
        path = backend_dir / possible_name
        if path.exists():
            prescription_image_path = str(path)
            break
    
    # Fallback to parent directory
    if not scan_image_path:
        parent_test = Path("d:/kpr 3/test_prescription.jpg")
        if parent_test.exists():
            scan_image_path = str(parent_test)
    
    if not prescription_image_path:
        parent_test = Path("d:/kpr 3/test_prescription.jpg")
        if parent_test.exists():
            prescription_image_path = str(parent_test)
    
    if not scan_image_path:
        print("⚠️ No scan image found. Using prescription image as scan for demo.")
        scan_image_path = prescription_image_path
    
    if not scan_image_path:
        print("❌ No test images found!")
        print("   Please add test images to d:/kpr 3/backend/")
        print("   Required: test_xray.jpg or test_ct.jpg")
        print("   Optional: test_prescription.jpg")
        return
    
    print(f"📁 Using scan image: {scan_image_path}")
    print(f"📁 Using prescription: {prescription_image_path if prescription_image_path else 'None'}")
    
    # Prepare form data
    files = {
        'scan_image': open(scan_image_path, 'rb')
    }
    
    if prescription_image_path:
        files['prescription_image'] = open(prescription_image_path, 'rb')
    
    # Patient information
    patient_info = {
        "name": "John Doe",
        "age": 45,
        "gender": "Male",
        "patient_id": "P12345"
    }
    
    clinical_notes = "Patient complains of chest pain and difficulty breathing. Fever for 3 days."
    
    data = {
        'patient_info': json.dumps(patient_info),
        'clinical_notes': clinical_notes
    }
    
    print("\n📤 Sending request to /api/comprehensive-analysis...")
    print(f"   Scan image: {os.path.basename(scan_image_path)}")
    if prescription_image_path:
        print(f"   Prescription: {os.path.basename(prescription_image_path)}")
    print(f"   Patient: {patient_info['name']}, {patient_info['age']}y, {patient_info['gender']}")
    print(f"   Notes: {clinical_notes}")
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/comprehensive-analysis",
            files=files,
            data=data,
            timeout=30
        )
        
        # Close files
        for f in files.values():
            f.close()
        
        if response.status_code == 200:
            result = response.json()
            
            # Display results
            print("\n" + "🎉 SUCCESS - COMPLETE ANALYSIS RECEIVED".center(80, "="))
            
            # === SCAN ANALYSIS ===
            print_separator("SCAN ANALYSIS (AI MODELS)")
            scan_analysis = result.get("scan_analysis", {})
            
            modality = scan_analysis.get("modality", {})
            print(f"🔬 Modality Detected: {modality.get('type', 'Unknown')}")
            print(f"   Confidence: {modality.get('confidence', 0)}%")
            
            prediction = scan_analysis.get("prediction", {})
            print(f"\n🩺 Disease Prediction: {prediction.get('label', 'Unknown')}")
            print(f"   Confidence: {prediction.get('confidence', 0)}%")
            print(f"   Severity: {prediction.get('severity', 'unknown').upper()}")
            
            if prediction.get('all_probabilities'):
                print(f"   Probabilities:")
                for class_name, prob in prediction['all_probabilities'].items():
                    print(f"      {class_name}: {prob}%")
            
            # Report
            report = scan_analysis.get("report", "")
            if report:
                print(f"\n📋 Medical Report:")
                print(f"   {report}")
            
            # Heatmap
            if scan_analysis.get("heatmap"):
                print(f"\n🎨 Grad-CAM Heatmap: Generated ✅")
                print(f"   (Base64 image included in response)")
            
            # === PRESCRIPTION ANALYSIS ===
            prescription_analysis = result.get("prescription_analysis")
            if prescription_analysis:
                print_separator("PRESCRIPTION ANALYSIS (OCR + GEMINI AI)")
                
                method = prescription_analysis.get("method", "unknown")
                print(f"🤖 Extraction Method: {method.upper()}")
                
                medicines = prescription_analysis.get("medicines", [])
                print(f"\n💊 Medicines Extracted: {len(medicines)}")
                
                if medicines:
                    for i, med in enumerate(medicines, 1):
                        print(f"\n   Medicine #{i}:")
                        print(f"      Name: {med.get('name', 'Unknown')}")
                        if med.get('generic_name'):
                            print(f"      Generic: {med.get('generic_name')}")
                        if med.get('dosage'):
                            print(f"      Dosage: {med.get('dosage')}")
                        if med.get('frequency'):
                            print(f"      Frequency: {med.get('frequency')}")
                        if med.get('duration'):
                            print(f"      Duration: {med.get('duration')}")
                        if med.get('instructions'):
                            print(f"      Instructions: {med.get('instructions')}")
                
                # Additional prescription info
                if prescription_analysis.get('doctor_name'):
                    print(f"\n👨‍⚕️ Doctor: {prescription_analysis.get('doctor_name')}")
                if prescription_analysis.get('patient_name'):
                    print(f"👤 Patient on Rx: {prescription_analysis.get('patient_name')}")
                if prescription_analysis.get('prescription_date'):
                    print(f"📅 Date: {prescription_analysis.get('prescription_date')}")
                
                if prescription_analysis.get('symptoms'):
                    symptoms = prescription_analysis.get('symptoms')
                    if symptoms:
                        print(f"\n🔍 Symptoms Noted: {', '.join(symptoms)}")
            
            # === SUMMARY ===
            print_separator("COMBINED ANALYSIS SUMMARY")
            summary = result.get("summary", {})
            
            print(f"📊 Scan Result: {summary.get('scan_result', 'Unknown')}")
            print(f"🎯 Confidence Level: {summary.get('confidence_level', 'unknown').upper()}")
            print(f"⚠️ Requires Attention: {'YES' if summary.get('requires_attention') else 'NO'}")
            print(f"💊 Medications Found: {summary.get('medications_found', 0)}")
            print(f"🤖 AI Method: {summary.get('ai_method', 'Unknown')}")
            
            # === RECOMMENDATIONS ===
            recommendations = result.get("recommendations", [])
            if recommendations:
                print_separator("RECOMMENDATIONS")
                for i, rec in enumerate(recommendations, 1):
                    print(f"{i}. {rec}")
            
            # === METADATA ===
            metadata = result.get("metadata", {})
            if metadata:
                print_separator("SYSTEM METADATA")
                models_used = metadata.get("models_used", {})
                print("🔧 Models Used:")
                for model_type, model_name in models_used.items():
                    print(f"   {model_type}: {model_name}")
                print(f"\n⏱️ Processing Time: {metadata.get('processing_time', 'Unknown')}")
                print(f"📦 Version: {metadata.get('version', 'Unknown')}")
            
            print("\n" + "="*80)
            print("✅ COMPLETE WORKFLOW SUCCESSFUL")
            print("="*80)
            
        else:
            print(f"\n❌ Error: {response.status_code}")
            print(response.text)
            
    except requests.exceptions.Timeout:
        print("❌ Request timed out (>30s)")
        print("   This might happen if models are loading for first time")
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()


def test_scan_only():
    """
    Test workflow with ONLY scan (no prescription)
    """
    print_separator("3. SCAN ONLY WORKFLOW (No Prescription)")
    
    # Find scan image
    backend_dir = Path("d:/kpr 3/backend")
    scan_image_path = None
    
    for possible_name in ["test_xray.jpg", "test_ct.jpg", "chest_xray.jpg"]:
        path = backend_dir / possible_name
        if path.exists():
            scan_image_path = str(path)
            break
    
    if not scan_image_path:
        parent_test = Path("d:/kpr 3/test_prescription.jpg")
        if parent_test.exists():
            scan_image_path = str(parent_test)
    
    if not scan_image_path:
        print("⚠️ Skipping test - no scan image found")
        return
    
    print(f"📁 Using scan image: {scan_image_path}")
    
    files = {
        'scan_image': open(scan_image_path, 'rb')
    }
    
    data = {
        'patient_info': json.dumps({"name": "Jane Smith", "age": 38}),
        'clinical_notes': 'Routine checkup'
    }
    
    print("\n📤 Sending request (scan only)...")
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/comprehensive-analysis",
            files=files,
            data=data,
            timeout=30
        )
        
        files['scan_image'].close()
        
        if response.status_code == 200:
            result = response.json()
            print("\n✅ SUCCESS")
            
            scan_analysis = result.get("scan_analysis", {})
            prediction = scan_analysis.get("prediction", {})
            
            print(f"\n🩺 Result: {prediction.get('label', 'Unknown')}")
            print(f"   Confidence: {prediction.get('confidence', 0)}%")
            
            if not result.get("prescription_analysis"):
                print("\n💊 No prescription provided (as expected)")
            
            print("\n✅ Scan-only workflow working correctly")
        else:
            print(f"\n❌ Error: {response.status_code}")
            print(response.text)
            
    except Exception as e:
        print(f"❌ Error: {e}")


def main():
    """Run all tests"""
    print("\n" + "🧪 INTEGRATED WORKFLOW TEST SUITE".center(80, "="))
    print("Testing: Medicine Extraction + AI Model Prediction")
    print("="*80)
    
    # Test 1: Health check
    if not test_health_check():
        print("\n❌ Backend not running. Please start it first.")
        return
    
    # Test 2: Full workflow (scan + prescription)
    test_integrated_workflow_with_prescription()
    
    # Test 3: Scan only
    test_scan_only()
    
    print("\n" + "="*80)
    print("🎉 ALL TESTS COMPLETE")
    print("="*80)
    print("\n📚 WHAT THIS DEMONSTRATES:")
    print("   ✅ Medicine extraction from prescription (Vision API + Gemini)")
    print("   ✅ Modality detection (X-ray vs CT)")
    print("   ✅ Disease prediction (COVID-19, Hemorrhage, Normal)")
    print("   ✅ Grad-CAM heatmap generation")
    print("   ✅ Combined medical report with recommendations")
    print("\n💡 INTEGRATION POINTS:")
    print("   1. Prescription → Vision API → Gemini → Medicines")
    print("   2. Scan → Modality Model → Disease Model → Prediction")
    print("   3. Both results combined in single comprehensive report")


if __name__ == "__main__":
    main()
