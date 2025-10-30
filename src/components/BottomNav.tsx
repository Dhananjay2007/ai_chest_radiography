import { useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { translationService, LANGUAGE_CODES } from '../services/translationService';

interface BottomNavProps {
  show?: boolean;
}

const BottomNav = ({ show = true }: BottomNavProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentLanguage } = useTranslation();
  
  const [labels, setLabels] = useState({
    dashboard: 'Dashboard',
    upload: 'Upload',
    history: 'History',
    alerts: 'Alerts',
    settings: 'Settings'
  });

  useEffect(() => {
    const translateLabels = () => {
      if (currentLanguage === 'English') return;
      
      const langCode = LANGUAGE_CODES[currentLanguage] || 'en';
      const keys = ['dashboard', 'upload', 'history', 'alerts', 'settings'];
      
      // Instant translation from dictionary!
      const translated = translationService.getPageTranslations(keys, langCode);
      setLabels(translated as typeof labels);
      console.log(`✅ BottomNav translated to ${currentLanguage} (instant)`);
    };
    
    translateLabels();
  }, [currentLanguage]);

  if (!show) return null;

  const navItems = [
    { path: '/dashboard', icon: 'dashboard', label: labels.dashboard },
    { path: '/upload', icon: 'upload_file', label: labels.upload },
    { path: '/timeline', icon: 'timeline', label: labels.history },
    { path: '/notifications', icon: 'notifications', label: labels.alerts },
    { path: '/settings', icon: 'settings', label: labels.settings }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="max-w-md mx-auto flex justify-around items-center h-16">
        {navItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
              location.pathname === item.path
                ? 'text-[var(--accent-color)]'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <span className="material-symbols-outlined text-2xl">
              {item.icon}
            </span>
            <span className="text-xs mt-0.5">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
