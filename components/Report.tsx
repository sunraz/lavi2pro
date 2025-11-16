import React, { useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useTransactions } from '../contexts/TransactionsContext';
import { useCategories } from '../contexts/CategoryContext';
import { TransactionType, Transaction } from '../types';
import { formatCurrency, exportToCSV } from '../lib/utils';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import Breadcrumbs from './Breadcrumbs';
import { DownloadIcon, ChevronDownIcon, ArrowUpRightIcon } from './icons';
import EditableCategoryCell from './EditableCategoryCell';

// Helper function to get date strings in YYYY-MM-DD format
const getISODate = (date: Date) => date.toISOString().split('T')[0];

const Report: React.FC = () => {
    const { type } = useParams<{ type: 'income' | 'expense' | 'full' }>();
    const { transactions } = useTransactions();
    const { categories } = useCategories();
    const { t } = useI18n();
    const { themeConfig } = useTheme();

    const [isDownloadOpen, setIsDownloadOpen] = useState(false);

    const [startDate, setStartDate] = useState<string>(() => {
        const today = new Date();
        return getISODate(new Date(today.getFullYear(), today.getMonth(), 1));
    });
    const [endDate, setEndDate] = useState<string>(() => getISODate(new Date()));

    const filteredTransactions = useMemo(() => {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        return transactions
            .filter(tr => {
                const trDate = new Date(tr.date);
                const typeMatch = type === 'full' || tr.type === type;
                const dateMatch = trDate >= start && trDate <= end;
                return typeMatch && dateMatch;
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions, type, startDate, endDate]);

    const getCategoryName = (categoryId: string) => {
        return categories.find(c => c.id === categoryId)?.name || categoryId;
    };

    const breadcrumbItems = [
        { label: t('main'), path: '/' },
        { label: t('report'), path: `/report/${type}` }
    ];

    const handleDownloadCSV = () => {
        const dataToExport = filteredTransactions.map(tr => ({
            ...tr,
            category: getCategoryName(tr.categoryId),
        }));
        exportToCSV(dataToExport, `finvoice_${type}_report_${startDate}_to_${endDate}.csv`);
        setIsDownloadOpen(false);
    };
    
    const reportTypeTranslations: Record<string, string> = {
        income: t('incomeReport'),
        expense: t('expenseReport'),
        full: t('fullReport'),
    };

    return (
        <div className={`min-h-screen ${themeConfig.bg} ${themeConfig.text} transition-colors duration-500`}>
            <div className="container mx-auto p-4 md:p-6">
                <header className="mb-6">
                    <Breadcrumbs items={breadcrumbItems} />
                </header>
                <main>
                    <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                        <h1 className="text-3xl font-bold">{reportTypeTranslations[type!] || t('report')}</h1>
                        <div className="relative">
                            <button onClick={() => setIsDownloadOpen(!isDownloadOpen)} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg inline-flex items-center transition-colors">
                                <DownloadIcon className="w-5 h-5 me-2" />
                                <span>{t('download')}</span>
                                <ChevronDownIcon className={`w-4 h-4 ms-2 transition-transform ${isDownloadOpen ? 'rotate-180' : ''}`} />
                            </button>
                            {isDownloadOpen && (
                                <div className="absolute top-full right-0 mt-2 w-48 bg-gray-700 rounded-lg shadow-xl z-10">
                                    <a onClick={handleDownloadCSV} className="block px-4 py-2 text-sm text-gray-200 hover:bg-gray-600 cursor-pointer">{t('downloadCSV')}</a>
                                    <a className="block px-4 py-2 text-sm text-gray-500 cursor-not-allowed">{t('downloadPDF')} {t('soon')}</a>
                                    <a className="block px-4 py-2 text-sm text-gray-500 cursor-not-allowed">{t('downloadExcel')} {t('soon')}</a>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <div className={`p-4 mb-6 ${themeConfig.card} rounded-lg flex flex-col md:flex-row gap-4 items-center`}>
                        <div className="flex items-center gap-2">
                            <label htmlFor="startDate" className="font-semibold">{t('from')}</label>
                            <input 
                                type="date" 
                                id="startDate" 
                                value={startDate}
                                onChange={e => setStartDate(e.target.value)}
                                className="bg-gray-700 border border-gray-600 rounded-lg p-2 text-white"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                             <label htmlFor="endDate" className="font-semibold">{t('to')}</label>
                             <input 
                                type="date" 
                                id="endDate" 
                                value={endDate}
                                onChange={e => setEndDate(e.target.value)}
                                className="bg-gray-700 border border-gray-600 rounded-lg p-2 text-white"
                            />
                        </div>
                    </div>

                    <div className={`${themeConfig.card} rounded-lg overflow-hidden shadow-lg`}>
                        <div className="overflow-x-auto">
                            {filteredTransactions.length > 0 ? (
                                <table className="w-full text-sm text-left rtl:text-right text-gray-300">
                                    <thead className="text-xs text-gray-200 uppercase bg-gray-700">
                                        <tr>
                                            <th scope="col" className="px-6 py-3">{t('date')}</th>
                                            <th scope="col" className="px-6 py-3">{t('time')}</th>
                                            <th scope="col" className="px-6 py-3">{t('description')}</th>
                                            <th scope="col" className="px-6 py-3">{t('amount')}</th>
                                            <th scope="col" className="px-6 py-3">{t('category')}</th>
                                            <th scope="col" className="px-6 py-3">{t('supplierSource')}</th>
                                            <th scope="col" className="px-6 py-3">{t('location')}</th>
                                            <th scope="col" className="px-6 py-3">{t('device')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredTransactions.map(tr => (
                                            <tr key={tr.id} className="border-b border-gray-700 hover:bg-gray-700/50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">{new Date(tr.date).toLocaleDateString('he-IL')}</td>
                                                <td className="px-6 py-4">{new Date(tr.date).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</td>
                                                <td className="px-6 py-4">{tr.description}</td>
                                                <td className={`px-6 py-4 font-medium whitespace-nowrap ${tr.type === TransactionType.INCOME ? 'text-green-400' : 'text-red-400'}`}>
                                                    {formatCurrency(tr.amount, tr.currency, 'he-IL')}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <EditableCategoryCell transaction={tr} />
                                                </td>
                                                <td className="px-6 py-4">{tr.supplier || tr.source}</td>
                                                <td className="px-6 py-4">
                                                    {tr.location && (
                                                        <a 
                                                          href={`https://www.google.com/maps?q=${tr.location.latitude},${tr.location.longitude}`} 
                                                          target="_blank" 
                                                          rel="noopener noreferrer"
                                                          className="inline-flex items-center text-amber-400 hover:text-amber-300"
                                                        >
                                                            {t('viewOnMap')}
                                                            <ArrowUpRightIcon className="w-4 h-4 ms-1"/>
                                                        </a>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-xs text-gray-400 truncate max-w-xs">{tr.deviceInfo}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="p-8 text-center text-gray-500">{t('noData')}</div>
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Report;