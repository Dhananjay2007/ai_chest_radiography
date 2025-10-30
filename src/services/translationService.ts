// Translation Service with pre-translated dictionaries + API fallback
import { getTranslation } from './translationDictionary';

const CACHE_KEY = 'translationCache';

class TranslationService {
  private cache: Map<string, string>;
  private googleApiKey: string | null;

  constructor() {
    this.cache = new Map();
    this.googleApiKey = import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY || null;
    this.loadCache();
  }

  private loadCache() {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        this.cache = new Map(Object.entries(parsed));
      }
    } catch (error) {
      console.error('Error loading translation cache:', error);
    }
  }

  private saveCache() {
    try {
      const obj = Object.fromEntries(this.cache);
      localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
    } catch (error) {
      console.error('Error saving translation cache:', error);
    }
  }

  private getCacheKey(text: string, targetLang: string): string {
    return `${text}|${targetLang}`;
  }

  /**
   * Translate text using Google Cloud Translation API
   */
  private async translateWithGoogle(text: string, targetLang: string): Promise<string> {
    if (!this.googleApiKey) {
      throw new Error('Google API key not configured');
    }

    const url = `https://translation.googleapis.com/language/translate/v2?key=${this.googleApiKey}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: text,
        target: targetLang,
        format: 'text'
      })
    });

    if (!response.ok) {
      throw new Error(`Google Translate API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data.translations[0].translatedText;
  }

  /**
   * Translate text using LibreTranslate (Free, no API key)
   */
  private async translateWithLibre(text: string, targetLang: string): Promise<string> {
    const url = 'https://libretranslate.com/translate';
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: text,
        source: 'en',
        target: targetLang,
        format: 'text'
      })
    });

    if (!response.ok) {
      throw new Error(`LibreTranslate API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.translatedText;
  }

  /**
   * Main translation method with fallbacks
   * Priority: Dictionary → Cache → Google API → Return Original
   */
  async translate(text: string, targetLang: string): Promise<string> {
    // Return original if English
    if (targetLang === 'en' || !text) {
      return text;
    }

    // PRIORITY 1: Check pre-translated dictionary (instant, no API calls!)
    const dictionaryTranslation = getTranslation(text, targetLang);
    if (dictionaryTranslation !== text) {
      // Found in dictionary!
      return dictionaryTranslation;
    }

    // PRIORITY 2: Check cache
    const cacheKey = this.getCacheKey(text, targetLang);
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    // PRIORITY 3: Try API (only for texts not in dictionary)
    try {
      let translated: string;

      // Try Google API if available
      if (this.googleApiKey) {
        try {
          translated = await this.translateWithGoogle(text, targetLang);
          console.log('✅ Translated with Google API');
        } catch (googleError) {
          console.warn('Google API failed, returning original text:', googleError);
          return text; // Return original instead of failing
        }
      } else {
        // No API available, return original text
        console.log('ℹ️ No translation API configured, using dictionary only');
        return text;
      }

      // Cache the result
      this.cache.set(cacheKey, translated);
      this.saveCache();

      return translated;
    } catch (error) {
      console.error('Translation error:', error);
      // Return original text as fallback
      return text;
    }
  }

  /**
   * Batch translate multiple texts
   */
  async translateBatch(texts: string[], targetLang: string): Promise<string[]> {
    if (targetLang === 'en') {
      return texts;
    }

    const promises = texts.map(text => this.translate(text, targetLang));
    return Promise.all(promises);
  }

  /**
   * Clear translation cache
   */
  clearCache() {
    this.cache.clear();
    localStorage.removeItem(CACHE_KEY);
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      hasGoogleKey: !!this.googleApiKey,
      provider: this.googleApiKey ? 'Google Cloud Translation (API)' : 'Pre-translated Dictionary (Instant)'
    };
  }

  /**
   * Get all translations for a page at once (instant from dictionary)
   */
  getPageTranslations(keys: string[], targetLang: string): Record<string, string> {
    const result: Record<string, string> = {};
    keys.forEach(key => {
      result[key] = getTranslation(key, targetLang);
    });
    return result;
  }
}

// Language code mapping
export const LANGUAGE_CODES: { [key: string]: string } = {
  'English': 'en',
  'Spanish': 'es',
  'French': 'fr',
  'German': 'de',
  'Hindi': 'hi',
  'Chinese': 'zh',
  'Japanese': 'ja',
  'Arabic': 'ar',
  'Portuguese': 'pt',
  'Russian': 'ru'
};

// Export singleton instance
export const translationService = new TranslationService();

// Helper hook for React components
export const useTranslation = () => {
  const translate = async (text: string, targetLanguage: string) => {
    const langCode = LANGUAGE_CODES[targetLanguage] || 'en';
    return translationService.translate(text, langCode);
  };

  const translateBatch = async (texts: string[], targetLanguage: string) => {
    const langCode = LANGUAGE_CODES[targetLanguage] || 'en';
    return translationService.translateBatch(texts, langCode);
  };

  return { translate, translateBatch };
};

export default translationService;
