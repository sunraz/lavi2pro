import { Transaction } from '../types';

export const formatCurrency = (amount: number, currency: string, locale: string = 'en-US') => {
    try {
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2
        }).format(amount);
    } catch (e) {
        // Fallback for unknown currency codes
        return `${amount.toFixed(2)} ${currency}`;
    }
};

export const exportToCSV = (data: any[], filename: string) => {
    const header = "ID,Type,Date,Time,Amount,Currency,Description,Category,Supplier/Source,Device,Latitude,Longitude\n";
    const rows = data.map(t => {
        const transactionDate = new Date(t.date);
        return [
            t.id,
            t.type,
            transactionDate.toLocaleDateString('he-IL'),
            transactionDate.toLocaleTimeString('he-IL'),
            t.amount,
            t.currency,
            `"${(t.description || '').replace(/"/g, '""')}"`,
            `"${(t.category || '').replace(/"/g, '""')}"`,
            `"${(t.supplier || t.source || '').replace(/"/g, '""')}"`,
            `"${(t.deviceInfo || '').replace(/"/g, '""')}"`,
            t.location?.latitude || '',
            t.location?.longitude || ''
        ].join(',');
    }).join('\n');

    const csvContent = "\uFEFF" + header + rows; // Add BOM for Excel compatibility with Hebrew
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};