import React, { useState, useEffect, useRef } from 'react';
import { Transaction } from '../types';
import { useTransactions } from '../contexts/TransactionsContext';
import { useCategories } from '../contexts/CategoryContext';
import { useI18n } from '../contexts/I18nContext';

interface EditableCategoryCellProps {
    transaction: Transaction;
}

const EditableCategoryCell: React.FC<EditableCategoryCellProps> = ({ transaction }) => {
    const [isEditing, setIsEditing] = useState(false);
    const { categories, addCategory } = useCategories();
    const { updateTransactionCategory } = useTransactions();
    const { t } = useI18n();
    const wrapperRef = useRef<HTMLDivElement>(null);

    const currentCategory = categories.find(c => c.id === transaction.categoryId);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsEditing(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [wrapperRef]);

    const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newCategoryId = e.target.value;
        if (newCategoryId === '___CREATE_NEW___') {
            const newCategoryName = prompt(t('newCategory'));
            if (newCategoryName && newCategoryName.trim()) {
                const newCategory = addCategory(newCategoryName.trim());
                updateTransactionCategory(transaction.id, newCategory.id);
            }
        } else {
            updateTransactionCategory(transaction.id, newCategoryId);
        }
        setIsEditing(false);
    };

    if (isEditing) {
        return (
            <div ref={wrapperRef}>
                <select
                    value={transaction.categoryId}
                    onChange={handleCategoryChange}
                    className="bg-gray-800 border border-gray-600 rounded-lg p-1 text-white text-sm focus:ring-amber-500 focus:border-amber-500"
                    autoFocus
                >
                    <option value="___CREATE_NEW___">{t('createCategory')}...</option>
                    {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                </select>
            </div>
        );
    }

    return (
        <button
            onClick={() => setIsEditing(true)}
            className="w-full text-left p-1 rounded-md hover:bg-gray-600 transition-colors"
        >
            {currentCategory ? currentCategory.name : transaction.categoryId}
        </button>
    );
};

export default EditableCategoryCell;
