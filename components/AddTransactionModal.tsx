
import React, { useState, useEffect, useRef } from 'react';
import { TransactionType, LocationCoords } from '../types';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { useCategories } from '../contexts/CategoryContext';
import { useTransactions } from '../contexts/TransactionsContext';
import { parseTransactionText } from '../services/geminiService';
import { ArrowUpRightIcon, ArrowDownLeftIcon, CheckCircleIcon, XCircleIcon, MicIcon, PlusIcon } from './icons';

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

interface ParsedData {
    amount: number;
    currency: string;
    description: string;
    categoryName: string;
    supplier?: string;
    source?: string;
    type: TransactionType;
}

type ModalStage = 'selecting' | 'input' | 'processing' | 'success' | 'error' | 'confirmCreateCategory' | 'categoryCorrection';


interface AddTransactionModalProps {
    onClose: () => void;
}

const AddTransactionModal: React.FC<AddTransactionModalProps> = ({ onClose }) => {
    const [stage, setStage] = useState<ModalStage>('selecting');
    const [type, setType] = useState<TransactionType | null>(null);
    const [inputText, setInputText] = useState('');
    const [newCategoryName, setNewCategoryName] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [location, setLocation] = useState<LocationCoords | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTarget, setRecordingTarget] = useState<'main' | 'category' | null>(null);
    const [pendingTransaction, setPendingTransaction] = useState<ParsedData | null>(null);

    const recognitionRef = useRef<SpeechRecognition | null>(null);
    const { t, language } = useI18n();
    const { themeConfig } = useTheme();
    const { categories, addCategory } = useCategories();
    const { addTransaction } = useTransactions();

    useEffect(() => {
        navigator.geolocation.getCurrentPosition(
            (position) => setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
            (error) => console.warn("Could not get geolocation:", error)
        );
    }, []);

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

    const handleMicClick = (target: 'main' | 'category') => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        if (isRecording) {
            recognition.stop();
            return;
        }

        recognition.lang = language === 'he' ? 'he-IL' : 'en-US';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
            setIsRecording(true);
            setRecordingTarget(target);
        };
        
        recognition.onresult = (event) => {
            const transcript = Array.from(event.results).map(result => result[0].transcript).join('');
            if (target === 'main') {
                setInputText(transcript);
            } else if (target === 'category') {
                setNewCategoryName(transcript);
            }
        };
        
        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            if (event.error !== 'no-speech') { // Don't reset on no-speech timeout
                setIsRecording(false);
                setRecordingTarget(null);
            }
        };
        
        recognition.onend = () => {
            setIsRecording(false);
            setRecordingTarget(null);
        };

        if (target === 'main') setInputText('');
        if (target === 'category') setNewCategoryName('');
        recognition.start();
    };

    const handleTypeSelect = (selectedType: TransactionType) => {
        setType(selectedType);
        setStage('input');
    };

    const finishTransaction = (data: ParsedData, categoryId: string) => {
        const { categoryName, ...restOfData } = data;
        addTransaction({ ...restOfData, categoryId }, location);
        setStage('success');
        setTimeout(onClose, 2000);
    };

    const handleSubmit = async () => {
        if (!inputText.trim() || !type) return;
        if (isRecording) recognitionRef.current?.stop();
        setStage('processing');
        try {
            const parsedData = await parseTransactionText(inputText, type, categories);
            const existingCategory = categories.find(c => c.name.toLowerCase() === parsedData.categoryName.toLowerCase());

            if (existingCategory) {
                finishTransaction(parsedData, existingCategory.id);
            } else {
                setPendingTransaction(parsedData);
                setStage('confirmCreateCategory');
            }
        } catch (err: any) {
            setErrorMessage(err.message || t('error'));
            setStage('error');
        }
    };

    const handleCreateCategory = () => {
        if (!pendingTransaction) return;
        const newCategory = addCategory(pendingTransaction.categoryName);
        finishTransaction(pendingTransaction, newCategory.id);
    };
    
    const handleCreateCorrectionCategory = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!pendingTransaction || !newCategoryName.trim()) return;
        const newCategory = addCategory(newCategoryName.trim());
        finishTransaction(pendingTransaction, newCategory.id);
    };

    const handleSelectExistingCategory = (categoryId: string) => {
        if (!pendingTransaction) return;
        if (categoryId) {
            finishTransaction(pendingTransaction, categoryId);
        }
    };

    const renderContent = () => {
        switch (stage) {
            case 'selecting': return ( <> <h2 className="text-2xl font-bold text-center mb-6">{t('addTransaction')}</h2> <div className="grid grid-cols-2 gap-4"> <button onClick={() => handleTypeSelect(TransactionType.INCOME)} className="flex flex-col items-center justify-center p-6 bg-green-500/20 text-green-300 rounded-lg hover:bg-green-500/40 transition-colors"> <ArrowUpRightIcon className="w-8 h-8 mb-2" /> <span className="font-semibold">{t('addIncome')}</span> </button> <button onClick={() => handleTypeSelect(TransactionType.EXPENSE)} className="flex flex-col items-center justify-center p-6 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/40 transition-colors"> <ArrowDownLeftIcon className="w-8 h-8 mb-2" /> <span className="font-semibold">{t('addExpense')}</span> </button> </div> </> );
            case 'input': return ( <> <h2 className="text-2xl font-bold text-center mb-4">{type === TransactionType.INCOME ? t('addIncome') : t('addExpense')}</h2> <p className="text-center text-gray-400 mb-6 h-6"> {isRecording && recordingTarget === 'main' ? t('speakNow') : t('recordInstruction')} </p> <div className="text-center mb-6"> <button onClick={() => handleMicClick('main')} disabled={!recognitionRef.current} className={`w-24 h-24 ${(isRecording && recordingTarget === 'main') ? 'bg-red-600 animate-pulse' : 'bg-amber-500'} rounded-full mx-auto flex items-center justify-center cursor-pointer transition-colors duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed`}> <MicIcon className="w-12 h-12 text-white" /> </button> </div> <div> <label htmlFor="transaction-text" className="block text-sm font-medium text-gray-300 mb-2">{t('enterTextPrompt')}</label> <textarea id="transaction-text" rows={3} value={inputText} onChange={(e) => setInputText(e.target.value)} className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2 focus:ring-amber-500 focus:border-amber-500" placeholder={type === TransactionType.EXPENSE ? t('templateExpense') : t('templateIncome')} /> </div> <button onClick={handleSubmit} className={`w-full mt-6 ${themeConfig.primary} text-white font-bold py-3 rounded-lg hover:opacity-90 transition-opacity`}> {t('submit')} </button> </> );
            case 'confirmCreateCategory': return ( <div className="text-center p-4"> <p className="text-lg mb-2">{t('categoryNotFound').replace('{categoryName}', pendingTransaction?.categoryName || '')}</p> <p className="text-gray-400 mb-6">{t('confirmCreateCategory')}</p> <div className="flex justify-center gap-4"> <button onClick={() => setStage('categoryCorrection')} className="bg-gray-600 px-4 py-2 rounded-lg">{t('noSelect')}</button> <button onClick={handleCreateCategory} className={`${themeConfig.primary} text-white px-4 py-2 rounded-lg`}>{t('yesCreate')}</button> </div> </div> );
            case 'categoryCorrection': return ( <div className="p-2"> <h3 className="text-lg font-bold text-center mb-4">{t('selectCategory')}</h3> <form onSubmit={handleCreateCorrectionCategory} className="mb-4"> <label htmlFor="new-category-name" className="block text-sm font-medium text-gray-300 mb-2">{t('newCategory')}</label> <div className="flex gap-2"> <input id="new-category-name" type="text" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2 focus:ring-amber-500 focus:border-amber-500" placeholder={isRecording && recordingTarget === 'category' ? t('speakNow') : ''} /> <button type="button" onClick={() => handleMicClick('category')} className={`p-2 ${(isRecording && recordingTarget === 'category') ? 'bg-red-600 animate-pulse' : 'bg-amber-500'} rounded-lg flex items-center justify-center cursor-pointer transition-colors duration-300`}><MicIcon className="w-6 h-6 text-white" /></button> <button type="submit" className={`p-2 ${themeConfig.primary} text-white rounded-lg flex items-center justify-center`}><PlusIcon className="w-6 h-6" /></button> </div> </form> <div className="my-4 text-center text-sm text-gray-500 uppercase">OR</div> <div className="max-h-48 overflow-y-auto space-y-2 pr-1"> {categories.map(c => <button key={c.id} onClick={() => handleSelectExistingCategory(c.id)} className="w-full text-left p-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">{c.name}</button>)} </div> </div> );
            case 'processing': return <div className="text-center p-8"><div className="animate-spin rounded-full h-16 w-16 border-b-2 border-amber-400 mx-auto"></div><p className="mt-4">{t('processing')}</p></div>;
            case 'success': return <div className="text-center p-8"><CheckCircleIcon className="w-20 h-20 text-green-500 mx-auto" /><p className="mt-4 text-xl font-semibold">{t('success')}</p></div>;
            case 'error': return ( <div className="text-center p-8"> <XCircleIcon className="w-20 h-20 text-red-500 mx-auto" /> <p className="mt-4 text-xl font-semibold">{errorMessage}</p> <button onClick={() => setStage('input')} className="mt-4 bg-gray-600 px-4 py-2 rounded-lg">Try Again</button> </div> );
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className={`${themeConfig.card} rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in-up`} onClick={(e) => e.stopPropagation()}>
                {stage !== 'selecting' && stage !== 'success' && (
                  <button onClick={onClose} className="absolute top-3 right-3 rtl:right-auto rtl:left-3 text-gray-500 hover:text-white">
                    <XCircleIcon className="w-6 h-6" />
                  </button>
                )}
                {renderContent()}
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

export default AddTransactionModal;
