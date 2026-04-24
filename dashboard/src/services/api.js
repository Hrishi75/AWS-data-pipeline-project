// src/services/api.js
// This file contains all functions that talk to the backend.
// Components don't know about HTTP — they just call these functions.

import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

// Step 1 of upload: Get a temporary S3 upload URL from backend
export const getPresignedUrl = async (filename, filesize, storeId) => {
    const response = await axios.post(`${API_URL}/presigned-url`, {
        filename,
        filesize,
        storeid: storeId
    });
    return response.data; // { uploadUrl, s3Key }
};

// Step 2 of upload: Actually upload the file directly to S3
// We use XMLHttpRequest (not axios) because it supports progress events
export const uploadToS3 = (uploadUrl, file, onProgress) => {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
                const percent = Math.round((event.loaded / event.total) * 100);
                onProgress(percent);
            }
        });

        xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
            } else {
                reject(new Error(`Upload failed: HTTP ${xhr.status}`));
            }
        });

        xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
        xhr.addEventListener('abort', () => reject(new Error('Upload was cancelled')));

        xhr.open('PUT', uploadUrl);
        xhr.setRequestHeader('Content-Type', 'text/csv');
        xhr.send(file);
    });
};

// Step 3 of upload: Tell backend to start the ETL pipeline
export const triggerPipeline = async (s3Key) => {
    const response = await axios.post(`${API_URL}/trigger-pipeline`, { s3Key });
    return response.data; // { jobRunId, status }
};

// Check if the running pipeline has finished
export const checkPipelineStatus = async (jobRunId) => {
    const response = await axios.get(`${API_URL}/pipeline-status`, {
        params: { jobRunId }
    });
    return response.data; // { status, executionTime, errorMessage }
};

// Fetch all dashboard data (KPIs, charts, tables)
export const getDashboardData = async (year, month, storeId = null) => {
    const params = { year, month };
    if (storeId) params.store_id = storeId;

    const response = await axios.get(`${API_URL}/dashboard-data`, { params });
    return response.data; // { kpi, byStore, topProducts, dailyTrend }
};