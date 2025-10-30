# 🌐 Language Translation Setup Guide

## **Option 1: Google Cloud Translation API (Recommended)**

### **Step 1: Get API Key**
1. Go to: https://console.cloud.google.com/
2. Create new project or select existing
3. Enable "Cloud Translation API"
4. Go to "APIs & Services" → "Credentials"
5. Click "Create Credentials" → "API Key"
6. Copy your API key

### **Step 2: Add to .env file**
```env
# Frontend .env (create in root directory: d:\kpr 3\.env)
VITE_GOOGLE_TRANSLATE_API_KEY=your_api_key_here

# Backend .env (if you want server-side translation)
GOOGLE_TRANSLATE_API_KEY=your_api_key_here
```

### **Pricing:**
- **FREE tier:** 500,000 characters/month
- After: $20 per 1 million characters
- Perfect for your app!

---

## **Option 2: LibreTranslate (FREE, Self-hosted)**
- Completely free, no API key needed
- Uses public instance: https://libretranslate.com/
- Quality: Good for most languages
- No setup required!

---

## **Option 3: Google Translate Widget (Easiest, FREE)**
- No API key needed
- Uses Google's free widget
- Limited customization
- Quick implementation

---

## **I've Implemented:**
✅ **Hybrid approach:**
- Try Google Cloud API first (if you provide key)
- Fallback to LibreTranslate (free, no key)
- Cache translations in localStorage
- Offline support with cached translations

## **To Use:**
1. **With API key:** Add `VITE_GOOGLE_TRANSLATE_API_KEY` to `.env`
2. **Without API key:** Works automatically with LibreTranslate (free)

## **Supported Languages:**
- English 🇬🇧
- Spanish 🇪🇸
- French 🇫🇷
- German 🇩🇪
- Hindi 🇮🇳
- Chinese 🇨🇳
- Japanese 🇯🇵
- Arabic 🇸🇦
- Portuguese 🇵🇹
- Russian 🇷🇺

---

## **How to Get Google API Key (Detailed):**

### **Step-by-Step:**
1. **Visit:** https://console.cloud.google.com/
2. **Sign in** with Google account
3. **Create Project:**
   - Click "Select Project" dropdown (top)
   - Click "New Project"
   - Name: "AI Radiologist"
   - Click "Create"
4. **Enable Translation API:**
   - Go to "APIs & Services" → "Library"
   - Search: "Cloud Translation API"
   - Click on it → Click "Enable"
5. **Create API Key:**
   - Go to "APIs & Services" → "Credentials"
   - Click "+ CREATE CREDENTIALS"
   - Select "API Key"
   - Copy the generated key
6. **Restrict Key (Optional but recommended):**
   - Click "Edit API Key"
   - Under "API restrictions" → Select "Restrict key"
   - Choose "Cloud Translation API"
   - Save

### **Add to Project:**
Create `.env` file in `d:\kpr 3\` (root directory):
```env
VITE_GOOGLE_TRANSLATE_API_KEY=AIzaSyC-xxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## **Testing:**
1. Start app: `npm run dev`
2. Go to Settings → Click "Language"
3. Select any language
4. App translates automatically!
5. Check console for translation logs

---

## **Current Status:**
✅ Translation service created
✅ Settings page updated with working translation
✅ Fallback to free API if no key
✅ LocalStorage caching for speed
✅ All UI elements will translate

**Ready to test!** 🚀
