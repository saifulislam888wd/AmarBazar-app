import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/apiService';

const LANGUAGE_STORAGE_KEY = 'amarBazarLanguage';
const LanguageContext = createContext();
const ignoredTags = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'OPTION']);
const bengaliCharacters = /[\u0980-\u09FF]/;
const latinCharacters = /[A-Za-z]/;

const getSavedLanguage = () => {
  if (typeof window === 'undefined') return null;
  const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return savedLanguage === 'en' || savedLanguage === 'bn' ? savedLanguage : null;
};

const getTranslatableTextNodes = (root, language, translatedValues) => {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement;
      const text = node.nodeValue?.trim();
      const previousTranslation = translatedValues.get(node);
      if (!text || !parent || ignoredTags.has(parent.tagName) || parent.closest('[data-no-translate]')) return NodeFilter.FILTER_REJECT;
      if (previousTranslation?.language === language && previousTranslation.value === node.nodeValue) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
};

const translateText = async (text, language) => {
  const response = await api.post('/translate', { text, language });
  return response.data.translation || text;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => getSavedLanguage() || 'en');
  const [hasLanguageSelection, setHasLanguageSelection] = useState(() => getSavedLanguage() !== null);
  const [isTranslatorReady, setIsTranslatorReady] = useState(false);
  const translatedValues = useRef(new WeakMap());
  const activeLanguage = useRef(language);
  const translationUnavailable = useRef(false);

  const translateNodes = async (nodes, targetLanguage) => {
    if (translationUnavailable.current) return;
    let nextIndex = 0;
    const worker = async () => {
      while (nextIndex < nodes.length && !translationUnavailable.current) {
        const node = nodes[nextIndex];
        nextIndex += 1;
        const source = node.nodeValue;
        const trimmedSource = source?.trim();
        if (!trimmedSource || activeLanguage.current !== targetLanguage) continue;
        if (targetLanguage === 'bn' && bengaliCharacters.test(trimmedSource) && !latinCharacters.test(trimmedSource)) continue;
        if (targetLanguage === 'en' && !bengaliCharacters.test(trimmedSource)) continue;

        try {
          const translated = await translateText(trimmedSource, targetLanguage);
          if (activeLanguage.current !== targetLanguage || !node.isConnected) continue;
          const leadingWhitespace = source.match(/^\s*/)?.[0] || '';
          const trailingWhitespace = source.match(/\s*$/)?.[0] || '';
          const value = `${leadingWhitespace}${translated}${trailingWhitespace}`;
          node.nodeValue = value;
          translatedValues.current.set(node, { language: targetLanguage, value });
        } catch (error) {
          if (activeLanguage.current === targetLanguage && !translationUnavailable.current) {
            translationUnavailable.current = true;
            console.warn('Automatic translation is unavailable; showing original text.', error);
          }
        }
      }
    };

    await Promise.all(Array.from({ length: 4 }, worker));
  };

  useEffect(() => {
    activeLanguage.current = language;
    translationUnavailable.current = false;
    if (!hasLanguageSelection) {
      setIsTranslatorReady(true);
      return;
    }

    const translatePage = (root = document.body) => {
      const nodes = getTranslatableTextNodes(root, language, translatedValues.current);
      if (nodes.length) translateNodes(nodes, language);
    };

    const initialTimer = window.setTimeout(() => {
      setIsTranslatorReady(true);
      translatePage();
    }, 0);

    let mutationTimer;
    const observer = new MutationObserver((mutations) => {
      const roots = mutations
        .filter((mutation) => mutation.type === 'childList')
        .flatMap((mutation) => [...mutation.addedNodes])
        .filter((node) => node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE);
      if (!roots.length) return;

      window.clearTimeout(mutationTimer);
      mutationTimer = window.setTimeout(() => {
        roots.forEach((root) => translatePage(root.nodeType === Node.TEXT_NODE ? root.parentElement : root));
      }, 80);
    });

    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(mutationTimer);
      observer.disconnect();
    };
  }, [language, hasLanguageSelection]);

  const setLanguage = (nextLanguage) => {
    if (nextLanguage !== 'en' && nextLanguage !== 'bn') return;
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    translatedValues.current = new WeakMap();
    activeLanguage.current = nextLanguage;
    setHasLanguageSelection(true);
    setLanguageState(nextLanguage);
  };

  const value = useMemo(() => ({ language, setLanguage, isTranslatorReady }), [language, isTranslatorReady]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
};
