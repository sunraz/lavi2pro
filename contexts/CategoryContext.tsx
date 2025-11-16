import React, { createContext, useState, useContext, ReactNode, useCallback, useEffect } from 'react';
import { Category } from '../types';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './AuthContext';

const defaultCategories: Omit<Category, 'id' | 'user_id'>[] = [
    { name: 'מצרכים' },
    { name: 'תחבורה' },
    { name: 'בילויים' },
    { name: 'דיור' },
    { name: 'בריאות' },
    { name: 'משכורת' },
    { name: 'פרילנס' },
    { name: 'השקעות' },
    { name: 'אחר' },
];

interface CategoryContextType {
    categories: Category[];
    addCategory: (name: string) => Promise<Category>;
    clearCategories: () => Promise<void>;
    deleteCategory: (id: string) => Promise<void>;
    editCategory: (id: string, newName: string) => Promise<void>;
    getOtherCategory: () => Category | undefined;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [categories, setCategories] = useState<Category[]>([]);
    const { user } = useAuth();

    const fetchCategories = useCallback(async (userId: string) => {
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .eq('user_id', userId);

        if (error) {
            console.error("Error fetching categories:", error);
            return [];
        }
        
        if (data && data.length === 0) {
            // First time user, create default categories
            const categoriesToInsert = defaultCategories.map(cat => ({ ...cat, user_id: userId }));
            const { data: newCategories, error: insertError } = await supabase
                .from('categories')
                .insert(categoriesToInsert)
                .select();
            
            if (insertError) {
                console.error("Error creating default categories:", insertError);
                return [];
            }
            return newCategories || [];
        }
        return data || [];
    }, []);

    useEffect(() => {
        if (user) {
            fetchCategories(user.id).then(setCategories);
        } else {
            setCategories([]); // Clear categories on logout
        }
    }, [user, fetchCategories]);

    const getOtherCategory = useCallback((): Category | undefined => {
        return categories.find(c => c.name.toLowerCase() === 'אחר' || c.name.toLowerCase() === 'other');
    }, [categories]);

    const addCategory = useCallback(async (name: string): Promise<Category> => {
        if (!user) throw new Error("User not logged in");
        
        const existingCategory = categories.find(c => c.name.toLowerCase() === name.toLowerCase());
        if (existingCategory) {
            return existingCategory;
        }

        const { data, error } = await supabase
            .from('categories')
            .insert({ name, user_id: user.id })
            .select()
            .single();

        if (error) {
            console.error("Error adding category:", error);
            throw error;
        }

        const newCategory = data as Category;
        setCategories(prev => [...prev, newCategory]);
        return newCategory;
    }, [user, categories]);

    const deleteCategory = useCallback(async (id: string) => {
        const otherCategory = getOtherCategory();
        if (id === otherCategory?.id) {
            console.warn("Cannot delete the default 'Other' category.");
            return;
        }

        const { error } = await supabase.from('categories').delete().eq('id', id);
        if (error) {
            console.error("Error deleting category:", error);
        } else {
            setCategories(prev => prev.filter(c => c.id !== id));
        }
    }, [getOtherCategory]);

    const editCategory = useCallback(async (id: string, newName: string) => {
        const otherCategory = getOtherCategory();
        if (id === otherCategory?.id) {
             console.warn("Cannot edit the default 'Other' category.");
            return;
        }
        
        const { data, error } = await supabase
            .from('categories')
            .update({ name: newName })
            .eq('id', id)
            .select()
            .single();

        if (error) {
            console.error("Error editing category:", error);
        } else if (data) {
            setCategories(prev => 
                prev.map(c => (c.id === id ? (data as Category) : c))
            );
        }
    }, [getOtherCategory]);


    const clearCategories = useCallback(async () => {
       if (!user) return;
        const { error } = await supabase.from('categories').delete().eq('user_id', user.id);
        if(error) {
            console.error("Error clearing categories:", error);
        } else {
            // Re-create default categories after clearing
            fetchCategories(user.id).then(setCategories);
        }
    }, [user, fetchCategories]);

    const value = { categories, addCategory, clearCategories, deleteCategory, editCategory, getOtherCategory };

    return (
        <CategoryContext.Provider value={value}>
            {children}
        </CategoryContext.Provider>
    );
};

export const useCategories = () => {
    const context = useContext(CategoryContext);
    if (context === undefined) {
        throw new Error('useCategories must be used within a CategoryProvider');
    }
    return context;
};