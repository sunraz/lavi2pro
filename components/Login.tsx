import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';

const GoogleIcon = () => (
    <svg className="w-5 h-5 me-2" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 18 19">
        <path fillRule="evenodd" d="M8.842 18.083a8.8 8.8 0 0 1-8.65-8.948 8.841 8.841 0 0 1 8.8-8.652h.153a8.464 8.464 0 0 1 5.7 2.257l-2.193 2.038A5.27 5.27 0 0 0 9.09 3.4a5.882 5.882 0 0 0-.2 11.76h.124a5.091 5.091 0 0 0 5.248-4.057L14.3 11H9V8h8.34c.066.543.095 1.09.088 1.636-.086 5.053-3.558 8.447-8.452 8.447Z" clipRule="evenodd"/>
    </svg>
);

const AppleIcon = () => (
    <svg className="w-5 h-5 me-2" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
        <path d="M10.016 4.31a3.52 3.52 0 0 0-3.322 3.322c0 .87.332 1.659.89 2.256.558.6 1.347.89 2.256.89.87 0 1.659-.332 2.256-.89.558-.598.89-1.386.89-2.256A3.415 3.415 0 0 0 12.3 4.868a3.34 3.34 0 0 0-2.284-.558Z"/>
        <path d="M10.016 1.085A8.915 8.915 0 1 0 18.93 10a8.926 8.926 0 0 0-8.915-8.915Zm3.322 13.111a5.6 5.6 0 0 1-3.322 1.016c-1.386 0-2.625-.558-3.576-1.574a4.99 4.99 0 0 1-1.574-3.576c0-1.386.558-2.625 1.574-3.576a4.99 4.99 0 0 1 3.576-1.574c1.386 0 2.625.558 3.576 1.574a4.99 4.99 0 0 1 1.574 3.576c0 1.386-.558 2.625-1.574 3.576Z"/>
    </svg>
);


const Login: React.FC = () => {
    const { login } = useAuth();
    const { t } = useI18n();
    const { themeConfig } = useTheme();

    return (
        <div className={`min-h-screen flex items-center justify-center ${themeConfig.bg} ${themeConfig.text} p-4 transition-colors duration-500`}>
            <div className={`w-full max-w-sm ${themeConfig.card} rounded-2xl shadow-2xl p-8`}>
                <div className="text-center mb-8">
                    <h1 className={`text-4xl font-bold ${themeConfig.accent} drop-shadow-lg`}>{t('appName')}</h1>
                    <p className="text-gray-400 mt-2">{t('welcome')}</p>
                </div>
                <div className="space-y-4">
                    <button onClick={() => login('google')} className="w-full inline-flex items-center justify-center text-white bg-[#4285F4] hover:bg-[#4285F4]/90 focus:ring-4 focus:outline-none focus:ring-[#4285F4]/50 font-medium rounded-lg text-sm px-5 py-2.5 text-center transition-all duration-300">
                        <GoogleIcon />
                        {t('signInWithGoogle')}
                    </button>
                     <button onClick={() => login('apple')} className="w-full inline-flex items-center justify-center text-white bg-[#050708] hover:bg-[#050708]/90 focus:ring-4 focus:outline-none focus:ring-[#050708]/50 font-medium rounded-lg text-sm px-5 py-2.5 text-center transition-all duration-300">
                        <AppleIcon />
                        {t('signInWithApple')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;