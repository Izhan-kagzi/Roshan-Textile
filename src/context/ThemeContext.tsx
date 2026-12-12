import React, { createContext, useContext, useEffect } from 'react';

export type ThemeId = 'modern-noir';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  subtitle: string;
  description: string;
  palette: {
    bg: string;
    card: string;
    text: string;
    accent: string;
    border: string;
  };
}

export const MODERN_NOIR_THEME: ThemeOption = {
  id: 'modern-noir',
  name: 'Modern Noir',
  subtitle: 'Minimalist Architectural Luxury',
  description:
    'Crisp gallery white surfaces, high-contrast obsidian typography, hairline cool grey borders. Modern Parisian aesthetic inspired by The Row and Celine.',
  palette: {
    bg: '#FFFFFF',
    card: '#FAFAFA',
    text: '#09090B',
    accent: '#09090B',
    border: '#E4E4E7',
  },
};

interface ThemeContextType {
  currentTheme: ThemeId;
  activeThemeOption: ThemeOption;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'modern-noir');
    document.documentElement.classList.remove('dark');
    document.body.setAttribute('data-theme', 'modern-noir');
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        currentTheme: 'modern-noir',
        activeThemeOption: MODERN_NOIR_THEME,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
