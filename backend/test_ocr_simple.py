"""
Simple test for OCR endpoint - Tests Google Cloud Vision API
"""
import requests
import os

# Test the health endpoint first
print("="*60)
print("Testing Health Check...")
print("="*60)
try:
    response = requests.get("http://localhost:5000/api/health", timeout=5)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
    print("✅ Health check passed!\n")
except Exception as e:
    print(f"❌ Health check failed: {e}\n")

# Test OCR with file upload
print("="*60)
print("Testing OCR with File Upload...")
print("="*60)

image_path = "test_prescription.jpg"
if os.path.exists(image_path):
    try:
        with open(image_path, 'rb') as f:
            files = {'image': f}
            response = requests.post("http://localhost:5000/api/ocr/extract", files=files, timeout=30)
        
        print(f"Status: {response.status_code}")
        data = response.json()
        
        if data.get('success'):
            print("✅ OCR extraction successful!")
            print(f"\nExtracted Text (first 200 chars):")
            print(data['raw_text'][:200])
            print(f"\n💊 Medications found: {len(data['structured_data']['medications'])}")
            for med, dose in zip(data['structured_data']['medications'], data['structured_data']['dosages']):
                print(f"   - {med}: {dose}")
        else:
            print(f"❌ OCR failed: {data.get('error')}")
    except Exception as e:
        print(f"❌ Error: {e}")
else:
    print(f"⚠️ Test image not found: {image_path}")
    print("Please add a prescription image to test OCR functionality")
