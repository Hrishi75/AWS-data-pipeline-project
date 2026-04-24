// src/components/KPICards.js
// Shows the 4 most important numbers at the top of the dashboard.

import React from 'react';

function KPICard({ title, value, icon, color, subtitle }) {
    return (
        <div style={{ ...styles.card, borderTop: `3px solid ${color}` }}>
            <div style={styles.cardHeader}>
                <span style={styles.icon}>{icon}</span>
                <span style={{ ...styles.label, color: color }}>{title}</span>
            </div>
            <div style={styles.value}>{value}</div>
            {subtitle && <div style={styles.subtitle}>{subtitle}</div>}
        </div>
    );
}

function KPICards({ data, loading }) {
    if (loading) {
        return (
            <div style={styles.grid}>
                {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{ ...styles.card, background: '#f3f4f6', height: 100 }} />
                ))}
            </div>
        );
    }

    if (!data) return null;

    // Format large numbers nicely
    const formatCurrency = (val) => {
        const num = parseFloat(val) || 0;
        if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
        if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
        return `₹${num.toFixed(0)}`;
    };

    const formatNumber = (val) => {
        const num = parseInt(val) || 0;
        if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
        return num.toString();
    };

    return (
        <div style={styles.grid}>
            <KPICard
                title="Total Revenue"
                value={formatCurrency(data.total_revenue)}
                icon="💰"
                color="#4f46e5"
                subtitle="This month"
            />
            <KPICard
                title="Units Sold"
                value={formatNumber(data.total_units)}
                icon="📦"
                color="#0891b2"
                subtitle="Total items"
            />
            <KPICard
                title="Transactions"
                value={formatNumber(data.total_transactions)}
                icon="🧾"
                color="#059669"
                subtitle="Total bills"
            />
            <KPICard
                title="Active Stores"
                value={data.active_stores || 0}
                icon="🏪"
                color="#d97706"
                subtitle="Reporting stores"
            />
        </div>
    );
}

const styles = {
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16,
        marginBottom: 24
    },
    card: {
        background: '#fff',
        borderRadius: 10,
        padding: '16px 20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
    },
    cardHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10
    },
    icon: { fontSize: 20 },
    label: { fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' },
    value: { fontSize: 28, fontWeight: 800, color: '#1a1a2e', lineHeight: 1 },
    subtitle: { fontSize: 12, color: '#9ca3af', marginTop: 6 }
};

export default KPICards;