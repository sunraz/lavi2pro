import React from 'react';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { useTransactions } from '../contexts/TransactionsContext';
import { useCategories } from '../contexts/CategoryContext';
import { useAuth } from '../contexts/AuthContext';
import { Theme } from '../types';
import Breadcrumbs from './Breadcrumbs';


const Settings: React.FC = () => {
    const { t } = useI18n();
    const { theme, setTheme, themeConfig } = useTheme();
    const { clearTransactions } = useTransactions();
    const { clearCategories } = useCategories();
    const