// Mock history data for vishnu@gmail.com
// This provides 5 default analysis records showing various conditions

export const initializeMockHistory = (userEmail: string = 'vishnu@gmail.com', forceReset: boolean = false) => {
  // Only initialize for vishnu@gmail.com
  if (userEmail !== 'vishnu@gmail.com') {
    return;
  }

  // Check if mock data was already initialized
  const mockInitialized = localStorage.getItem('mockHistoryInitialized');
  
  // If already initialized and not forcing reset, skip
  if (mockInitialized === 'true' && !forceReset) {
    console.log('📚 Mock history already initialized. New scans will stack on top.');
    return;
  }

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const mockHistory = [
    // 1. Recent COVID-19 detection (2 days ago)
    {
      id: `MOCK-${now - 2 * dayMs}`,
      userId: 'vishnu@gmail.com',
      patientName: 'Vishnu',
      date: new Date(now - 2 * dayMs).toISOString(),
      findings: [
        {
          label: 'COVID-19 Detection (1/1 images)',
          probability: 87,
          severity: 'high',
          location: '1 of 1 images analyzed',
          confidence: 'high',
          model: 'COVID-19 CNN Classifier (ResNet18)',
          evidence: 'Average confidence: 87% across 1 positive images'
        }
      ],
      confidence: 87,
      status: 'completed',
      imageCount: 1,
      notes: 'Patient reports fever, dry cough, and difficulty breathing for 3 days. Chest X-ray shows bilateral infiltrates consistent with viral pneumonia.'
    },

    // 2. COVID-19 follow-up (5 days ago)
    {
      id: `MOCK-${now - 5 * dayMs}`,
      userId: 'vishnu@gmail.com',
      patientName: 'Vishnu',
      date: new Date(now - 5 * dayMs).toISOString(),
      findings: [
        {
          label: 'COVID-19 Detection (2/2 images)',
          probability: 92,
          severity: 'high',
          location: '2 of 2 images analyzed',
          confidence: 'high',
          model: 'COVID-19 CNN Classifier (ResNet18)',
          evidence: 'Average confidence: 92% across 2 positive images'
        }
      ],
      confidence: 92,
      status: 'completed',
      imageCount: 2,
      notes: 'Follow-up scan. Patient on Remdesivir and Dexamethasone. Symptoms worsening with oxygen saturation at 88%.'
    },

    // 3. Thyroid abnormality (12 days ago)
    {
      id: `MOCK-${now - 12 * dayMs}`,
      userId: 'vishnu@gmail.com',
      patientName: 'Vishnu',
      date: new Date(now - 12 * dayMs).toISOString(),
      findings: [
        {
          label: 'Thyroid Nodule Detected',
          probability: 78,
          severity: 'medium',
          location: 'Right thyroid lobe',
          confidence: 'high',
          model: 'AI Vision Analysis',
          evidence: 'Hypoechoic nodule measuring 1.8cm with irregular margins and microcalcifications'
        },
        {
          label: 'Possible Thyroid Dysfunction',
          probability: 65,
          severity: 'medium',
          location: 'Thyroid gland',
          confidence: 'medium',
          model: 'AI Vision Analysis',
          evidence: 'Heterogeneous echo pattern suggesting thyroiditis or goiter'
        }
      ],
      confidence: 72,
      status: 'completed',
      imageCount: 1,
      notes: 'Thyroid ultrasound. Patient reports fatigue, weight changes, and palpitations. TSH levels elevated at 6.2 mIU/L. Levothyroxine 50mcg prescribed.'
    },

    // 4. Thyroid follow-up (18 days ago)
    {
      id: `MOCK-${now - 18 * dayMs}`,
      userId: 'vishnu@gmail.com',
      patientName: 'Vishnu',
      date: new Date(now - 18 * dayMs).toISOString(),
      findings: [
        {
          label: 'Enlarged Thyroid Gland',
          probability: 82,
          severity: 'medium',
          location: 'Both thyroid lobes',
          confidence: 'high',
          model: 'AI Vision Analysis',
          evidence: 'Diffuse thyroid enlargement with increased vascularity on Doppler'
        }
      ],
      confidence: 82,
      status: 'completed',
      imageCount: 2,
      notes: 'Initial thyroid assessment. Goiter suspected. Patient on Methimazole 10mg twice daily for hyperthyroidism.'
    },

    // 5. Normal chest X-ray (25 days ago)
    {
      id: `MOCK-${now - 25 * dayMs}`,
      userId: 'vishnu@gmail.com',
      patientName: 'Vishnu',
      date: new Date(now - 25 * dayMs).toISOString(),
      findings: [
        {
          label: 'No Significant Pathology Detected',
          probability: 95,
          severity: 'low',
          location: 'All analyzed regions',
          confidence: 'high',
          model: 'AI Deep Learning Analysis',
          evidence: 'No abnormal patterns detected in radiographic imaging. All analyzed regions appear within normal limits.'
        }
      ],
      confidence: 95,
      status: 'completed',
      imageCount: 1,
      notes: 'Routine annual chest X-ray. No acute findings. Heart size normal. Lung fields clear bilaterally. No pleural effusion or pneumothorax.'
    }
  ];

  // Save mock history
  localStorage.setItem('analysisHistory', JSON.stringify(mockHistory));
  localStorage.setItem('mockHistoryInitialized', 'true');
  console.log('✅ Mock history initialized for vishnu@gmail.com with 5 records:');
  console.log('   📌 2 COVID-19 detections');
  console.log('   📌 2 Thyroid cases');
  console.log('   📌 1 Normal scan');
  console.log('   ℹ️  New scans will be added on top of these records');
};

// Function to clear history for vishnu@gmail.com only
export const clearMockHistory = (userEmail: string = 'vishnu@gmail.com') => {
  if (userEmail !== 'vishnu@gmail.com') {
    console.warn('Can only clear history for vishnu@gmail.com');
    return;
  }
  
  localStorage.removeItem('analysisHistory');
  localStorage.removeItem('mockHistoryInitialized');
  console.log('🗑️  History cleared for vishnu@gmail.com');
};

// Function to force reset mock data (clears and reinitializes)
export const resetMockHistory = (userEmail: string = 'vishnu@gmail.com') => {
  clearMockHistory(userEmail);
  initializeMockHistory(userEmail, true);
  console.log('🔄 Mock history reset complete!');
};
