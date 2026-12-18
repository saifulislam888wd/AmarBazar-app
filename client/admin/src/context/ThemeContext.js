import { createContext, useContext, useEffect, useRef, useState } from 'react';

const THEME_STORAGE_KEY = 'amarBazarTheme';
const ThemeContext = createContext();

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

  return <ThemeContext.Provider value={{ isDark, toggleTheme: () => setIsDark((value) => !value) }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
