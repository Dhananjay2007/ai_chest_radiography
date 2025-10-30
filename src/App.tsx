import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { TranslationProvider } from './contexts/TranslationContext';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Dashboard from './pages/Dashboard';
import UploadImages from './pages/UploadImages';
import UploadNotes from './pages/UploadNotes';
import Processing from './pages/Processing';
import Results from './pages/Results';
import Timeline from './pages/Timeline';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import NearbyDoctors from './pages/NearbyDoctors';
import BottomNav from './components/BottomNav';

function AppContent() {
  const location = useLocation();
  
  // Pages that should show bottom navigation
  const pagesWithBottomNav = ['/dashboard', '/upload', '/timeline', '/notifications', '/settings'];
  const showBottomNav = pagesWithBottomNav.includes(location.pathname);
  
  // Pages that should not show bottom navigation
  const authPages = ['/', '/signup'];
  const isAuthPage = authPages.includes(location.pathname);

  return (
    <>
      <div className={`${showBottomNav ? 'pb-16' : ''}`}>
        <Routes>
          <Route path="/" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/upload" element={<UploadImages />} />
          <Route path="/upload-notes" element={<UploadNotes />} />
          <Route path="/processing" element={<Processing />} />
          <Route path="/results/:id" element={<Results />} />
          <Route path="/nearby-doctors" element={<NearbyDoctors />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {!isAuthPage && <BottomNav show={showBottomNav} />}
    </>
  );
}

function App() {
  return (
    <TranslationProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </TranslationProvider>
  );
}

export default App;
