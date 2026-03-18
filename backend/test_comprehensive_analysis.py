"""
Test script for comprehensive analysis endpoint
Tests the complete workflow: Scan Analysis + Prescription Extraction
"""
import requests
import json
import os

BASE_URL = "http://localhost:5000"

def test_comprehensive_analysis():
    """
    Test the complete workflow with scan image and prescription
    """
    print("="*80)
    print("🧪 TESTING COMPREHENSIVE ANALYSIS ENDPOINT")
    print("="*80)
    
    # Check if test images exist
    scan_image_path = "test_prescription.jpg"  # You can use any medical image
    prescription_image_path = "test_prescription.jpg"
    
    if not os.path.exists(scan_image_path):
        print(f"⚠️ Test scan image not found: {scan_image_path}")
        print("Please add a chest X-ray or CT scan image to test with")
        return
    
    try:
        # Prepare form data
        files = {
            'scan_image': open(scan_image_path, 'rb')
        }
        
        # Add prescription if available
        if os.path.exists(prescription_image_path):
            files['prescription_image'] = open(prescription_image_path, 'rb')
            print("✅ Both scan and prescription images will be analyzed")
        else:
            print("⚠️ Only scan image will be analyzed (no prescription)")
        
        # Patient info
        patient_info = {
            "name": "John Doe",
            "age": 45,
            "gender": "Male",
            "patient_id": "P12345"
        }
        
        data = {
            'patient_info': json.dumps(patient_info),
            'clinical_notes': 'Patient complains of chest pain and difficulty breathing'
        }
        
        print("\n🔄 Sending request to backend...")
        print(f"📡 Endpoint: {BASE_URL}/api/comprehensive-analysis")
        
        response = requests.post(
            f"{BASE_URL}/api/comprehensive-analysis",
            files=files,
            data=data,
            timeout=30
        )
        
        print(f"\n📊 Response Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            
            print("\n" + "="*80)
            print("✅ ANALYSIS SUCCESSFUL!")
            print("="*80)
            
            # Display results
            print(f"\n🆔 Analysis ID: {result['analysis_id']}")
            print(f"⏰ Timestamp: {result['timestamp']}")
            
            # Scan Analysis
            print("\n" + "-"*80)
            print("🔬 SCAN ANALYSIS RESULTS:")
            print("-"*80)
            scan = result['scan_analysis']
            print(f"📋 Modality: {scan['modality']['type']} ({scan['modality']['confidence']}% confidence)")
            print(f"🎯 Prediction: {scan['prediction']['label']}")
            print(f"📊 Confidence: {scan['prediction']['confidence']}%")
            print(f"⚠️ Severity: {scan['prediction']['severity']}")
            print(f"\n📝 Report:\n{scan['report']}")
            print(f"\n🎨 Heatmap: Generated (base64 encoded)")
            
            # Prescription Analysis
            if result.get('prescription_analysis'):
                print("\n" + "-"*80)
                print("💊 PRESCRIPTION ANALYSIS:")
                print("-"*80)
                presc = result['prescription_analysis']
                print(f"🤖 Method: {presc['method']}")
                print(f"📊 Confidence: {presc['confidence']}")
                print(f"\n💊 Medicines Found: {len(presc['medicines'])}")
                for i, med in enumerate(presc['medicines'], 1):
                    print(f"   {i}. {med['name']}")
                    print(f"      Dosage: {med.get('dosage', 'N/A')}")
                    print(f"      Frequency: {med.get('frequency', 'N/A')}")
                    print(f"      Duration: {med.get('duration', 'N/A')}")
                
                if presc.get('symptoms'):
                    print(f"\n🩺 Symptoms: {', '.join(presc['symptoms'])}")
                
                if presc.get('doctor_name'):
                    print(f"👨‍⚕️ Doctor: {presc['doctor_name']}")
            
            # Summary
            print("\n" + "-"*80)
            print("📊 SUMMARY:")
            print("-"*80)
            summary = result['summary']
            print(f"🎯 Scan Result: {summary['scan_result']}")
            print(f"📊 Confidence Level: {summary['confidence_level']}")
            print(f"⚠️ Requires Attention: {summary['requires_attention']}")
            print(f"💊 Medications Found: {summary['medications_found']}")
            print(f"🤖 AI Method: {summary['ai_method']}")
            
            # Recommendations
            print("\n" + "-"*80)
            print("💡 RECOMMENDATIONS:")
            print("-"*80)
            for rec in result['recommendations']:
                print(f"   {rec}")
            
            # Metadata
            print("\n" + "-"*80)
            print("🔧 METADATA:")
            print("-"*80)
            meta = result['metadata']
            print(f"Models Used:")
            for model_name, model_type in meta['models_used'].items():
                print(f"   • {model_name}: {model_type}")
            print(f"Processing Time: {meta['processing_time']}")
            print(f"Version: {meta['version']}")
            
            print("\n" + "="*80)
            print("✅ TEST PASSED - All components working!")
            print("="*80)
            
        else:
            print(f"\n❌ TEST FAILED")
            print(f"Error: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("\n❌ CONNECTION ERROR")
        print("Backend server is not running!")
        print("Please start the backend: python app.py")
        
    except Exception as e:
        print(f"\n❌ TEST ERROR: {e}")
        import traceback
        traceback.print_exc()


def test_health_check():
    """Test if backend is running"""
    print("\n🏥 Testing backend health...")
    try:
        response = requests.get(f"{BASE_URL}/api/health", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Backend is running (v{data['version']})")
            print(f"Features: {data['features']}")
            print(f"AI Status: {data['ai_status']}")
            return True
        else:
            print(f"⚠️ Backend responded with status {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Backend is not running!")
        return False


if __name__ == "__main__":
    print("\n" + "="*80)
    print("🚀 AI RADIOLOGIST - COMPREHENSIVE ANALYSIS TEST")
    print("="*80)
    
    # Check backend health first
    if test_health_check():
        # Run comprehensive test
        test_comprehensive_analysis()
    else:
        print("\n⚠️ Please start the backend server first:")
        print("   cd backend")
        print("   python app.py")
