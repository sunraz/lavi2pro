
import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface BreadcrumbItem {
    label: string;
    path: string;
}

interface BreadcrumbsProps {
    items: BreadcrumbItem[];
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
    const { language } = useI18n();
    const Separator = language === 'he' ? ChevronLeftIcon : ChevronRightIcon;

    return (
        <nav className="flex items-center text-sm text-gray-400" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 rtl:space-x-reverse md:space-x-2">
                {items.map((item, index) => (
                    <li key={index} className="inline-flex items-center">
                        {index > 0 && <Separator className="w-4 h-4 mx-1" />}
                        {index < items.length - 1 ? (
                            <Link to={item.path} className="hover:text-amber-400 transition-colors">
                                {item.label}
                            </Link>
                        ) : (
                            <span className="font-medium text-white">{item.label}</span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
};

export default Breadcrumbs;
