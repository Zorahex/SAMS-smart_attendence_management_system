import React, { useState } from 'react';
import { ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react';
import CameraScanner from '../components/CameraScanner';
import { db } from '../services/db';
import { biometrics } from '../services/biometrics';
import confetti from 'canvas-confetti';

export default function MarkAttendance({ employees, onNavigate, addToast, onRefreshData }) {
  const [scanResult, setScanResult] = useState(null); // null, { success, log, isDuplicate, name }
  const [isScanning, setIsScanning] = useState(false);

  const handleScanComplete = (descriptor) => {
    setIsScanning(false);
    
    // Find best match in our database using face-api.js descriptors
    const matchResult = biometrics.matchDescriptor(descriptor, employees);
    
    if (!matchResult) {
      setScanResult({
        success: false,
        message: 'No matching biometric signature found.'
      });
      addToast({
        title: 'Biometric Check Failed',
        message: 'Face signature does not match any registered employee.',
        type: 'danger'
      });
      return;
    }

    const { employee, distance } = matchResult;

    // Log attendance in DB
    const res = db.addAttendanceLog(employee.id);
    if (!res) return;

    const { log, isDuplicate } = res;

    // Success Confetti
    if (log.status === 'On Time' && !isDuplicate) {
      confetti({
        particleCount: 80,
        angle: 60,
        spread: 55,
        origin: { x: 0 }
      });
      confetti({
        particleCount: 80,
        angle: 120,
        spread: 55,
        origin: { x: 1 }
      });
    }

    setScanResult({
      success: true,
      log,
      isDuplicate,
      name: employee.name
    });

    // Translate distance to confidence percentage
    const confidence = Math.round((1 - distance) * 100);

    addToast({
      title: isDuplicate ? 'Already Verified' : 'Attendance Verified',
      message: `${employee.name} marked ${log.status} (Match Confidence: ${confidence}%).`,
      type: isDuplicate ? 'warning' : 'success'
    });

    onRefreshData();
  };

  const handleCloseModal = () => {
    setScanResult(null);
    onNavigate('dashboard');
  };

  return (
    <div className="screen">
      {/* Screen Header */}
      <div className="screen-header">
        <button className="header-back-btn" onClick={() => onNavigate('dashboard')}>
          <ArrowLeft size={16} /> Go Back
        </button>
        <span className="screen-title">Attendance Scan</span>
        <div style={{ width: 24 }} />
      </div>

      {/* Scan Cam Display */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <CameraScanner 
          onScanComplete={handleScanComplete}
          buttonLabel="Scan Face (Identify)"
          instructionText="Place your face in the oval section."
        />
        
        <div style={{ padding: '16px 0', display: 'flex', justifyContent: 'center' }}>
          <button className="btn btn-secondary" onClick={() => onNavigate('dashboard')} style={{ width: '80%' }}>
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Scan Verification Result Modal */}
      {scanResult && (
        <div className="scan-success-modal">
          <div className="modal-card" style={{ borderBottomColor: scanResult.success ? 'var(--success)' : 'var(--danger)' }}>
            <div className="modal-icon-container" style={{ 
              backgroundColor: scanResult.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: scanResult.success ? 'var(--success)' : 'var(--danger)',
              boxShadow: scanResult.success ? 'var(--shadow-success)' : 'none'
            }}>
              {scanResult.success ? <CheckCircle size={28} /> : <AlertTriangle size={28} />}
            </div>
            
            <h3 className="modal-title">
              {scanResult.success ? 'Verification Success' : 'Match Failed'}
            </h3>
            
            <p className="modal-desc">
              {scanResult.success 
                ? (scanResult.isDuplicate 
                    ? `Attendance for ${scanResult.name} has already been logged today.`
                    : `Verified ${scanResult.name} matching biometric pattern in local records.`)
                : scanResult.message
              }
            </p>

            {scanResult.success && (
              <div style={{ 
                backgroundColor: 'var(--bg-secondary)', 
                padding: '12px', 
                borderRadius: '12px', 
                textAlign: 'left',
                fontSize: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                marginBottom: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Status:</span>
                  <span style={{ fontWeight: 700, color: scanResult.log.status === 'On Time' ? 'var(--success)' : 'var(--warning)' }}>
                    {scanResult.log.status}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Time:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {new Date(scanResult.log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Terminal:</span>
                  <span style={{ color: 'var(--text-primary)' }}>{scanResult.log.device}</span>
                </div>
              </div>
            )}

            <button 
              className={`btn ${scanResult.success ? 'btn-success' : 'btn-secondary'}`} 
              onClick={handleCloseModal}
              style={{ width: '100%' }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
