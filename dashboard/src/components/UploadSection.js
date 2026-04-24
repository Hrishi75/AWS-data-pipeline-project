// src/components/UploadSection.js

import React, { useState, useCallback } from 'react';
import { getPresignedUrl, uploadToS3, triggerPipeline } from '../services/api';

const STORES = ['STORE_001', 'STORE_002', 'STORE_003', 'STORE_004', 'STORE_005'];

// The phases the upload goes through, in order:
// idle → uploading → triggering → complete → (error if anything fails)

function UploadSection({ onPipelineStarted }) {
    const [file, setFile] = useState(null);
    const [storeId, setStoreId] = useState('');
    const [phase, setPhase] = useState('idle'); // idle | uploading | triggering | complete | error
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');

    // When user selects a file via the file picker button
    const handleFileChange = (e) => {
        const selected = e.target.files[0];
        if (selected) {
            if (!selected.name.endsWith('.csv')) {
                setError('Please select a CSV file');
                return;
            }
            setFile(selected);
            setError('');
        }
    };

    // Handle drag and drop
    const handleDragOver = (e) => e.preventDefault();

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        const dropped = e.dataTransfer.files[0];
        if (dropped && dropped.name.endsWith('.csv')) {
            setFile(dropped);
            setError('');
        } else {
            setError('Please drop a CSV file');
        }
    }, []);

    // Main upload flow: 3 sequential steps
    const handleUpload = async () => {
        if (!file || !storeId) {
            setError('Please select a file and a store');
            return;
        }

        setError('');

        try {
            // STEP 1: Get presigned URL from backend
            setPhase('uploading');
            setProgress(0);
            const { uploadUrl, s3Key } = await getPresignedUrl(file.name, file.size, storeId);

            // STEP 2: Upload file directly to S3
            await uploadToS3(uploadUrl, file, setProgress);

            // STEP 3: Tell backend to start Glue ETL job
            setPhase('triggering');
            const { jobRunId } = await triggerPipeline(s3Key);

            // Done! Tell parent component the job run ID so it can poll status
            setPhase('complete');
            onPipelineStarted(jobRunId);

        } catch (err) {
            setError(err.message || 'Something went wrong');
            setPhase('error');
        }
    };

    const reset = () => {
        setFile(null);
        setStoreId('');
        setPhase('idle');
        setProgress(0);
        setError('');
    };

    return (
        <div style={styles.container}>
            <h2 style={styles.heading}>Upload Sales CSV</h2>

            {/* Drag and drop zone */}
            <div
                style={{
                    ...styles.dropZone,
                    ...(file ? styles.dropZoneActive : {})
                }}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-input').click()}
            >
                {file ? (
                    <div>
                        <div style={styles.fileIcon}>📄</div>
                        <div style={styles.fileName}>{file.name}</div>
                        <div style={styles.fileSize}>
                            {(file.size / 1024).toFixed(1)} KB
                        </div>
                    </div>
                ) : (
                    <div>
                        <div style={styles.uploadIcon}>☁️</div>
                        <div style={styles.dropText}>Drop your CSV here</div>
                        <div style={styles.dropSubtext}>or click to browse files</div>
                    </div>
                )}
            </div>

            {/* Hidden file input */}
            <input
                id="file-input"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                style={{ display: 'none' }}
            />

            {/* Store selector */}
            <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                style={styles.select}
                disabled={phase !== 'idle'}
            >
                <option value="">Select a Store...</option>
                {STORES.map(store => (
                    <option key={store} value={store}>{store}</option>
                ))}
            </select>

            {/* Error message */}
            {error && (
                <div style={styles.error}>⚠️ {error}</div>
            )}

            {/* Progress bar during upload */}
            {phase === 'uploading' && (
                <div style={styles.progressContainer}>
                    <div style={styles.progressBar}>
                        <div style={{ ...styles.progressFill, width: `${progress}%` }} />
                    </div>
                    <div style={styles.progressLabel}>Uploading to S3... {progress}%</div>
                </div>
            )}

            {/* Status messages */}
            {phase === 'triggering' && (
                <div style={styles.statusMsg}>⚙️ Starting ETL pipeline...</div>
            )}
            {phase === 'complete' && (
                <div style={styles.successMsg}>
                    ✅ Pipeline started! Check status below.
                    <button onClick={reset} style={styles.resetBtn}>Upload Another</button>
                </div>
            )}

            {/* Upload button */}
            {(phase === 'idle' || phase === 'error') && (
                <button
                    onClick={handleUpload}
                    disabled={!file || !storeId}
                    style={{
                        ...styles.uploadBtn,
                        opacity: (!file || !storeId) ? 0.5 : 1,
                        cursor: (!file || !storeId) ? 'not-allowed' : 'pointer'
                    }}
                >
                    Upload & Run Pipeline
                </button>
            )}
        </div>
    );
}

const styles = {
    container: {
        background: '#fff',
        borderRadius: 12,
        padding: 24,
        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        marginBottom: 24
    },
    heading: {
        margin: '0 0 16px',
        fontSize: 18,
        fontWeight: 700,
        color: '#1a1a2e'
    },
    dropZone: {
        border: '2px dashed #ccc',
        borderRadius: 10,
        padding: 32,
        textAlign: 'center',
        cursor: 'pointer',
        marginBottom: 16,
        transition: 'all 0.2s',
        background: '#fafafa'
    },
    dropZoneActive: {
        borderColor: '#4f46e5',
        background: '#f0f0ff'
    },
    uploadIcon: { fontSize: 40, marginBottom: 8 },
    fileIcon: { fontSize: 40, marginBottom: 8 },
    dropText: { fontSize: 16, fontWeight: 600, color: '#333' },
    dropSubtext: { fontSize: 13, color: '#999', marginTop: 4 },
    fileName: { fontSize: 15, fontWeight: 600, color: '#4f46e5' },
    fileSize: { fontSize: 12, color: '#999', marginTop: 4 },
    select: {
        width: '100%',
        padding: '10px 14px',
        borderRadius: 8,
        border: '1.5px solid #ddd',
        fontSize: 14,
        marginBottom: 16,
        outline: 'none'
    },
    error: {
        background: '#fff5f5',
        border: '1px solid #fca5a5',
        borderRadius: 8,
        padding: '10px 14px',
        color: '#dc2626',
        fontSize: 13,
        marginBottom: 16
    },
    progressContainer: { marginBottom: 16 },
    progressBar: {
        height: 8,
        background: '#e5e7eb',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 6
    },
    progressFill: {
        height: '100%',
        background: 'linear-gradient(90deg, #4f46e5, #7c3aed)',
        borderRadius: 4,
        transition: 'width 0.3s'
    },
    progressLabel: { fontSize: 13, color: '#6b7280', textAlign: 'center' },
    statusMsg: { fontSize: 14, color: '#6b7280', textAlign: 'center', padding: '12px 0' },
    successMsg: {
        background: '#f0fdf4',
        border: '1px solid #86efac',
        borderRadius: 8,
        padding: '12px 16px',
        color: '#16a34a',
        fontSize: 14,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    uploadBtn: {
        width: '100%',
        padding: '12px 0',
        background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
        color: '#fff',
        border: 'none',
        borderRadius: 8,
        fontSize: 15,
        fontWeight: 600,
        cursor: 'pointer'
    },
    resetBtn: {
        background: 'none',
        border: '1px solid #16a34a',
        borderRadius: 6,
        padding: '4px 12px',
        color: '#16a34a',
        cursor: 'pointer',
        fontSize: 13
    }
};

export default UploadSection;