import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface Prediction {
  label: string;
  probability: number;
  severity: 'high' | 'medium' | 'low';
  location?: string;
  confidence?: string;
  model?: string;
  evidence?: string;
}

interface ChatMessage {
  id: string;
  type: 'user' | 'bot';
  message: string;
  timestamp: Date;
}

const Results = () => {
  const navigate = useNavigate();
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'bot',
      message: "Hello! I'm here to help. How can I assist you with these results?",
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');

  // Get user data from localStorage
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  
  // Get REAL analysis results from localStorage
  const analysisResult = JSON.parse(localStorage.getItem('currentAnalysisResult') || '{}');
  
  const predictions: Prediction[] = analysisResult.findings || [
    { label: 'No findings available', probability: 0, severity: 'low' }
  ];

  const overallConfidence = analysisResult.overall_confidence || 0;
  const reportText = analysisResult.report || 'Analysis report not available.';
  const recommendations = analysisResult.recommendations || [];

  // Save analysis to history on component mount
  useEffect(() => {
    // Check if already saved to prevent duplicates
    const alreadySaved = sessionStorage.getItem('currentAnalysisSaved');
    if (alreadySaved) return;

    try {
      const analysisRecord = {
        id: Date.now().toString(),
        userId: currentUser.email || 'unknown',
        patientName: currentUser.fullName || 'Patient',
        date: new Date().toISOString(),
        findings: predictions,
        confidence: 88,
        status: 'completed',
        // Store only image metadata, not the actual base64 data
        imageCount: JSON.parse(localStorage.getItem('uploadedImages') || '[]').length,
        notes: (localStorage.getItem('clinicalNotes') || '').substring(0, 200) // Limit notes length
      };

      // Get existing history and add new record
      const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');
      
      // Check if this analysis already exists
      const exists = history.some((record: { patientName: string; date: string }) => 
        record.patientName === analysisRecord.patientName && 
        Math.abs(new Date(record.date).getTime() - new Date(analysisRecord.date).getTime()) < 5000
      );
      
      if (!exists) {
        history.unshift(analysisRecord); // Add to beginning
        
        // Keep only last 10 records to save space
        if (history.length > 10) {
          history.splice(10);
        }
        
        localStorage.setItem('analysisHistory', JSON.stringify(history));
        sessionStorage.setItem('currentAnalysisSaved', 'true');
      }
    } catch (error) {
      console.error('Error saving analysis history:', error);
      // If quota exceeded, clear old history and try again
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        localStorage.removeItem('analysisHistory');
        console.warn('localStorage quota exceeded. History cleared.');
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.email, currentUser.fullName]);

  const severityColors = {
    high: 'bg-red-600/10 border-red-600/30',
    medium: 'bg-yellow-500/10 border-yellow-500/30',
    low: 'bg-green-600/10 border-green-600/30'
  };

  const severityBadgeColors = {
    high: 'bg-red-600 text-white',
    medium: 'bg-yellow-500 text-black',
    low: 'bg-green-600 text-white'
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      message: inputMessage,
      timestamp: new Date()
    };

    setChatMessages([...chatMessages, userMessage]);
    const currentQuestion = inputMessage;
    setInputMessage('');

    // Call RAG chatbot with Gemini API
    try {
      const response = await fetch('http://localhost:5000/api/rag/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentQuestion,
          context: {
            findings: predictions,
            report: reportText,
            medications: JSON.parse(localStorage.getItem('extractedMedications') || '[]'),
            patient_info: currentUser,
            analysis_history: JSON.parse(localStorage.getItem('analysisHistory') || '[]').slice(0, 3)
          }
        })
      });

      const data = await response.json();
      
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        message: data.answer || 'Sorry, I could not process your question.',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('RAG chat error:', error);
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        message: 'I apologize, but I am having trouble connecting to the AI service. Please try again.',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, botMessage]);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-white">
      {/* Top App Bar */}
      <div className="sticky top-0 z-10 flex items-center bg-white/80 backdrop-blur-sm p-4 pb-3 border-b border-gray-200">
        <button
          onClick={() => navigate('/dashboard')}
          className="text-gray-900 flex size-10 shrink-0 items-center justify-center rounded-full"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="text-gray-900 text-lg font-bold font-heading leading-tight tracking-tight flex-1 text-center pr-10">
          AI Analysis Results
        </h1>
      </div>

      <main className="flex-1 p-4 space-y-6 pb-24">
        {/* Patient Summary Card */}
        <section>
          <h2 className="text-gray-900 text-lg font-bold font-heading leading-tight tracking-tight mb-3">
            Patient Summary
          </h2>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="grid grid-cols-[30%_1fr] gap-x-4">
              <div className="col-span-2 grid grid-cols-subgrid border-b border-b-gray-200 py-3">
                <p className="text-gray-600 text-sm font-normal leading-normal">Patient Name</p>
                <p className="text-gray-900 text-sm font-medium leading-normal text-right">{currentUser.fullName || 'John Doe'}</p>
              </div>
              <div className="col-span-2 grid grid-cols-subgrid border-b border-b-gray-200 py-3">
                <p className="text-gray-600 text-sm font-normal leading-normal">Patient Email</p>
                <p className="text-gray-900 text-sm font-medium leading-normal text-right">{currentUser.email || 'N/A'}</p>
              </div>
              <div className="col-span-2 grid grid-cols-subgrid border-b border-b-gray-200 py-3">
                <p className="text-gray-600 text-sm font-normal leading-normal">Age</p>
                <p className="text-gray-900 text-sm font-medium leading-normal text-right">{currentUser.age || '58'}</p>
              </div>
              <div className="col-span-2 grid grid-cols-subgrid py-3">
                <p className="text-gray-600 text-sm font-normal leading-normal">Gender</p>
                <p className="text-gray-900 text-sm font-medium leading-normal text-right">{currentUser.gender || 'Male'}</p>
              </div>
            </div>
          </div>
        </section>

        {/* AI-Predicted Labels Section */}
        <section>
          <h2 className="text-gray-900 text-lg font-bold font-heading leading-tight tracking-tight mb-3">
            AI-Detected Findings
          </h2>
          <div className="flex flex-col gap-3">
            {predictions.map((prediction, index) => (
              <div
                key={index}
                className={`flex flex-col rounded-lg p-4 border ${severityColors[prediction.severity]}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <p className="text-gray-900 text-base font-semibold leading-normal">
                      {prediction.label}
                    </p>
                    <p className="text-gray-700 text-sm">{prediction.probability}% Confidence</p>
                  </div>
                  <div className={`flex h-7 items-center justify-center gap-x-2 rounded-full px-3 ${severityBadgeColors[prediction.severity]}`}>
                    <p className="text-xs font-bold uppercase tracking-wider">
                      {prediction.severity}
                    </p>
                  </div>
                </div>
                {prediction.location && (
                  <p className="text-gray-600 text-xs mt-1">
                    📍 Location: {prediction.location}
                  </p>
                )}
                {prediction.model && (
                  <p className="text-gray-500 text-xs mt-1">
                    🤖 Model: {prediction.model}
                  </p>
                )}
                {prediction.evidence && (
                  <p className="text-gray-600 text-xs mt-2 italic">
                    "{prediction.evidence}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* AI Report Card */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-gray-900 text-lg font-bold font-heading leading-tight tracking-tight">
              AI Analysis Report
            </h2>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  const utterance = new SpeechSynthesisUtterance(reportText);
                  utterance.rate = 0.9;
                  utterance.pitch = 1;
                  utterance.volume = 1;
                  window.speechSynthesis.cancel(); // Stop any ongoing speech
                  window.speechSynthesis.speak(utterance);
                }}
                className="flex size-10 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700 shadow-md transition-colors"
                title="Read report aloud"
              >
                <span className="material-symbols-outlined text-xl">volume_up</span>
              </button>
              <button 
                onClick={() => {
                  window.speechSynthesis.cancel();
                }}
                className="flex size-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors"
                title="Stop reading"
              >
                <span className="material-symbols-outlined text-xl">stop</span>
              </button>
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <div className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto">
              {reportText}
            </div>
          </div>
        </section>

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <section>
            <h2 className="text-gray-900 text-lg font-bold font-heading leading-tight tracking-tight mb-3">
              Recommendations
            </h2>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <ul className="space-y-2">
                {recommendations.map((rec: string, idx: number) => (
                  <li key={idx} className="flex gap-2 text-gray-700 text-sm">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Accuracy Rate Component */}
        <section>
          <h2 className="text-gray-900 text-lg font-bold font-heading leading-tight tracking-tight mb-3">
            Model Confidence
          </h2>
          <div className="bg-gray-50 rounded-lg p-4 flex items-center gap-4">
            <div className="relative size-16">
              <svg className="size-full" height="64" viewBox="0 0 36 36" width="64" xmlns="http://www.w3.org/2000/svg">
                <circle className="stroke-current text-gray-200" cx="18" cy="18" fill="none" r="16" strokeWidth="3"></circle>
                <circle
                  className="stroke-current text-(--accent-color)"
                  cx="18"
                  cy="18"
                  fill="none"
                  r="16"
                  strokeDasharray="100.48"
                  strokeDashoffset={100.48 - (100.48 * overallConfidence / 100)}
                  strokeLinecap="round"
                  strokeWidth="3"
                  transform="rotate(-90 18 18)"
                ></circle>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-base font-bold text-gray-900">{Math.round(overallConfidence)}%</span>
              </div>
            </div>
            <div>
              <p className="text-gray-900 font-semibold">
                {overallConfidence >= 80 ? 'High Confidence' : overallConfidence >= 60 ? 'Medium Confidence' : 'Low Confidence'}
              </p>
              <p className="text-gray-600 text-sm">Overall AI model confidence</p>
              {analysisResult.models_used && (
                <p className="text-gray-500 text-xs mt-1">
                  Models: {analysisResult.models_used.join(', ')}
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* RAG Bot FAB */}
      <div className="fixed bottom-24 right-4 z-20">
        <button 
          onClick={() => setShowChatbot(true)}
          className="flex items-center justify-center size-14 bg-gray-900 rounded-full shadow-lg text-white hover:bg-gray-800 transition-colors"
        >
          <span className="material-symbols-outlined text-2xl">smart_toy</span>
        </button>
      </div>

      {/* RAG Chatbot Overlay */}
      {showChatbot && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50">
          <div className="w-full rounded-t-3xl bg-white shadow-2xl" style={{ height: '85vh' }}>
            {/* Chatbot Header */}
            <div className="flex items-center justify-between border-b bg-linear-to-r from-blue-600 to-blue-700 px-4 py-4 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                  <span className="material-symbols-outlined text-white">smart_toy</span>
                </div>
                <div>
                  <h3 className="font-semibold text-white">AI Medical Assistant</h3>
                  <p className="text-xs text-blue-100">Powered by RAG Technology</p>
                </div>
              </div>
              <button
                onClick={() => setShowChatbot(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
              >
                <span className="material-symbols-outlined text-white">close</span>
              </button>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ height: 'calc(85vh - 140px)' }}>
              {chatMessages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      msg.type === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{msg.message}</p>
                    <p className={`mt-1 text-xs ${msg.type === 'user' ? 'text-blue-100' : 'text-gray-500'}`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Chat Input */}
            <div className="border-t bg-white px-4 py-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask about the results..."
                  className="flex-1 rounded-full border-2 border-gray-200 px-4 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                <button
                  onClick={handleSendMessage}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700"
                >
                  <span className="material-symbols-outlined">send</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conditional CTA Buttons */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-sm border-t border-gray-200 space-y-2">
        {/* Primary Actions */}
        <div className="flex gap-2">
          <button 
            onClick={async () => {
              try {
                const { jsPDF } = await import('jspdf');
                const pdf = new jsPDF('p', 'mm', 'a4');
                let yPos = 20;
                const pageWidth = pdf.internal.pageSize.getWidth();
                const pageHeight = pdf.internal.pageSize.getHeight();
                const margin = 20;
                const contentWidth = pageWidth - 2 * margin;
                
                // Medical Document Header - Professional letterhead style
                // Institution header bar
                pdf.setFillColor(0, 51, 102); // Dark medical blue
                pdf.rect(0, 0, pageWidth, 8, 'F');
                
                // Institution/System name
                pdf.setFillColor(245, 247, 250); // Light gray background
                pdf.rect(0, 8, pageWidth, 30, 'F');
                
                pdf.setTextColor(0, 51, 102);
                pdf.setFontSize(18);
                pdf.setFont('helvetica', 'bold');
                pdf.text('ADVANCED RADIOLOGY DIAGNOSTICS', pageWidth / 2, 20, { align: 'center' });
                
                pdf.setFontSize(9);
                pdf.setFont('helvetica', 'normal');
                pdf.setTextColor(70, 70, 70);
                pdf.text('AI-ASSISTED IMAGING ANALYSIS REPORT', pageWidth / 2, 27, { align: 'center' });
                pdf.text('Department of Diagnostic Radiology', pageWidth / 2, 32, { align: 'center' });
                
                // Horizontal line separator
                pdf.setDrawColor(0, 51, 102);
                pdf.setLineWidth(0.5);
                pdf.line(margin, 40, pageWidth - margin, 40);
                
                yPos = 48;
                
                // Report metadata section (clinical style)
                pdf.setFontSize(9);
                pdf.setFont('helvetica', 'bold');
                pdf.setTextColor(0, 0, 0);
                pdf.text('REPORT ID:', margin, yPos);
                pdf.setFont('helvetica', 'normal');
                pdf.text(`RAD-${Date.now().toString().slice(-8)}`, margin + 25, yPos);
                
                pdf.setFont('helvetica', 'bold');
                pdf.text('DATE & TIME:', pageWidth / 2 + 10, yPos);
                pdf.setFont('helvetica', 'normal');
                pdf.text(new Date().toLocaleString('en-US', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }), pageWidth / 2 + 38, yPos);
                
                yPos += 10;
                
                // Patient demographics box - medical record style
                pdf.setDrawColor(180, 180, 180);
                pdf.setLineWidth(0.3);
                pdf.rect(margin, yPos, contentWidth, 28);
                
                // Header for patient section
                pdf.setFillColor(240, 242, 245);
                pdf.rect(margin, yPos, contentWidth, 7, 'F');
                pdf.setFontSize(9);
                pdf.setFont('helvetica', 'bold');
                pdf.setTextColor(0, 51, 102);
                pdf.text('PATIENT DEMOGRAPHICS', margin + 2, yPos + 5);
                
                yPos += 11;
                
                // Patient details in two columns
                pdf.setFontSize(9);
                pdf.setTextColor(0, 0, 0);
                
                // Left column
                pdf.setFont('helvetica', 'bold');
                pdf.text('Patient Name:', margin + 3, yPos);
                pdf.setFont('helvetica', 'normal');
                pdf.text(currentUser.fullName || 'N/A', margin + 30, yPos);
                
                yPos += 6;
                pdf.setFont('helvetica', 'bold');
                pdf.text('Age/Gender:', margin + 3, yPos);
                pdf.setFont('helvetica', 'normal');
                pdf.text(`${currentUser.age || 'N/A'} Years / ${currentUser.gender || 'N/A'}`, margin + 30, yPos);
                
                yPos += 6;
                pdf.setFont('helvetica', 'bold');
                pdf.text('Study Date:', margin + 3, yPos);
                pdf.setFont('helvetica', 'normal');
                pdf.text(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }), margin + 30, yPos);
                
                yPos += 4;
                
                // Clinical indication section
                pdf.setFontSize(10);
                pdf.setFont('helvetica', 'bold');
                pdf.setTextColor(0, 51, 102);
                pdf.text('CLINICAL INDICATION:', margin, yPos);
                yPos += 5;
                pdf.setFontSize(9);
                pdf.setFont('helvetica', 'normal');
                pdf.setTextColor(0, 0, 0);
                pdf.text('AI-assisted diagnostic imaging analysis for chest radiography evaluation', margin + 2, yPos);
                
                yPos += 10;
                
                // Diagnostic confidence indicator
                pdf.setDrawColor(180, 180, 180);
                pdf.rect(margin, yPos, contentWidth, 10);
                pdf.setFillColor(245, 248, 250);
                pdf.rect(margin, yPos, contentWidth, 10, 'F');
                
                pdf.setFontSize(8);
                pdf.setFont('helvetica', 'bold');
                pdf.setTextColor(0, 0, 0);
                pdf.text('DIAGNOSTIC CONFIDENCE:', margin + 2, yPos + 6);
                
                // Confidence bar
                const confBarWidth = 40;
                const confFillWidth = (overallConfidence / 100) * confBarWidth;
                pdf.setDrawColor(200, 200, 200);
                pdf.rect(margin + 50, yPos + 2, confBarWidth, 6);
                pdf.setFillColor(34, 139, 34);
                pdf.rect(margin + 50, yPos + 2, confFillWidth, 6, 'F');
                pdf.setFont('helvetica', 'bold');
                pdf.text(`${overallConfidence}%`, margin + 95, yPos + 6);
                
                yPos += 16;
                
                // Findings section header - medical report style
                pdf.setFontSize(11);
                pdf.setFont('helvetica', 'bold');
                pdf.setTextColor(0, 51, 102);
                pdf.text('IMAGING FINDINGS:', margin, yPos);
                yPos += 7;
                
                // Findings - medical report bullet style
                predictions.slice(0, 6).forEach((finding) => {
                  if (yPos > pageHeight - 40) {
                    pdf.addPage();
                    yPos = 30;
                  }
                  
                  // Severity marker
                  const severityColor = finding.severity === 'high' ? [220, 38, 38] : 
                                       finding.severity === 'medium' ? [234, 179, 8] : [34, 139, 34];
                  pdf.setFillColor(severityColor[0], severityColor[1], severityColor[2]);
                  pdf.circle(margin + 2, yPos + 2, 1.5, 'F');
                  
                  // Finding entry
                  pdf.setTextColor(0, 0, 0);
                  pdf.setFontSize(9);
                  pdf.setFont('helvetica', 'bold');
                  const findingText = `${finding.label}`;
                  pdf.text(findingText, margin + 6, yPos + 3.5);
                  
                  // Confidence and location on same line
                  pdf.setFont('helvetica', 'normal');
                  pdf.setTextColor(60, 60, 60);
                  const detailText = `(Confidence: ${finding.probability}%${finding.location ? ', Location: ' + finding.location : ''})`;
                  pdf.text(detailText, margin + 6 + pdf.getTextWidth(findingText) + 2, yPos + 3.5);
                  
                  yPos += 7;
                });
                
                yPos += 8;
                
                // Impression/Summary Section - medical report style
                if (yPos > pageHeight - 80) {
                  pdf.addPage();
                  yPos = 30;
                }
                
                pdf.setFontSize(11);
                pdf.setFont('helvetica', 'bold');
                pdf.setTextColor(0, 51, 102);
                pdf.text('IMPRESSION / CLINICAL SUMMARY:', margin, yPos);
                yPos += 7;
                
                // Report content - professional medical formatting
                pdf.setFontSize(9);
                pdf.setFont('helvetica', 'normal');
                pdf.setTextColor(0, 0, 0);
                
                const reportLines = pdf.splitTextToSize(reportText, contentWidth - 4);
                const maxLines = Math.floor((pageHeight - yPos - 35) / 4.5);
                
                reportLines.slice(0, maxLines).forEach((line: string) => {
                  if (yPos > pageHeight - 30) {
                    pdf.addPage();
                    yPos = 30;
                  }
                  pdf.text(line, margin + 2, yPos);
                  yPos += 4.5;
                });
                
                // Recommendations Section
                if (recommendations && recommendations.length > 0) {
                  if (yPos > pageHeight - 45) {
                    pdf.addPage();
                    yPos = 30;
                  }
                  
                  yPos += 10;
                  pdf.setFontSize(11);
                  pdf.setFont('helvetica', 'bold');
                  pdf.setTextColor(0, 51, 102);
                  pdf.text('RECOMMENDATIONS:', margin, yPos);
                  yPos += 7;
                  
                  recommendations.slice(0, 5).forEach((rec: string, idx: number) => {
                    pdf.setFontSize(9);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(0, 0, 0);
                    const recLines = pdf.splitTextToSize(`${idx + 1}. ${rec}`, contentWidth - 4);
                    recLines.forEach((line: string) => {
                      if (yPos > pageHeight - 30) {
                        pdf.addPage();
                        yPos = 30;
                      }
                      pdf.text(line, margin + 2, yPos);
                      yPos += 4.5;
                    });
                  });
                }
                
                // Try to add uploaded images - medical imaging section
                try {
                  const uploadedImages = JSON.parse(localStorage.getItem('uploadedImages') || '[]');
                  if (uploadedImages.length > 0) {
                    pdf.addPage();
                    yPos = 30;
                    
                    pdf.setFontSize(11);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(0, 51, 102);
                    pdf.text('IMAGING STUDIES:', margin, yPos);
                    yPos += 7;
                    
                    pdf.setFontSize(8);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(70, 70, 70);
                    pdf.text('Chest Radiography - Digital Images', margin + 2, yPos);
                    yPos += 8;
                    
                    // Add up to 4 images in a grid (2x2) - medical imaging style
                    const imageSize = (contentWidth - 10) / 2;
                    const imagesToAdd = uploadedImages.slice(0, 4);
                    
                    for (let i = 0; i < imagesToAdd.length; i++) {
                      const x = margin + (i % 2) * (imageSize + 5);
                      const y = yPos + Math.floor(i / 2) * (imageSize + 15);
                      
                      if (y + imageSize > pageHeight - 25) {
                        pdf.addPage();
                        yPos = 30;
                      }
                      
                      // Medical image border - darker professional border
                      pdf.setDrawColor(100, 100, 100);
                      pdf.setLineWidth(0.5);
                      pdf.rect(x, y, imageSize, imageSize, 'S');
                      
                      // Add image
                      try {
                        pdf.addImage(imagesToAdd[i], 'JPEG', x + 1, y + 1, imageSize - 2, imageSize - 2);
                      } catch {
                        pdf.setFontSize(8);
                        pdf.setTextColor(100, 100, 100);
                        pdf.text(`Image ${i + 1} not available`, x + imageSize / 2, y + imageSize / 2, { align: 'center' });
                      }
                      
                      // Image label - medical style
                      pdf.setFontSize(8);
                      pdf.setFont('helvetica', 'bold');
                      pdf.setTextColor(0, 0, 0);
                      pdf.text(`Figure ${i + 1}: Chest X-ray`, x + imageSize / 2, y + imageSize + 5, { align: 'center' });
                    }
                  }
                } catch (imgError) {
                  console.warn('Could not add images to PDF:', imgError);
                }
                
                // Professional medical footer on all pages
                const totalPages = pdf.internal.pages.length - 1;
                for (let i = 1; i <= totalPages; i++) {
                  pdf.setPage(i);
                  
                  // Footer separator line
                  pdf.setDrawColor(0, 51, 102);
                  pdf.setLineWidth(0.3);
                  pdf.line(margin, pageHeight - 20, pageWidth - margin, pageHeight - 20);
                  
                  // Disclaimer - medical report style
                  pdf.setFontSize(7);
                  pdf.setTextColor(70, 70, 70);
                  pdf.setFont('helvetica', 'italic');
                  pdf.text('CONFIDENTIAL MEDICAL REPORT - This AI-assisted analysis should be reviewed by a licensed radiologist.', 
                    margin, pageHeight - 15);
                  pdf.text('Clinical correlation is recommended. For professional medical use only.', 
                    margin, pageHeight - 11);
                  
                  // Page number and report ID
                  pdf.setFont('helvetica', 'normal');
                  pdf.setFontSize(7);
                  pdf.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 15, { align: 'right' });
                  pdf.text(`Report ID: RAD-${Date.now().toString().slice(-8)}`, pageWidth - margin, pageHeight - 11, { align: 'right' });
                  
                  // Digital signature line
                  if (i === totalPages) {
                    const sigYPos = pageHeight - 45;
                    pdf.setDrawColor(150, 150, 150);
                    pdf.line(margin, sigYPos, margin + 60, sigYPos);
                    pdf.setFontSize(7);
                    pdf.setTextColor(100, 100, 100);
                    pdf.text('AI System Analysis', margin, sigYPos + 4);
                    pdf.text(`Date: ${new Date().toLocaleDateString()}`, margin, sigYPos + 8);
                  }
                }
                
                // Download
                const filename = `Medical_Report_${currentUser.fullName?.replace(/\s+/g, '_') || 'Patient'}_${new Date().toISOString().split('T')[0]}.pdf`;
                pdf.save(filename);
                alert('✅ Professional PDF report downloaded successfully!');
              } catch (error) {
                console.error('PDF generation error:', error);
                alert('❌ Error generating PDF. Please try again.');
              }
            }}
            className="flex h-12 flex-1 items-center justify-center gap-x-2 rounded-lg bg-red-600 px-4 shadow-md hover:bg-red-700"
          >
            <span className="material-symbols-outlined text-white text-xl">picture_as_pdf</span>
            <p className="text-white text-sm font-semibold leading-normal">Export PDF</p>
          </button>
          
          <button 
            onClick={() => {
              // Save to history
              const analysisRecord = {
                id: analysisResult.analysis_id || Date.now().toString(),
                userId: currentUser.email || 'unknown',
                patientName: currentUser.fullName || 'Patient',
                date: new Date().toISOString(),
                findings: predictions.slice(0, 3), // Save top 3 findings
                confidence: overallConfidence,
                status: 'completed',
                report: reportText
              };
              
              const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');
              const exists = history.some((r: { id: string }) => r.id === analysisRecord.id);
              
              if (!exists) {
                history.unshift(analysisRecord);
                localStorage.setItem('analysisHistory', JSON.stringify(history));
                alert('✅ Analysis saved to history!');
              } else {
                alert('ℹ️ Analysis already saved');
              }
            }}
            className="flex h-12 flex-1 items-center justify-center gap-x-2 rounded-lg bg-gray-900 px-6 shadow-md hover:bg-gray-800"
          >
            <span className="material-symbols-outlined text-white">save</span>
            <p className="text-white text-base font-semibold leading-normal">Save Report</p>
          </button>
          
          <button 
            onClick={() => navigate('/nearby-doctors')}
            className="flex h-12 flex-1 items-center justify-center gap-x-2 rounded-lg bg-(--accent-color) px-6 shadow-md"
          >
            <span className="material-symbols-outlined text-black">stethoscope</span>
            <p className="text-black text-base font-semibold leading-normal">Find Doctor</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Results;
