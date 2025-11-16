
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { useCategories } from '../contexts/CategoryContext';
import { useTransactions } from '../contexts/TransactionsContext';
import { TransactionType, Category } from '../types';
import { XCircleIcon, MicIcon, PlusIcon, TrashIcon } from './icons';
import { formatCurrency } from '../lib/utils';


interface SpeechRecognition {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onstart: () => void;
    onresult: (event: any) => void;
    onerror: (event: any) => void;
    onend: () => void;
    start: () => void;
    stop: () => void;
}

declare global {
    interface Window {
        SpeechRecognition: new () => SpeechRecognition;
        webkitSpeechRecognition: new () => SpeechRecognition;
    }
}


interface ManageCategoriesModalProps {
    onClose: () => void;
    viewType: TransactionType;
}

const ManageCategoriesModal: React.FC<ManageCategoriesModalProps> = ({ onClose, viewType }) => {
    const { t, language } = useI18n();
    const { themeConfig } = useTheme();
    const { categories, addCategory, deleteCategory, getOtherCategory } = useCategories();
    const { transactions, handleCategoryDeletion } = useTransactions();
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const recognitionRef = useRef<SpeechRecognition | null>(null);

    // FIX: Initialize speech recognition only once on component mount to prevent race conditions.
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
             console.warn("Speech recognition is not supported by this browser.");
             return;
        }
        recognitionRef.current = new SpeechRecognition();
        
        const recognition = recognitionRef.current;
        return () => {
            recognition.onend = null; // Prevent onend from firing during unmount
            recognition.stop();
        };
    }, []);


    const categoryTotals = useMemo(() => {
        const totals = new Map<string, { sum: number, count: number }>();
        transactions
            .filter(t => t.type === viewType)
            .forEach(t => {
                const current = totals.get(t.categoryId) || { sum: 0, count: 0 };
                totals.set(t.categoryId, { sum: current.sum + t.amount, count: current.count + 1 });
            });
        return totals;
    }, [transactions, viewType]);

    const handleMicClick = () => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        if (isRecording) {
            recognition.stop();
            return;
        }

        recognition.lang = language === 'he' ? 'he-IL' : 'en-US';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            setIsRecording(true);
        };
        
        recognition.onresult = (event) => {
            setNewCategoryName(event.results[0][0].transcript);
        };
        
        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
             if (event.error !== 'no-speech') {
                setIsRecording(false);
            }
        };
        
        recognition.onend = () => {
            setIsRecording(false);
        };

        setNewCategoryName('');
        recognition.start();
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (newCategoryName.trim()) {
            addCategory(newCategoryName.trim());
            setNewCategoryName('');
        }
    };

    const handleDelete = (category: Category) => {
        const otherCategory = getOtherCategory();
        if (!otherCategory || category.id === otherCategory.id) return;
        
        const associatedTransactions = handleCategoryDeletion(category.id, true);
        const confirmMessage = t('deleteCategoryConfirmation')
            .replace('{categoryName}', category.name)
            .replace('{count}', associatedTransactions.length.toString());

        if (window.confirm(confirmMessage)) {
            handleCategoryDeletion(category.id);
            deleteCategory(category.id);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className={`${themeConfig.card} rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in-up flex flex-col`} style={{ maxHeight: '80vh' }} onClick={(e) => e.stopPropagation()}>
                <header className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold">{t('manageCategories')}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-white">
                        <XCircleIcon className="w-6 h-6" />
                    </button>
                </header>

                <form onSubmit={handleSubmit} className="mb-4">
                    <label htmlFor="category-name" className="block text-sm font-medium text-gray-300 mb-2">{t('newCategory')}</label>
                    <div className="flex gap-2">
                        <input
                            id="category-name"
                            type="text"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2 focus:ring-amber-500 focus:border-amber-500"
                            placeholder={isRecording ? t('speakNow') : t('categoryName')}
                        />
                        <button
                            type="button"
                            onClick={handleMicClick}
                            disabled={!recognitionRef.current}
                            className={`p-2 ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-amber-500'} rounded-lg flex items-center justify-center cursor-pointer transition-colors duration-300 disabled:bg-gray-500`}
                        >
                            <MicIcon className="w-6 h-6 text-white" />
                        </button>                         <button type="submit" className={`p-2 ${themeConfig.primary} text-white rounded-lg flex items-center justify-center hover:opacity-90 transition-opacity`}>
                            <PlusIcon className="w-6 h-6"/>
                        </button>
                    </div>
                </form>

                <div className="flex-grow overflow-y-auto pr-2">
                    <ul className="space-y-2">
                        {categories.map(cat => {
                            const total = categoryTotals.get(cat.id);
                            return (
                                <li key={cat.id} className="flex justify-between items-center p-3 bg-gray-700 rounded-lg">
                                    <div>
                                        <p className="font-semibold">{cat.name}</p>
                                        {total && total.count > 0 && (
                                            <p className={`text-sm ${viewType === TransactionType.INCOME ? 'text-green-400' : 'text-red-400'}`}>
                                                {formatCurrency(total.sum, 'ILS', 'he-IL')}
                                            </p>
                                        )}
                                    </div>
                                    {cat.id !== getOtherCategory()?.id && (
                                        <button onClick={() => handleDelete(cat)} className="text-gray-400 hover:text-red-500 p-2 rounded-full">
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>

            </div>
            
            <style>{`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.3s ease-out forwards;
                }
            `}</style>
        </div>
    );
};

export default ManageCategoriesModal;
