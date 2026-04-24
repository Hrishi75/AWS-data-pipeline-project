// src/App.js
// The root component. Holds all state and orchestrates everything.

import React, { useState, useEffect, useCallback } from 'react';
import UploadSection from './components/UploadSection';
import PipelineStatus from './components/PipelineStatus';
import KPICards from './components/KPICards';
import Filters from './components/Filters';
import { StoreRevenueChart, DailyTrendChart, TopProductsTable } from './components/Charts';
import { getDashboardData } from './services/api';

function App() {
    // Filter state — what the user has selected
    const now = new Date();
    const [filters, setFilters] = useState({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        storeId: null
    });

    // Dashboard data from Athena
    const [dashData, setDashData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [dataError, setDataError] = useState('');

    // Pipeline state
    const [jobRunId, setJobRunId] = useState(null);

    // Fetch dashboard data from Athena via Lambda
    const fetchData = useCallback(async () => {
        setLoading(true);
        setDataError('');
        try {
            const result = await getDashboardData(filters.year, filters.month, filters.storeId);
            setDashData(result);
        } catch (err) {
            setDataError('Failed to load dashboard data. Check that your ETL pipeline has run successfully.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    // Fetch data when filters change
    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Called when a pipeline run starts
    const handlePipelineStarted = (id) => {
        setJobRunId(id);
    };

    // Called when a pipeline run completes successfully
    const handlePipelineComplete = () => {
        setTimeout(() => {
            fetchData(); // Refresh dashboard after a short delay
        }, 3000);
    };

    return (
        <div style={styles.app}>
            {/* Header */}
            <div style={styles.header}>
                <div style={styles.headerContent}>
                    <div>
                        <h1 style={styles.title}>📊 Sales Analytics Dashboard</h1>
                        <p style={styles.subtitle}>Powered by AWS S3 + Glue + Athena</p>
                    </div>
                    <div style={styles.headerRight}>
                        <div style={styles.badge}>🟢 Pipeline Ready</div>
                    </div>
                </div>
            </div>

            {/* Main content */}
            <div style={styles.content}>

                {/* Upload section */}
                <UploadSection onPipelineStarted={handlePipelineStarted} />

                {/* Pipeline status (only shows when a pipeline is running) */}
                {jobRunId && (
                    <PipelineStatus
                        jobRunId={jobRunId}
                        onComplete={handlePipelineComplete}
                    />
                )}

                {/* Error message */}
                {dataError && (
                    <div style={styles.errorBanner}>
                        ⚠️ {dataError}
                        <button onClick={fetchData} style={styles.retryBtn}>Retry</button>
                    </div>
                )}

                {/* Filters */}
                <Filters
                    year={filters.year}
                    month={filters.month}
                    storeId={filters.storeId}
                    onChange={setFilters}
                    loading={loading}
                />

                {/* KPI Cards */}
                <KPICards data={dashData?.kpi} loading={loading} />

                {/* Charts grid */}
                <div style={styles.chartsGrid}>
                    <StoreRevenueChart data={dashData?.byStore} loading={loading} />
                    <DailyTrendChart data={dashData?.dailyTrend} loading={loading} />
                </div>

                {/* Products table */}
                <TopProductsTable data={dashData?.topProducts} loading={loading} />
            </div>
        </div>
    );
}

const styles = {
    app: {
        minHeight: '100vh',
        background: '#f1f5f9',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    },
    header: {
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        padding: '20px 0',
        marginBottom: 0
    },
    headerContent: {
        maxWidth: 1100,
        margin: '0 auto',
        padding: '0 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    title: {
        margin: 0,
        fontSize: 24,
        fontWeight: 800,
        color: '#fff'
    },
    subtitle: {
        margin: '4px 0 0',
        fontSize: 13,
        color: 'rgba(255,255,255,0.6)'
    },
    headerRight: {},
    badge: {
        background: 'rgba(16,185,129,0.2)',
        border: '1px solid rgba(16,185,129,0.4)',
        borderRadius: 20,
        padding: '6px 14px',
        fontSize: 13,
        color: '#6ee7b7'
    },
    content: {
        maxWidth: 1100,
        margin: '0 auto',
        padding: '28px 24px'
    },
    chartsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: 24
    },
    errorBanner: {
        background: '#fff5f5',
        border: '1px solid #fca5a5',
        borderRadius: 10,
        padding: '14px 20px',
        color: '#dc2626',
        marginBottom: 24,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: 14
    },
    retryBtn: {
        background: '#dc2626',
        color: '#fff',
        border: 'none',
        borderRadius: 6,
        padding: '6px 14px',
        cursor: 'pointer',
        fontSize: 13
    }
};

export default App;