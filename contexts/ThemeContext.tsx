
import React, { createContext, useState, useContext, ReactNode, useMemo } from 'react';
import type { Theme } from '../types';

interface ThemeConfig {
    bg: string;
    card: string;
    text: string;
    primary: string;
    accent: string;
}

const themes: Record<Theme, ThemeConfig> = {
    dark: {
        bg: 'bg-gray-900',
        card: 'bg-gray-800',
        text: 'text-gray-100',
        primary: 'bg-teal-600',
        accent: 'text-amber-400',
    },
    light: {
        bg: 'bg-gray-100',
        card: 'bg-white',
        text: 'text-gray-800',
        primary: 'bg-teal-500',
        accent: 'text-amber-600',
    },
    emerald: {
        bg: 'bg-emerald-900',
        card: 'bg-emerald-800',
        text: 'text-white',
        primary: 'bg-yellow-400',
        accent: 'text-yellow-300',
    },
};

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    themeConfig: ThemeConfig;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [theme, setTheme] = useState<Theme>('dark');

    const themeConfig = useMemo(() => themes[theme], [theme]);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, themeConfig }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
