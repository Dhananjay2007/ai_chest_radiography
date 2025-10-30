import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { translationService, LANGUAGE_CODES } from '../services/translationService';
import { useTranslation } from '../contexts/TranslationContext';

const Settings = () => {
  const navigate = useNavigate();
  const { currentLanguage, changeLanguage } = useTranslation();
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [autoBackup, setAutoBackup] = useState(true);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [translating, setTranslating] = useState(false);
  
  // Translated text state
  const [translations, setTranslations] = useState({
    settings: 'Settings',
    account: 'Account',
    profile: 'Profile',
    privacySecurity: 'Privacy & Security',
    credentials: 'Credentials',
    preferences: 'Preferences',
    notifications: 'Notifications',
    darkMode: 'Dark Mode',
    language: 'Language',
    dataManagement: 'Data Management',
    autoBackup: 'Auto Backup',
    exportData: 'Export Data',
    storageUsage: 'Storage Usage',
    support: 'Support',
    helpCenter: 'Help Center',
    termsPrivacy: 'Terms & Privacy',
    about: 'About',
    logout: 'Logout',
    selectLanguage: 'Select Language',
    editProfile: 'Edit Profile',
    fullName: 'Full Name',
    email: 'Email (Read Only)',
    age: 'Age',
    gender: 'Gender',
    dob: 'Date of Birth',
    saveChanges: 'Save Changes',
    applying: 'Applying...'
  });

  // Get current user data
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    age: '',
    dob: '',
    gender: ''
  });

  const languages = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'es', name: 'Spanish', flag: '🇪🇸' },
    { code: 'fr', name: 'French', flag: '🇫🇷' },
    { code: 'de', name: 'German', flag: '🇩🇪' },
    { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
    { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
    { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
    { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
    { code: 'ru', name: 'Russian', flag: '🇷🇺' }
  ];

  // Load saved language and user data from localStorage on mount
  useEffect(() => {
    const savedLanguageName = localStorage.getItem('appLanguage');
    const savedLanguageCode = localStorage.getItem('appLanguageCode');
    
    if (savedLanguageName) {
      setSelectedLanguage(savedLanguageName);
      console.log(`📱 Current language: ${savedLanguageName} (${savedLanguageCode || 'en'})`);
    }

    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (currentUser.email) {
      setProfileData({
        fullName: currentUser.fullName || '',
        email: currentUser.email || '',
        age: currentUser.age || '',
        dob: currentUser.dob || '',
        gender: currentUser.gender || ''
      });
    }
  }, []);

  // Translate UI when language changes (INSTANT - uses pre-translated dictionary!)
  useEffect(() => {
    const translateUI = () => {
      if (currentLanguage === 'English') {
        return; // No translation needed
      }

      const langCode = LANGUAGE_CODES[currentLanguage] || 'en';
      
      try {
        // Get all translations instantly from dictionary (no API calls!)
        const keys = [
          'settings', 'account', 'profile', 'privacySecurity', 'credentials',
          'preferences', 'notifications', 'darkMode', 'language', 'dataManagement',
          'autoBackup', 'exportData', 'storageUsage', 'support', 'helpCenter',
          'termsPrivacy', 'about', 'logout', 'selectLanguage', 'editProfile',
          'fullName', 'email', 'age', 'gender', 'dob', 'saveChanges', 'applying'
        ];

        const translatedTexts = translationService.getPageTranslations(keys, langCode);
        setTranslations(translatedTexts as typeof translations);
        console.log(`✅ UI translated to ${currentLanguage} (instant dictionary lookup)`);
      } catch (error) {
        console.error('Error translating UI:', error);
      }
    };

    translateUI();
  }, [currentLanguage]);

  const handleLanguageChange = async (languageName: string) => {
    setTranslating(true);
    setSelectedLanguage(languageName);
    
    // Get language code
    const langCode = LANGUAGE_CODES[languageName] || 'en';
    
    // CRITICAL: Update the TranslationContext so ALL pages get the new language
    changeLanguage(languageName);
    
    // Also save to localStorage for persistence
    localStorage.setItem('appLanguageCode', langCode);
    
    const stats = translationService.getCacheStats();
    
    try {
      // Test translation with multiple sample texts to populate cache
      const testTexts = ['Settings', 'Dashboard', 'Upload Images', 'Profile', 'Notifications', 'Language'];
      const promises = testTexts.map(text => translationService.translate(text, langCode));
      await Promise.all(promises);
      
      console.log(`✅ Language changed to ${languageName} (${langCode})`);
      console.log(`Translation provider: ${stats.provider}`);
      console.log(`Cache size: ${translationService.getCacheStats().size} translations`);
      
      // Show success message without requiring manual refresh
      if (confirm(`✅ Language changed to ${languageName}!\n\nProvider: ${stats.provider}\n\nClick OK to apply changes (page will reload).`)) {
        window.location.reload();
      } else {
        setTranslating(false);
        setShowLanguageModal(false);
      }
    } catch (error) {
      console.error('Translation test failed:', error);
      alert(`⚠️ Language changed to ${languageName}, but translation may not work properly.\n\nError: ${error}\n\nYou can still use the app in English.`);
      setTranslating(false);
      setShowLanguageModal(false);
    }
  };

  const handleProfileUpdate = () => {
    // Update currentUser in localStorage
    localStorage.setItem('currentUser', JSON.stringify(profileData));

    // Update user in users array
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex((u: typeof profileData) => u.email === profileData.email);
    if (userIndex !== -1) {
      users[userIndex] = profileData;
      localStorage.setItem('users', JSON.stringify(users));
    }

    setShowProfileModal(false);
    alert('Profile updated successfully!');
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-white">
      {/* Top App Bar */}
      <header className="sticky top-0 z-10 flex items-center bg-white/80 backdrop-blur-sm p-4 pb-3 border-b border-gray-200">
        <button
          onClick={() => navigate(-1)}
          className="flex size-10 shrink-0 items-center justify-center text-gray-900"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-heading text-gray-900 text-lg font-bold flex-1 text-center pr-10">
          {translations.settings}
        </h1>
      </header>

      <main className="flex-1 p-4 space-y-6">
        {/* Account Section */}
        <section>
          <h2 className="text-gray-700 text-xs font-semibold uppercase tracking-wider mb-3">
            {translations.account}
          </h2>
          <div className="bg-gray-50 rounded-lg overflow-hidden">
            <button 
              onClick={() => setShowProfileModal(true)}
              className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors border-b border-gray-200"
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">person</span>
                <span className="text-gray-900 font-medium">{translations.profile}</span>
              </div>
              <span className="material-symbols-outlined text-gray-500">chevron_right</span>
            </button>
            <button className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">lock</span>
                <span className="text-gray-900 font-medium">{translations.privacySecurity}</span>
              </div>
              <span className="material-symbols-outlined text-gray-500">chevron_right</span>
            </button>
            <button className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">badge</span>
                <span className="text-gray-900 font-medium">{translations.credentials}</span>
              </div>
              <span className="material-symbols-outlined text-gray-500">chevron_right</span>
            </button>
          </div>
        </section>

        {/* Preferences Section */}
        <section>
          <h2 className="text-gray-700 text-xs font-semibold uppercase tracking-wider mb-3">
            {translations.preferences}
          </h2>
          <div className="bg-gray-50 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">notifications</span>
                <span className="text-gray-900 font-medium">{translations.notifications}</span>
              </div>
              <button
                onClick={() => setNotifications(!notifications)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  notifications ? 'bg-(--accent-color)' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    notifications ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">dark_mode</span>
                <span className="text-gray-900 font-medium">{translations.darkMode}</span>
              </div>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  darkMode ? 'bg-(--accent-color)' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    darkMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <button 
              onClick={() => setShowLanguageModal(true)}
              className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">language</span>
                <span className="text-gray-900 font-medium">{translations.language}</span>
              </div>
              <div className="flex items-center gap-2">
                {translating ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                    <span className="text-gray-600 text-sm">{translations.applying}</span>
                  </div>
                ) : (
                  <>
                    <span className="text-gray-600 text-sm">{selectedLanguage}</span>
                    <span className="material-symbols-outlined text-gray-500">chevron_right</span>
                  </>
                )}
              </div>
            </button>
          </div>
        </section>

        {/* Data Section */}
        <section>
          <h2 className="text-gray-700 text-xs font-semibold uppercase tracking-wider mb-3">
            {translations.dataManagement}
          </h2>
          <div className="bg-gray-50 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">backup</span>
                <span className="text-gray-900 font-medium">{translations.autoBackup}</span>
              </div>
              <button
                onClick={() => setAutoBackup(!autoBackup)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  autoBackup ? 'bg-(--accent-color)' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoBackup ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <button className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">download</span>
                <span className="text-gray-900 font-medium">{translations.exportData}</span>
              </div>
              <span className="material-symbols-outlined text-gray-500">chevron_right</span>
            </button>
            <button className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">storage</span>
                <span className="text-gray-900 font-medium">{translations.storageUsage}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600 text-sm">2.3 GB</span>
                <span className="material-symbols-outlined text-gray-500">chevron_right</span>
              </div>
            </button>
          </div>
        </section>

        {/* Support Section */}
        <section>
          <h2 className="text-gray-700 text-xs font-semibold uppercase tracking-wider mb-3">
            {translations.support}
          </h2>
          <div className="bg-gray-50 rounded-lg overflow-hidden">
            <button className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">help</span>
                <span className="text-gray-900 font-medium">{translations.helpCenter}</span>
              </div>
              <span className="material-symbols-outlined text-gray-500">chevron_right</span>
            </button>
            <button className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">description</span>
                <span className="text-gray-900 font-medium">{translations.termsPrivacy}</span>
              </div>
              <span className="material-symbols-outlined text-gray-500">chevron_right</span>
            </button>
            <button className="flex items-center justify-between w-full p-4 hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-gray-700">info</span>
                <span className="text-gray-900 font-medium">{translations.about}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600 text-sm">v1.0.0</span>
                <span className="material-symbols-outlined text-gray-500">chevron_right</span>
              </div>
            </button>
          </div>
        </section>

        {/* Logout Button */}
        <section className="pt-4">
          <button
            onClick={() => navigate('/')}
            className="flex w-full items-center justify-center gap-2 p-4 bg-red-50 text-red-600 rounded-lg font-semibold hover:bg-red-100 transition-colors"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>{translations.logout}</span>
          </button>
        </section>
      </main>

      {/* Language Selection Modal */}
      {showLanguageModal && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50">
          <div className="w-full rounded-t-3xl bg-white shadow-2xl max-h-[70vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b bg-white px-4 py-4 rounded-t-3xl sticky top-0 z-10">
              <h3 className="text-lg font-bold text-gray-900">{translations.selectLanguage}</h3>
              <button
                onClick={() => setShowLanguageModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100"
              >
                <span className="material-symbols-outlined text-gray-700">close</span>
              </button>
            </div>

            {/* Language List */}
            <div className="overflow-y-auto p-4 space-y-2" style={{ maxHeight: 'calc(70vh - 70px)' }}>
              {languages.map((language) => (
                <button
                  key={language.code}
                  onClick={() => handleLanguageChange(language.name)}
                  className={`flex items-center justify-between w-full p-4 rounded-lg transition-colors ${
                    selectedLanguage === language.name
                      ? 'bg-blue-50 border-2 border-blue-600'
                      : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{language.flag}</span>
                    <span className={`font-medium ${
                      selectedLanguage === language.name ? 'text-blue-600' : 'text-gray-900'
                    }`}>
                      {language.name}
                    </span>
                  </div>
                  {selectedLanguage === language.name && (
                    <span className="material-symbols-outlined text-blue-600">check_circle</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Profile Edit Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50">
          <div className="w-full rounded-t-3xl bg-white shadow-2xl max-h-[85vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b bg-white px-4 py-4 rounded-t-3xl sticky top-0 z-10">
              <h3 className="text-lg font-bold text-gray-900">{translations.editProfile}</h3>
              <button
                onClick={() => setShowProfileModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100"
              >
                <span className="material-symbols-outlined text-gray-700">close</span>
              </button>
            </div>

            {/* Profile Form */}
            <div className="overflow-y-auto p-4 space-y-4" style={{ maxHeight: 'calc(85vh - 140px)' }}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{translations.fullName}</label>
                <input
                  type="text"
                  value={profileData.fullName}
                  onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{translations.email}</label>
                <input
                  type="email"
                  value={profileData.email}
                  disabled
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{translations.age}</label>
                  <input
                    type="number"
                    value={profileData.age}
                    onChange={(e) => setProfileData({ ...profileData, age: e.target.value })}
                    placeholder="Age"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{translations.gender}</label>
                  <select
                    value={profileData.gender}
                    onChange={(e) => setProfileData({ ...profileData, gender: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{translations.dob}</label>
                <input
                  type="date"
                  value={profileData.dob}
                  onChange={(e) => setProfileData({ ...profileData, dob: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t bg-white px-4 py-3 sticky bottom-0">
              <button
                onClick={handleProfileUpdate}
                className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                {translations.saveChanges}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
