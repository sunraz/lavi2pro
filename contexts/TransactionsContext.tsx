import React, { createContext, useState, useContext, ReactNode, useCallback, useEffect } from 'react';
import { Transaction, LocationCoords } from '../types';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './AuthContext';

interface TransactionsContextType {
    transactions: Transaction[];
    addTransaction: (data: Omit<Transaction, 'id' | 'date' | 'location' | 'deviceInfo' | 'user_id'>, location: LocationCoords | null) => Promise<void>;
    clearTransactions: () => Promise<void>;
    updateTransactionCategory: (transactionId: string, newCategoryId: string) => Promise<void>;
    handleCategoryDeletion: (deletedCategoryId: string, otherCategoryId: string, dryRun?: boolean) => Promise<Transaction[]>;
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const TransactionsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const { user } = useAuth();

    const fetchTransactions = useCallback(async () => {
        if (!user) return;
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('user_id', user.id);
        
        if (error) {
            console.error('Error fetching transactions:', error);
        } else {
            setTransactions(data || []);
        }
    }, [user]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    const addTransaction = useCallback(async (
        data: Omit<Transaction, 'id' | 'date' | 'location' | 'deviceInfo' | 'user_id'>,
        location: LocationCoords | null
    ) => {
        if (!user) throw new Error("User not logged in");
        
        const newTransactionData = {
            ...data,
            date: new Date().toISOString(),
            location: location || undefined,
            deviceInfo: navigator.userAgent,
            user_id: user.id
        };

        const { data: insertedData, error } = await supabase
            .from('transactions')
            .insert(newTransactionData)
            .select()
            .single();

        if (error) {
            console.error('Error adding transaction:', error);
        } else if (insertedData) {
            setTransactions(prev => [insertedData as Transaction, ...prev]);
        }
    }, [user]);

    const clearTransactions = useCallback(async () => {
        if (!user) return;

        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('user_id', user.id);

        if (error) {
            console.error("Error clearing transactions:", error);
        } else {
            setTransactions([]);
        }
    }, [user]);

    const updateTransactionCategory = useCallback(async (transactionId: string, newCategoryId: string) => {
        const { data, error } = await supabase
            .from('transactions')
            .update({ categoryId: newCategoryId })
            .eq('id', transactionId)
            .select()
            .single();

        if (error) {
            console.error("Error updating transaction:", error);
        } else if (data) {
            setTransactions(prev =>
                prev.map(t => (t.id === transactionId ? (data as Transaction) : t))
            );
        }
    }, []);

    const handleCategoryDeletion = useCallback(async (deletedCategoryId: string, otherCategoryId: string, dryRun: boolean = false): Promise<Transaction[]> => {
        if (!user) return [];

        const { data: associatedTransactions, error: fetchError } = await supabase
            .from('transactions')
            .select('id')
            .eq('user_id', user.id)
            .eq('categoryId', deletedCategoryId);
        
        if (fetchError) {
            console.error("Error finding associated transactions:", fetchError);
            return [];
        }

        if (dryRun) {
            return (associatedTransactions as Transaction[]) || [];
        }

        if (associatedTransactions && associatedTransactions.length > 0) {
            const { error: updateError } = await supabase
                .from('transactions')
                .update({ categoryId: otherCategoryId })
                .eq('user_id', user.id)
                .eq('categoryId', deletedCategoryId);

            if (updateError) {
                console.error("Error reassigning transactions:", updateError);
            } else {
                fetchTransactions(); // Re-fetch to get updated state
            }
        }
        return (associatedTransactions as Transaction[]) || [];

    }, [user, fetchTransactions]);

    const value = { transactions, addTransaction, clearTransactions, updateTransactionCategory, handleCategoryDeletion };

    return (
        <TransactionsContext.Provider value={value}>
            {children}
        </TransactionsContext.Provider>
    );
};

export const useTransactions = () => {
    const context = useContext(TransactionsContext);
    if (context === undefined) {
        throw new Error('useTransactions must be used within a TransactionsProvider');
    }
    return context;
};