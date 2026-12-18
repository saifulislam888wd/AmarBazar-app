import { createContext, useContext, useEffect, useRef, useState } from 'react';

const THEME_STORAGE_KEY = 'amarBazarTheme';
const BACKGROUND_STORAGE_KEY = 'amarBazarBackgroundImage';
const BACKGROUND_PROPERTY = '--customer-background-image';
const ThemeContext = createContext();

const setBackgroundProperty = (value) => {
  const imageUrl = value?.trim();
  if (!imageUrl) {
    document.documentElement.style.removeProperty(BACKGROUND_PROPERTY);
    return;
  }

  try {
    const url = new URL(imageUrl, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return;
    document.documentElement.style.setProperty(BACKGROUND_PROPERTY, `url("${url.href}")`);
  } catch {
    // Ignore invalid image URLs and keep the currently displayed background.
  }
};

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(false);
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!isInitialized.current) {
      isInitialized.current = true;
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const shouldUseDarkTheme = savedTheme === 'dark';
      document.documentElement.classList.toggle('dark', shouldUseDarkTheme);
      if (shouldUseDarkTheme !== isDark) {
        setIsDark(shouldUseDarkTheme);
        return;
      }
    }

    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    setBackgroundProperty(localStorage.getItem(BACKGROUND_STORAGE_KEY));
    const syncBackground = (event) => {
      if (event.key === BACKGROUND_STORAGE_KEY) setBackgroundProperty(event.newValue);
    };
    window.addEventListener('storage', syncBackground);
    return () => window.removeEventListener('storage', syncBackground);
  }, []);

  const setBackgroundImage = (url) => {
    const imageUrl = url?.trim() || '';
    if (imageUrl) {
      try {
        const parsedUrl = new URL(imageUrl, window.location.origin);
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) return;
      } catch {
        return;
      }
      localStorage.setItem(BACKGROUND_STORAGE_KEY, imageUrl);
    } else {
      localStorage.removeItem(BACKGROUND_STORAGE_KEY);
    }
    setBackgroundProperty(imageUrl);
  };

  return <ThemeContext.Provider value={{ isDark, toggleTheme: () => setIsDark((value) => !value), setBackgroundImage }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
