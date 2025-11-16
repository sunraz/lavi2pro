
import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';
import { translations } from '../constants/translations';
import type { Language } from '../types';

interface I18nContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: keyof typeof translations.en) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [language, setLanguage] = useState<Language>('he');

    const handleSetLanguage = (lang: Language) => {
        setLanguage(lang);
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    };

    const t = useCallback((key: keyof typeof translations.en) => {
        return translations[language][key] || translations.en[key];
    }, [language]);

    return (
        <I18nContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
            {children}
        </I18nContext.Provider>
    );
};

export const useI18n = () => {
    const context = useContext(I18nContext);
    if (context === undefined) {
        throw new Error('useI18n must be used within an I18nProvider');
    }
    return context;
};
