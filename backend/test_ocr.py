"""
Quick test script to debug OCR functionality
"""
import pytesseract
from PIL import Image, ImageDraw
import cv2
import numpy as np

print("Testing Tesseract OCR...")
print(f"Tesseract path: {pytesseract.pytesseract.tesseract_cmd}")

# Create a simple test image
print("\n1. Creating test image...")
img = Image.new('RGB', (400, 200), color='white')
d = ImageDraw.Draw(img)
d.text((10, 10), "Amoxicillin 500mg\nTake twice daily\nFor 7 days", fill='black')
img.save('test_prescription.jpg')
print("✅ Test image created: test_prescription.jpg")

# Test direct OCR
print("\n2. Testing direct OCR (no preprocessing)...")
try:
    text = pytesseract.image_to_string(img)
    print(f"✅ OCR Result:\n{text}")
except Exception as e:
    print(f"❌ Direct OCR failed: {e}")

# Test with preprocessing
print("\n3. Testing OCR with preprocessing...")
try:
    # Convert to grayscale
    gray = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2GRAY)
    print("   ✅ Grayscale conversion")
    
    # Apply thresholding
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    print("   ✅ Thresholding")
    
    # Perform OCR
    text = pytesseract.image_to_string(thresh)
    print(f"   ✅ OCR Result:\n{text}")
except Exception as e:
    print(f"   ❌ Preprocessing failed: {e}")
    import traceback
    traceback.print_exc()

print("\n4. Testing with uploaded file simulation...")
try:
    # Simulate file upload
    with open('test_prescription.jpg', 'rb') as f:
        img = Image.open(f)
        gray = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2GRAY)
        _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        text = pytesseract.image_to_string(thresh)
        print(f"✅ File upload OCR Result:\n{text}")
except Exception as e:
    print(f"❌ File upload test failed: {e}")
    import traceback
    traceback.print_exc()

print("\n✅ All tests complete!")
