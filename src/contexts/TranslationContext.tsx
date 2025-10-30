import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { translationService, LANGUAGE_CODES } from '../services/translationService';

interface TranslationContextType {
  currentLanguage: string;
  translate: (text: string) => Promise<string>;
  translateSync: (text: string) => string;
  isTranslating: boolean;
  changeLanguage: (language: string) => void;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

export const TranslationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState('English');
  const isTranslating = false;
  const [translationCache, setTranslationCache] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    // Load saved language
    const savedLanguage = localStorage.getItem('appLanguage');
    if (savedLanguage) {
      setCurrentLanguage(savedLanguage);
    }
  }, []);

  const translate = async (text: string): Promise<string> => {
    if (currentLanguage === 'English' || !text) {
      return text;
    }

    // Check local cache first
    const cacheKey = `${text}|${currentLanguage}`;
    if (translationCache.has(cacheKey)) {
      return translationCache.get(cacheKey)!;
    }

    const langCode = LANGUAGE_CODES[currentLanguage] || 'en';
    const translated = await translationService.translate(text, langCode);
    
    // Update local cache
    const newCache = new Map(translationCache);
    newCache.set(cacheKey, translated);
    setTranslationCache(newCache);
    
    return translated;
  };

  const translateSync = (text: string): string => {
    if (currentLanguage === 'English' || !text) {
      return text;
    }

    const cacheKey = `${text}|${currentLanguage}`;
    return translationCache.get(cacheKey) || text;
  };

  const changeLanguage = (language: string) => {
    setCurrentLanguage(language);
    localStorage.setItem('appLanguage', language);
    setTranslationCache(new Map()); // Clear cache when changing language
  };

  return (
    <TranslationContext.Provider
      value={{
        currentLanguage,
        translate,
        translateSync,
        isTranslating,
        changeLanguage,
      }}
    >
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within TranslationProvider');
  }
  return context;
};
