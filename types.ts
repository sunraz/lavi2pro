export enum TransactionType {
    EXPENSE = 'expense',
    INCOME = 'income',
}

export interface Category {
    id: string;
    name: string;
    user_id: string;
}

export interface Transaction {
    id: string;
    type: TransactionType;
    amount: number;
    currency: string;
    description: string;
    categoryId: string;
    supplier?: string;
    source?: string;
    date: string;
    location?: {
        latitude: number;
        longitude: number;
    };
    deviceInfo?: string;
    user_id: string;
}

export type Language = 'en' | 'he';

export type Theme = 'dark' | 'light' | 'emerald';

export interface LocationCoords {
    latitude: number;
    longitude: number;
}