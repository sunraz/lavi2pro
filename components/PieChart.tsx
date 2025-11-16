import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TransactionType } from '../types';

const COLORS_EXPENSE = ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6', '#8b5cf6'];
const COLORS_INCOME = ['#22c55e', '#16a34a', '#15803d', '#14b8a6', '#0d9488'];

interface PieChartProps {
    data: { name: string; value: number }[];
    type: TransactionType;
}

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-gray-800 p-2 border border-gray-600 rounded-lg text-white">
                <p className="label">{`${payload[0].name} : ${payload[0].value.toFixed(2)}`}</p>
            </div>
        );
    }
    return null;
};

const PieChartComponent: React.FC<PieChartProps> = ({ data, type }) => {
    const colors = type === TransactionType.EXPENSE ? COLORS_EXPENSE : COLORS_INCOME;
    
    return (
        <ResponsiveContainer width="100%" height="100%">
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius="80%"
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                    ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(value) => value} />
            </PieChart>
        </ResponsiveContainer>
    );
};

export default PieChartComponent;