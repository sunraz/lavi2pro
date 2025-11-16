import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { I18nProvider } from './contexts/I18nContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { TransactionsProvider } from './contexts/TransactionsContext';
import { CategoryProvider } from './contexts/CategoryContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import Report from './components/Report';
import { useTheme } from './contexts/ThemeContext';
import { useI18n } from './contexts/I18nContext';

const AppRoutes: React.FC = () => {
    const { session, loading } = useAuth();
    const { themeConfig } = useTheme();
    const { t } = useI18n();

    if (loading) {
        return (
            <div className={`min-h-screen flex items-center justify-center ${themeConfig.bg} ${themeConfig.text}`}>
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-amber-400"></div>
                <p className="ml-4">{t('loading')}</p>
            </div>
        );
    }

    const isAuthenticated = !!session;

    return (
        <Routes>
            <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
            <Route path="/" element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} />
            <Route path="/settings" element={isAuthenticated ? <Settings /> : <Navigate to="/login" />} />
            <Route path="/report/:type" element={isAuthenticated ? <Report /> : <Navigate to="/login" />} />
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};

const App: React.FC = () => {
    return (
        <I18nProvider>
            <ThemeProvider>
                <AuthProvider>
                    <CategoryProvider>
                        <TransactionsProvider>
                            <HashRouter>
                                <AppRoutes />
                            </HashRouter>
                        </TransactionsProvider>
                    </CategoryProvider>
                </AuthProvider>
            </ThemeProvider>
        </I18nProvider>
    );
};

export default App;