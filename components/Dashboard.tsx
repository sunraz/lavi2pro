import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTransactions } from '../contexts/TransactionsContext';
import { useCategories } from '../contexts/CategoryContext';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { TransactionType } from '../types';
import PieChartComponent from './PieChart';
import AddTransactionModal from './AddTransactionModal';
import ManageCategoriesModal from './ManageCategoriesModal';
import Breadcrumbs from './Breadcrumbs';
import { formatCurrency } from '../lib/utils';
import { SettingsIcon, PlusIcon, ChevronDownIcon } from './icons';

const Dashboard: React.FC = () => {
    const navigate = useNavigate();
    const { transactions } = useTransactions();
    const { categories } = useCategories();
    const { t } = useI18n();
    const { themeConfig } = useTheme();
    const [view, setView] = useState<TransactionType>(TransactionType.EXPENSE);
    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [isReportMenuOpen, setIsReportMenuOpen] = useState(false);

    const filteredData = useMemo(() => transactions.filter(t => t.type === view), [transactions, view]);

    const totalAmount = useMemo(() => filteredData.reduce((sum, t) => sum + t.amount, 0), [filteredData]);

    const chartData = useMemo(() => {
        // Create a map of sums from transactions for efficient lookup.
        const sums = new Map<string, number>();
        filteredData.forEach(transaction => {
            sums.set(transaction.categoryId, (sums.get(transaction.categoryId) || 0) + transaction.amount);
        });

        // Map over the *full* category list to build chart data.
        // This ensures every category is considered, even those with a sum of 0,
        // so they appear in the legend immediately after creation.
        return categories.map(category => ({
            name: category.name,
            value: sums.get(category.id) || 0,
        }));
    }, [filteredData, categories]);


    const handleNavigateToReport = (type: 'income' | 'expense' | 'full') => {
        navigate(`/report/${type}`);
        setIsReportMenuOpen(false);
    };

    const breadcrumbItems = [{ label: t('main'), path: '/' }];

    return (
        <div className={`min-h-screen ${themeConfig.bg} ${themeConfig.text} transition-colors duration-500`}>
            <div className="container mx-auto p-4 md:p-6">
                <header className="flex justify-between items-center mb-6">
                    <Breadcrumbs items={breadcrumbItems} />
                    <button onClick={() => navigate('/settings')} className="p-2 rounded-full hover:bg-gray-700 transition-colors">
                        <SettingsIcon className="w-6 h-6" />
                    </button>
                </header>
                
                <main>
                    <div className="flex justify-center mb-6">
                        <div className="relative inline-flex rounded-full bg-gray-700 p-1">
                            <button onClick={() => setView(TransactionType.EXPENSE)} className={`px-6 py-2 text-sm font-semibold rounded-full transition-all duration-300 ${view === TransactionType.EXPENSE ? 'bg-red-500 text-white' : 'text-gray-300'}`}>
                                {t('expenses')}
                            </button>
                            <button onClick={() => setView(TransactionType.INCOME)} className={`px-6 py-2 text-sm font-semibold rounded-full transition-all duration-300 ${view === TransactionType.INCOME ? 'bg-green-500 text-white' : 'text-gray-300'}`}>
                                {t('income')}
                            </button>
                        </div>
                    </div>

                    <div className={`p-4 sm:p-8 ${themeConfig.card} rounded-2xl shadow-2xl relative`}>
                        <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                             <div className="flex items-center gap-4">
                                <button
                                    onClick={() => setIsTransactionModalOpen(true)}
                                    className={`w-12 h-12 ${themeConfig.primary} rounded-full flex items-center justify-center text-white shadow-lg transform hover:scale-110 transition-transform duration-300`}
                                    aria-label={t('addTransaction')}
                                >
                                    <PlusIcon className="w-7 h-7" />
                                </button>
                                <div>
                                    <h2 className="text-xl font-bold">{t('categoryDistribution')}</h2>
                                    <p className="text-gray-400 text-3xl font-light">{formatCurrency(totalAmount, 'ILS', 'he-IL')}</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setIsCategoryModalOpen(true)} className="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg transition-colors text-sm font-medium">
                                    {t('categories')}
                                </button>
                                <div className="relative">
                                    <button onClick={() => setIsReportMenuOpen(!isReportMenuOpen)} className="flex items-center space-x-2 rtl:space-x-reverse bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg transition-colors text-sm font-medium">
                                        <span>{t('reports')}</span>
                                        <ChevronDownIcon className={`w-4 h-4 transition-transform ${isReportMenuOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isReportMenuOpen && (
                                        <div className="absolute top-full right-0 mt-2 w-48 bg-gray-700 rounded-lg shadow-xl z-10">
                                            <a onClick={() => handleNavigateToReport('income')} className="block px-4 py-2 text-sm text-gray-200 hover:bg-gray-600 cursor-pointer">{t('incomeReport')}</a>
                                            <a onClick={() => handleNavigateToReport('expense')} className="block px-4 py-2 text-sm text-gray-200 hover:bg-gray-600 cursor-pointer">{t('expenseReport')}</a>
                                            <a onClick={() => handleNavigateToReport('full')} className="block px-4 py-2 text-sm text-gray-200 hover:bg-gray-600 cursor-pointer">{t('fullReport')}</a>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="h-72 md:h-96">
                            {totalAmount > 0 ? (
                                <PieChartComponent data={chartData.filter(d => d.value > 0)} type={view} />
                            ) : (
                                <div className="flex items-center justify-center h-full text-gray-500">{t('noData')}</div>
                            )}
                        </div>
                    </div>
                </main>
            </div>

            {isTransactionModalOpen && <AddTransactionModal onClose={() => setIsTransactionModalOpen(false)} />}
            {isCategoryModalOpen && <ManageCategoriesModal onClose={() => setIsCategoryModalOpen(false)} viewType={view}/>}
        </div>
    );
};

export default Dashboard;