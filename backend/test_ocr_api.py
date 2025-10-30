"""
Test script for OCR API endpoints
"""
import requests
import base64
import json

BASE_URL = "http://localhost:5000"

def test_health_check():
    """Test the health check endpoint"""
    print("\n" + "="*60)
    print("🏥 Testing Health Check Endpoint")
    print("="*60)
    
    response = requests.get(f"{BASE_URL}/api/health")
    data = response.json()
    
    print(f"Status Code: {response.status_code}")
    print(f"Response: {json.dumps(data, indent=2)}")
    return response.status_code == 200


def test_ocr_with_file():
    """Test OCR with file upload (multipart/form-data)"""
    print("\n" + "="*60)
    print("📄 Testing OCR with File Upload")
    print("="*60)
    
    try:
        # Check if test image exists
        image_path = "test_prescription.jpg"
        with open(image_path, 'rb') as f:
            files = {'image': f}
            response = requests.post(f"{BASE_URL}/api/ocr/extract", files=files)
        
        data = response.json()
        print(f"Status Code: {response.status_code}")
        
        if data.get('success'):
            print(f"\n✅ OCR Successful!")
            print(f"\nRaw Text (first 200 chars):\n{data['raw_text'][:200]}...")
            print(f"\n💊 Medications Found: {len(data['structured_data']['medications'])}")
            for i, (med, dose) in enumerate(zip(
                data['structured_data']['medications'],
                data['structured_data']['dosages']
            ), 1):
                print(f"   {i}. {med} - {dose}")
            
            print(f"\n🩺 Symptoms Found: {', '.join(data['structured_data']['symptoms']) or 'None'}")
            print(f"\nMetadata:")
            print(f"   - Text Length: {data['metadata']['text_length']}")
            print(f"   - Medications Found: {data['metadata']['medications_found']}")
            print(f"   - Confidence: {data['metadata']['confidence']}")
        else:
            print(f"❌ OCR Failed: {data.get('error')}")
        
        return response.status_code == 200
    
    except FileNotFoundError:
        print(f"⚠️ Test image not found: {image_path}")
        print("Please add a prescription image named 'test_prescription.jpg' to the backend folder")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


def test_ocr_with_base64():
    """Test OCR with base64 image data"""
    print("\n" + "="*60)
    print("🔐 Testing OCR with Base64 Image")
    print("="*60)
    
    try:
        # Read image and convert to base64
        image_path = "test_prescription.jpg"
        with open(image_path, 'rb') as f:
            image_data = base64.b64encode(f.read()).decode('utf-8')
        
        # Send as JSON
        payload = {
            "imageData": f"data:image/jpeg;base64,{image_data}"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/ocr/extract",
            headers={'Content-Type': 'application/json'},
            json=payload
        )
        
        data = response.json()
        print(f"Status Code: {response.status_code}")
        
        if data.get('success'):
            print(f"✅ Base64 OCR Successful!")
            print(f"   - Medications: {len(data['structured_data']['medications'])}")
            print(f"   - Text Length: {data['metadata']['text_length']}")
        else:
            print(f"❌ OCR Failed: {data.get('error')}")
        
        return response.status_code == 200
    
    except FileNotFoundError:
        print(f"⚠️ Test image not found: {image_path}")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


def test_ai_analysis():
    """Test the AI analysis endpoint"""
    print("\n" + "="*60)
    print("🤖 Testing AI Analysis Endpoint")
    print("="*60)
    
    try:
        # Read a medical image
        image_path = "test_prescription.jpg"
        with open(image_path, 'rb') as f:
            image_data = base64.b64encode(f.read()).decode('utf-8')
        
        payload = {
            "images": [f"data:image/jpeg;base64,{image_data}"],
            "clinical_notes": "Patient presents with chest pain and shortness of breath",
            "patient_info": {
                "name": "Test Patient",
                "age": 45,
                "gender": "Male"
            }
        }
        
        response = requests.post(
            f"{BASE_URL}/api/analyze",
            headers={'Content-Type': 'application/json'},
            json=payload
        )
        
        data = response.json()
        print(f"Status Code: {response.status_code}")
        
        if data.get('success'):
            print(f"✅ Analysis Successful!")
            print(f"\nAnalysis ID: {data['analysis_id']}")
            print(f"\nFindings:")
            for finding in data['findings']:
                print(f"   - {finding['label']}: {finding['probability']}%")
                print(f"     Modality: {finding['modality']}")
                print(f"     Severity: {finding['severity']}")
                print(f"     Confidence: {finding['confidence']}")
            
            print(f"\nOverall Confidence: {data['overall_confidence']}%")
            print(f"\nReport:\n{data['report'][:200]}...")
            print(f"\nRecommendations:")
            for rec in data['recommendations'][:3]:
                print(f"   • {rec}")
        else:
            print(f"❌ Analysis Failed: {data.get('error')}")
        
        return response.status_code == 200
    
    except FileNotFoundError:
        print(f"⚠️ Test image not found: {image_path}")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


if __name__ == "__main__":
    print("\n" + "="*60)
    print("🧪 AI RADIOLOGIST BACKEND API TEST SUITE")
    print("="*60)
    print(f"Backend URL: {BASE_URL}")
    
    # Run all tests
    results = []
    
    results.append(("Health Check", test_health_check()))
    results.append(("OCR with File Upload", test_ocr_with_file()))
    results.append(("OCR with Base64", test_ocr_with_base64()))
    results.append(("AI Analysis", test_ai_analysis()))
    
    # Print summary
    print("\n" + "="*60)
    print("📊 TEST SUMMARY")
    print("="*60)
    
    for test_name, passed in results:
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status} - {test_name}")
    
    total_passed = sum(1 for _, passed in results if passed)
    total_tests = len(results)
    
    print(f"\nTotal: {total_passed}/{total_tests} tests passed")
    
    if total_passed == total_tests:
        print("\n🎉 All tests passed!")
    else:
        print(f"\n⚠️ {total_tests - total_passed} test(s) failed")
