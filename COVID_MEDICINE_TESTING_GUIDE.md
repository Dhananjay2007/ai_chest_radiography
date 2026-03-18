# 🧪 COVID-19 MEDICINE NAMES FOR TESTING
# =======================================

## ✅ Use these medicine names in "Doctor Notes" to test COVID-19 detection:

### **TEST PRESCRIPTION #1: COVID-19 Treatment**
```
Patient: Test Patient
Date: 2025-10-31

Rx:
1. Tab. Paxlovid 300mg (Nirmatrelvir + Ritonavir)
   - 2 tablets twice daily for 5 days
   
2. Tab. Remdesivir 100mg IV
   - Loading dose 200mg Day 1
   - Then 100mg daily for 4 days
   
3. Tab. Dexamethasone 6mg
   - Once daily for 10 days
   
4. Tab. Azithromycin 500mg
   - Once daily for 5 days
   
5. Tab. Vitamin D3 60,000 IU
   - Once weekly
   
6. Tab. Zinc 50mg
   - Once daily
   
7. Cap. Tocilizumab 400mg IV
   - Single dose (severe cases)
   
Instructions:
- Monitor oxygen saturation
- Isolate for 14 days
- Plenty of fluids
- Rest
```

---

### **TEST PRESCRIPTION #2: Simple COVID-19 Protocol**
```
Rx:
- Paxlovid 300mg BD x 5 days
- Dexamethasone 6mg OD x 7 days
- Azithromycin 500mg OD x 3 days
- Vitamin C 1000mg OD
- Zinc 50mg OD
```

---

### **TEST PRESCRIPTION #3: Mild COVID-19 Treatment**
```
Medications:
1. Molnupiravir 800mg
   - Twice daily for 5 days
   
2. Paracetamol 650mg
   - Every 6 hours if fever
   
3. Vitamin C 500mg + Zinc 25mg
   - Once daily
   
4. Steam inhalation 3 times daily
5. Monitor SpO2 levels
```

---

## 📋 COVID-19 SPECIFIC MEDICINES (Copy-Paste Ready):

### **Antiviral Drugs:**
- Paxlovid (Nirmatrelvir + Ritonavir)
- Remdesivir
- Molnupiravir
- Favipiravir
- Sotrovimab

### **Steroids:**
- Dexamethasone
- Methylprednisolone
- Hydrocortisone

### **Antibiotics (for secondary infections):**
- Azithromycin
- Doxycycline
- Amoxicillin-Clavulanate

### **Immunomodulators:**
- Tocilizumab (IL-6 inhibitor)
- Baricitinib
- Ivermectin (controversial)

### **Supportive Care:**
- Vitamin D3 (high dose)
- Vitamin C (1000mg)
- Zinc (50mg)
- N-Acetylcysteine (NAC)

---

## 🎯 HOW TO TEST:

1. **Upload X-ray images** (chest/lung scans)
2. **In "Doctor Notes" or "Clinical Notes", paste:**
   ```
   Patient prescribed: Paxlovid, Dexamethasone, Azithromycin
   Diagnosis: COVID-19 pneumonia
   Treatment protocol initiated
   ```

3. **Click "Start Analysis"**
4. **Backend will:**
   - Run COVID-19 CNN model on images
   - Extract medicines from notes
   - **Match medicines with COVID-19 treatment protocols**
   - Show disease detection with confidence

---

## 💡 EXPECTED RESULTS:

### **If COVID-19 detected in X-ray + COVID medicines found:**
```
✅ COVID-19 Detection
   Confidence: 87%
   Severity: High
   Evidence: X-ray analysis + COVID-specific medications (Paxlovid, Dexamethasone)
   
✅ Treatment Correlation
   Prescribed medicines match COVID-19 protocol
   Medications: Paxlovid, Dexamethasone, Azithromycin
```

### **If Normal X-ray + COVID medicines found:**
```
⚠️  Preventive/Post-COVID Treatment
   X-ray: Normal (95% confidence)
   Medications: COVID-19 treatment drugs detected
   Note: Possible prophylactic treatment or recovery phase
```

### **If COVID-19 detected + No COVID medicines:**
```
🔴 COVID-19 Detection
   Confidence: 82%
   Severity: High
   ⚠️  No COVID-specific treatment detected in prescription
   Recommendation: Consult physician for appropriate antiviral therapy
```

---

## 📝 QUICK COPY-PASTE FOR TESTING:

**Simple Test (paste in Doctor Notes):**
```
COVID-19 Treatment Plan
Rx: Paxlovid 300mg BD, Dexamethasone 6mg OD, Azithromycin 500mg OD
Duration: 5-7 days
Monitor oxygen saturation
```

**Detailed Test (paste in Doctor Notes):**
```
Patient Name: Test Patient
Date: 2025-10-31
Diagnosis: COVID-19 Pneumonia

Treatment:
1. Tab. Paxlovid (Nirmatrelvir 150mg + Ritonavir 100mg) - 2 tablets BD x 5 days
2. Tab. Dexamethasone 6mg - OD x 10 days  
3. Tab. Azithromycin 500mg - OD x 5 days
4. Tab. Paracetamol 650mg - SOS for fever
5. Syp. Vitamin C 500mg + Zinc 25mg - OD
6. Monitor SpO2, isolate for 14 days

Follow-up: After 7 days or if symptoms worsen
```

---

## 🧪 TESTING WORKFLOW:

```
1. Open App → Sign In
   ↓
2. Go to "Upload Images"
   ↓
3. Upload chest X-ray images
   ↓
4. Click "Add Clinical Notes"
   ↓
5. Paste: "Rx: Paxlovid 300mg, Dexamethasone 6mg, Azithromycin 500mg"
   ↓
6. Click "Start Analysis"
   ↓
7. Wait for processing
   ↓
8. Check Results:
   - COVID-19 detection card
   - Confidence score
   - Matched medications
   - Treatment recommendations
```

---

## ✅ MEDICINE MATCHING LOGIC:

Backend will detect these COVID-related keywords:
- ✅ Paxlovid / Nirmatrelvir / Ritonavir
- ✅ Remdesivir / Veklury
- ✅ Molnupiravir / Lagevrio
- ✅ Dexamethasone / Decadron
- ✅ Tocilizumab / Actemra
- ✅ Favipiravir / Avigan
- ✅ Baricitinib / Olumiant
- ✅ Sotrovimab
- ✅ COVID / Coronavirus / SARS-CoV-2 (in diagnosis)

If ANY of these medicines are found → Backend correlates with X-ray findings!

---

**💡 TIP:** Mix normal dental/general medicines with COVID medicines to test the detection accuracy!
