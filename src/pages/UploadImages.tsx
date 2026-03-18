import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface UploadedFile {
  id: string;
  name: string;
  size: string;
  preview: string;
}

const UploadImages = () => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<UploadedFile[]>([]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const handleFileUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.dcm,.jpg,.jpeg,.png,.dicom';
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files) {
        const newFiles: UploadedFile[] = [];
        
        Array.from(target.files).forEach((file) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            const newFile: UploadedFile = {
              id: Date.now().toString() + Math.random().toString(36),
              name: file.name,
              size: formatFileSize(file.size),
              preview: event.target?.result as string || ''
            };
            newFiles.push(newFile);
            
            // Update state after all files are loaded
            if (newFiles.length === target.files!.length) {
              setFiles(prev => [...prev, ...newFiles]);
              
              // Store files with error handling for quota
              try {
                const storedFiles = JSON.parse(localStorage.getItem('uploadedImages') || '[]');
                const allFiles = [...storedFiles, ...newFiles];
                
                // Try to store, but catch quota errors
                localStorage.setItem('uploadedImages', JSON.stringify(allFiles));
              } catch (error) {
                if (error instanceof DOMException && error.name === 'QuotaExceededError') {
                  console.warn('⚠️ Storage quota exceeded. Clearing old data...');
                  
                  // Clear old data and try again with just new files
                  localStorage.removeItem('uploadedImages');
                  try {
                    localStorage.setItem('uploadedImages', JSON.stringify(newFiles));
                    console.log('✅ Stored new files after clearing old data');
                  } catch (retryError) {
                    console.error('❌ Still quota exceeded. Images too large for localStorage.');
                    alert('Warning: Images are too large to store locally. They will be kept in memory for this session only.');
                  }
                } else {
                  console.error('Storage error:', error);
                }
              }
            }
          };
          reader.readAsDataURL(file);
        });
      }
    };
    input.click();
  };

  const handleDelete = (id: string) => {
    const updatedFiles = files.filter(file => file.id !== id);
    setFiles(updatedFiles);
    
    // Update localStorage with error handling
    try {
      localStorage.setItem('uploadedImages', JSON.stringify(updatedFiles));
    } catch (error) {
      console.warn('Could not update localStorage:', error);
    }
  };

  const handleContinue = () => {
    if (files.length === 0) {
      alert('Please upload at least one medical image!');
      return;
    }
    navigate('/upload-notes');
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white flex flex-col min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between p-4 bg-white border-b border-gray-200">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-10 h-10 text-gray-800"
        >
          <span className="material-symbols-outlined">arrow_back_ios_new</span>
        </button>
        <h1 className="text-xl font-bold text-center text-gray-800">Upload Images</h1>
        <div className="w-10 h-10"></div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-6 space-y-8">
        {/* Upload Button */}
        <section className="text-center">
          <button
            onClick={handleFileUpload}
            className="flex flex-col items-center justify-center w-full px-6 py-10 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 hover:border-[var(--accent-color)] hover:text-[var(--accent-color)] transition-colors"
          >
            <span className="material-symbols-outlined text-5xl">cloud_upload</span>
            <span className="mt-2 text-lg font-semibold">Upload Images</span>
            <span className="text-sm">Tap to select from device or use camera</span>
          </button>
          <p className="mt-4 text-xs text-gray-500">Accepted file types: DICOM, JPG, PNG</p>
        </section>

        {/* Uploaded Files */}
        <section>
          <h2 className="text-lg font-bold text-gray-800 mb-4">Uploaded Files</h2>
          <div className="space-y-3">
            {files.map(file => (
              <div key={file.id} className="flex items-center p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <img
                  alt={file.name}
                  className="w-16 h-16 object-cover rounded-md bg-gray-200"
                  src={file.preview}
                />
                <div className="flex-1 ml-4">
                  <p className="font-medium text-gray-800 text-sm">{file.name}</p>
                  <p className="text-xs text-gray-500">{file.size}</p>
                </div>
                <button
                  onClick={() => handleDelete(file.id)}
                  className="p-2 text-gray-500 rounded-full hover:bg-gray-200 hover:text-gray-800"
                >
                  <span className="material-symbols-outlined text-xl">delete</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="sticky bottom-0 bg-white p-4 border-t border-gray-200">
        <button
          onClick={handleContinue}
          className="w-full bg-[var(--accent-color)] text-white font-bold py-4 px-4 rounded-lg hover:opacity-90 transition-opacity"
        >
          Continue
        </button>
      </footer>
    </div>
  );
};

export default UploadImages;
