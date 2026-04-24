// src/components/PipelineStatus.js
// Shows whether the ETL pipeline is running, succeeded, or failed.
// Polls the backend every 5 seconds while the job is running.

import React, { useState, useEffect, useRef } from 'react';
import { checkPipelineStatus } from '../services/api';

function PipelineStatus({ jobRunId, onComplete }) {
    const [status, setStatus] = useState(null);
    const [elapsed, setElapsed] = useState(0);
    const intervalRef = useRef(null);
    const timerRef = useRef(null);

    // Terminal states — job is done when it reaches one of these
    const isTerminal = (s) => ['SUCCEEDED', 'FAILED', 'TIMEOUT', 'STOPPED'].includes(s);

    useEffect(() => {
        if (!jobRunId) return;

        // Start a timer to show elapsed time
        timerRef.current = setInterval(() => {
            setElapsed(prev => prev + 1);
        }, 1000);

        // Poll status every 5 seconds
        const poll = async () => {
            try {
                const result = await checkPipelineStatus(jobRunId);
                setStatus(result);

                if (isTerminal(result.status)) {
                    clearInterval(intervalRef.current);
                    clearInterval(timerRef.current);
                    if (result.status === 'SUCCEEDED') {
                        onComplete(); // Tell parent to refresh dashboard data
                    }
                }
            } catch (err) {
                console.error('Status check failed:', err);
            }
        };

        poll(); // Check immediately
        intervalRef.current = setInterval(poll, 5000); // Then every 5 seconds

        // Cleanup: stop polling when component unmounts
        return () => {
            clearInterval(intervalRef.current);
            clearInterval(timerRef.current);
        };
    }, [jobRunId]);

    if (!jobRunId) return null;

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${String(s).padStart(2, '0')}`;
    };

    const getStatusStyle = () => {
        if (!status) return { background: '#f3f4f6', color: '#6b7280' };
        switch (status.status) {
            case 'SUCCEEDED': return { background: '#f0fdf4', color: '#16a34a', border: '1px solid #86efac' };
            case 'FAILED':
            case 'TIMEOUT': return { background: '#fff5f5', color: '#dc2626', border: '1px solid #fca5a5' };
            default: return { background: '#eff6ff', color: '#2563eb', border: '1px solid #93c5fd' };
        }
    };

    const getStatusIcon = () => {
        if (!status) return '⏳';
        switch (status.status) {
            case 'SUCCEEDED': return '✅';
            case 'FAILED': return '❌';
            case 'TIMEOUT': return '⏰';
            default: return '⚙️';
        }
    };

    return (
        <div style={{ ...styles.container, ...getStatusStyle() }}>
            <div style={styles.header}>
                <span style={styles.icon}>{getStatusIcon()}</span>
                <div>
                    <div style={styles.title}>
                        Pipeline Status: {status?.status || 'Starting...'}
                    </div>
                    <div style={styles.subtitle}>
                        Job ID: {jobRunId} • Elapsed: {formatTime(elapsed)}
                    </div>
                </div>
                {!isTerminal(status?.status) && (
                    <div style={styles.spinner}>⟳</div>
                )}
            </div>

            {status?.status === 'RUNNING' && (
                <div style={styles.progressMsg}>
                    Processing your CSV files... This usually takes 3-7 minutes.
                </div>
            )}

            {status?.status === 'SUCCEEDED' && (
                <div style={styles.successMsg}>
                    ETL complete in {status.executionTime} seconds. Dashboard refreshing...
                </div>
            )}

            {status?.errorMessage && (
                <div style={styles.errorMsg}>
                    Error: {status.errorMessage}
                </div>
            )}
        </div>
    );
}

const styles = {
    container: {
        borderRadius: 10,
        padding: '16px 20px',
        marginBottom: 24,
        border: '1px solid #e5e7eb'
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
    },
    icon: { fontSize: 24 },
    title: { fontWeight: 700, fontSize: 15 },
    subtitle: { fontSize: 12, opacity: 0.7, marginTop: 2 },
    spinner: {
        marginLeft: 'auto',
        fontSize: 20,
        animation: 'spin 1s linear infinite'
    },
    progressMsg: { marginTop: 10, fontSize: 13, opacity: 0.8 },
    successMsg: { marginTop: 10, fontSize: 13 },
    errorMsg: { marginTop: 10, fontSize: 13, fontWeight: 600 }
};

export default PipelineStatus;