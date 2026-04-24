// src/components/Charts.js
// All chart components in one file.
// Uses Recharts library which renders SVG charts.

import React from 'react';
import {
    BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';

// Custom tooltip that appears when you hover over chart elements
const CustomTooltip = ({ active, payload, label, prefix = '₹' }) => {
    if (active && payload && payload.length) {
        return (
            <div style={{
                background: '#1a1a2e',
                border: 'none',
                borderRadius: 8,
                padding: '10px 14px',
                color: '#fff',
                fontSize: 13
            }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
                {payload.map((entry, i) => (
                    <div key={i} style={{ color: entry.color }}>
                        {entry.name}: {prefix}{parseFloat(entry.value).toLocaleString('en-IN')}
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

// Bar chart showing revenue per store
export function StoreRevenueChart({ data, loading }) {
    if (loading) return <div style={styles.placeholder}>Loading chart...</div>;
    if (!data || data.length === 0) return <div style={styles.placeholder}>No data</div>;

    const COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626'];

    return (
        <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Revenue by Store</h3>
            <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                        dataKey="store_id"
                        tick={{ fontSize: 12 }}
                        tickFormatter={(v) => v.replace('STORE_', 'S')}
                    />
                    <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => `₹${(v/1000).toFixed(0)}K`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]}>
                        {data.map((entry, index) => (
                            <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

// Line chart showing daily revenue trend
export function DailyTrendChart({ data, loading }) {
    if (loading) return <div style={styles.placeholder}>Loading chart...</div>;
    if (!data || data.length === 0) return <div style={styles.placeholder}>No data</div>;

    // Format date for display on X axis: "2024-10-15" → "Oct 15"
    const formattedData = data.map(row => ({
        ...row,
        displayDate: new Date(row.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        daily_revenue: parseFloat(row.daily_revenue),
        daily_units: parseInt(row.daily_units)
    }));

    return (
        <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Daily Revenue Trend</h3>
            <ResponsiveContainer width="100%" height={260}>
                <LineChart data={formattedData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="displayDate" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}K`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                        type="monotone"
                        dataKey="daily_revenue"
                        name="Revenue"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#4f46e5' }}
                        activeDot={{ r: 6 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

// Table showing top 10 products
export function TopProductsTable({ data, loading }) {
    if (loading) return <div style={styles.placeholder}>Loading...</div>;
    if (!data || data.length === 0) return <div style={styles.placeholder}>No data</div>;

    return (
        <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Top Products</h3>
            <table style={styles.table}>
                <thead>
                    <tr>
                        <th style={styles.th}>#</th>
                        <th style={styles.th}>Product</th>
                        <th style={styles.th}>Category</th>
                        <th style={{ ...styles.th, textAlign: 'right' }}>Revenue</th>
                        <th style={{ ...styles.th, textAlign: 'right' }}>Units</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((row, i) => (
                        <tr key={i} style={i % 2 === 0 ? styles.rowEven : styles.rowOdd}>
                            <td style={styles.td}>
                                <span style={{ ...styles.rank, background: i === 0 ? '#fbbf24' : i === 1 ? '#9ca3af' : i === 2 ? '#cd7f32' : '#e5e7eb' }}>
                                    {i + 1}
                                </span>
                            </td>
                            <td style={styles.td}>{row.product_name}</td>
                            <td style={{ ...styles.td, color: '#6b7280' }}>{row.category}</td>
                            <td style={{ ...styles.td, textAlign: 'right', fontWeight: 700, color: '#4f46e5' }}>
                                ₹{parseFloat(row.revenue).toLocaleString('en-IN')}
                            </td>
                            <td style={{ ...styles.td, textAlign: 'right' }}>{parseInt(row.units).toLocaleString()}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

const styles = {
    chartCard: {
        background: '#fff',
        borderRadius: 10,
        padding: '20px 24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        marginBottom: 24
    },
    chartTitle: {
        margin: '0 0 16px',
        fontSize: 16,
        fontWeight: 700,
        color: '#1a1a2e'
    },
    placeholder: {
        background: '#f9fafb',
        borderRadius: 10,
        padding: 40,
        textAlign: 'center',
        color: '#9ca3af',
        marginBottom: 24,
        border: '1px dashed #e5e7eb'
    },
    table: { width: '100%', borderCollapse: 'collapse' },
    th: {
        padding: '10px 12px',
        fontSize: 11,
        fontWeight: 700,
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        borderBottom: '2px solid #f3f4f6',
        textAlign: 'left'
    },
    td: { padding: '10px 12px', fontSize: 13, color: '#374151' },
    rowEven: { background: '#fff' },
    rowOdd: { background: '#f9fafb' },
    rank: {
        display: 'inline-flex',
        width: 22,
        height: 22,
        borderRadius: '50%',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 11,
        fontWeight: 800
    }
};