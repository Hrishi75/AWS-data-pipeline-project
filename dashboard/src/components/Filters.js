// src/components/Filters.js
// Date and store filter controls at the top of the dashboard.

import React from 'react';

const MONTHS = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' },
    { value: 3, label: 'March' }, { value: 4, label: 'April' },
    { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' },
    { value: 9, label: 'September' }, { value: 10, label: 'October' },
    { value: 11, label: 'November' }, { value: 12, label: 'December' }
];

const YEARS = [2024, 2025];
const STORES = ['All Stores', 'STORE_001', 'STORE_002', 'STORE_003', 'STORE_004', 'STORE_005'];

function Filters({ year, month, storeId, onChange, loading }) {
    return (
        <div style={styles.container}>
            <div style={styles.label}>📅 Filter by:</div>

            <select
                value={year}
                onChange={(e) => onChange({ year: parseInt(e.target.value), month, storeId })}
                style={styles.select}
                disabled={loading}
            >
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>

            <select
                value={month}
                onChange={(e) => onChange({ year, month: parseInt(e.target.value), storeId })}
                style={styles.select}
                disabled={loading}
            >
                {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>

            <select
                value={storeId || 'All Stores'}
                onChange={(e) => onChange({ year, month, storeId: e.target.value === 'All Stores' ? null : e.target.value })}
                style={styles.select}
                disabled={loading}
            >
                {STORES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            {loading && <div style={styles.loadingDot}>Loading...</div>}
        </div>
    );
}

const styles = {
    container: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        background: '#fff',
        padding: '14px 20px',
        borderRadius: 10,
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        marginBottom: 24,
        flexWrap: 'wrap'
    },
    label: { fontSize: 13, fontWeight: 600, color: '#6b7280' },
    select: {
        padding: '8px 12px',
        borderRadius: 8,
        border: '1.5px solid #e5e7eb',
        fontSize: 14,
        color: '#374151',
        outline: 'none',
        cursor: 'pointer'
    },
    loadingDot: { fontSize: 12, color: '#9ca3af', marginLeft: 8 }
};

export default Filters;