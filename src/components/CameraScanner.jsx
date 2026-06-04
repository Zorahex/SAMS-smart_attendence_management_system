import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, AlertCircle, CameraOff } from 'lucide-react';
import { biometrics } from '../services/biometrics';

export default function CameraScanner({ 
  onScanComplete, 
  buttonLabel = 'Scan Face', 
  instructionText = 'Place your face in the oval section.',
  statusMode = 'scanning' // 'scanning', 'success', 'idle'
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);
  const progressRef = useRef(0);

  const [hasCamera, setHasCamera] = useState(true);
  const [cameraPermission, setCameraPermission] = useState('pending'); // 'pending', 'granted', 'denied'
  const [activeScan, setActiveScan] = useState(false);
  const [scanProgress, setScanProgress] = useState(0); // 0 to 100
  const [failureMode, setFailureMode] = useState('none');
  const [scanError, setScanError] = useState(null);

  // Start video stream
  const startCamera = async () => {
    try {
      if (streamRef.current) {
        stopCamera();
      }
      
      const constraints = {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraPermission('granted');
      setHasCamera(true);
    } catch (err) {
      console.warn('Camera initiation failed:', err);
      setCameraPermission('denied');
      setHasCamera(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  };

  useEffect(() => {
    startCamera();
    biometrics.loadFaceApiModels().catch(err => {
      console.warn('Face-api models failed to pre-load:', err);
    });
    return () => stopCamera();
  }, []);

  // Extract real face-api descriptor and trigger complete callback
  const extractFaceAndComplete = async () => {
    try {
      setScanError(null);
      if (!videoRef.current) {
        throw new Error('Video stream is not active.');
      }
      const descriptor = await biometrics.getFaceDescriptor(videoRef.current);
      if (!descriptor) {
        throw new Error('Face not detected. Position your face inside the oval guide and try again.');
      }
      stopCamera();
      // Pass the 128-D descriptor array back to the parent
      onScanComplete(Array.from(descriptor));
    } catch (err) {
      console.warn(err);
      setActiveScan(false);
      setScanProgress(0);
      setScanError(err.message || 'Face analysis failed.');
    }
  };

  // Handle rendering landmark overlay on canvas
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Fit canvas resolution to element visual size
    const resizeCanvas = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const renderLoop = () => {
      if (canvas.width > 0 && canvas.height > 0) {
        progressRef.current += 1;
        
        if (activeScan) {
          // Progress speed
          setScanProgress(prev => {
            // Check compliance failures
            if (failureMode === 'lighting' && prev >= 25) {
              setActiveScan(false);
              setScanError('Insufficient lighting: Please move to a brighter environment.');
              return prev;
            }
            if (failureMode === 'distance' && prev >= 50) {
              setActiveScan(false);
              setScanError('Face too close: Please align face fully within the oval guide.');
              return prev;
            }
            if (failureMode === 'alignment' && prev >= 75) {
              setActiveScan(false);
              setScanError('Off-center alignment: Keep head steady and centered.');
              return prev;
            }
            if (failureMode === 'liveness' && prev >= 90) {
              setActiveScan(false);
              setScanError('Liveness verification failed: Spoofing attempt detected. Please blink to verify.');
              return prev;
            }

            if (prev >= 100) {
              setActiveScan(false);
              extractFaceAndComplete();
              return 100;
            }
            return prev + 1.5;
          });
        }
        
        biometrics.drawFaceLandmarks(ctx, canvas.width, canvas.height, progressRef.current);
      }
      animationFrameRef.current = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [activeScan, failureMode]);

  const handleTriggerScan = () => {
    if (activeScan) return;
    setScanProgress(0);
    setScanError(null);
    setActiveScan(true);
  };

  const handleRetake = () => {
    stopCamera();
    setScanProgress(0);
    setScanError(null);
    setActiveScan(false);
    startCamera();
  };

  const getRuleStatus = (ruleName) => {
    if (scanProgress === 0 && !activeScan && !scanError) return { label: 'Pending', color: 'var(--text-muted)' };
    
    switch (ruleName) {
      case 'lighting':
        if (scanError && failureMode === 'lighting' && scanProgress >= 25) return { label: 'Failed', color: 'var(--danger)' };
        if (scanProgress >= 25) return { label: 'Passed', color: 'var(--success)' };
        if (activeScan) return { label: 'Checking...', color: 'var(--warning)', isChecking: true };
        return { label: 'Pending', color: 'var(--text-muted)' };

      case 'distance':
        if (scanError && failureMode === 'distance' && scanProgress >= 50) return { label: 'Failed', color: 'var(--danger)' };
        if (scanProgress >= 50) return { label: 'Passed', color: 'var(--success)' };
        if (activeScan && scanProgress >= 25) return { label: 'Checking...', color: 'var(--warning)', isChecking: true };
        return { label: 'Pending', color: 'var(--text-muted)' };

      case 'alignment':
        if (scanError && failureMode === 'alignment' && scanProgress >= 75) return { label: 'Failed', color: 'var(--danger)' };
        if (scanProgress >= 75) return { label: 'Passed', color: 'var(--success)' };
        if (activeScan && scanProgress >= 50) return { label: 'Checking...', color: 'var(--warning)', isChecking: true };
        return { label: 'Pending', color: 'var(--text-muted)' };

      case 'liveness':
        if (scanError && failureMode === 'liveness' && scanProgress >= 90) return { label: 'Failed', color: 'var(--danger)' };
        if (scanProgress >= 90) return { label: 'Passed', color: 'var(--success)' };
        if (activeScan && scanProgress >= 75) return { label: 'Blink Now...', color: 'var(--warning)', isChecking: true };
        return { label: 'Pending', color: 'var(--text-muted)' };

      default:
        return { label: 'Pending', color: 'var(--text-muted)' };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Simulation Helper Panel */}
      <div className="simulation-bar" style={{ padding: '8px', gap: '8px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="simulation-bar-label">Compliance Tester</span>
        <select 
          className="simulation-select"
          value={failureMode}
          onChange={(e) => {
            setFailureMode(e.target.value);
            // Reset scan if we change failure mode
            setScanProgress(0);
            setActiveScan(false);
            setScanError(null);
          }}
          style={{ maxWidth: '180px', padding: '4px 8px', borderRadius: '8px', fontSize: '11px' }}
        >
          <option value="none">Perfect Scan (All Pass)</option>
          <option value="lighting">Fail: Insufficient Lighting</option>
          <option value="distance">Fail: Distance Too Close</option>
          <option value="alignment">Fail: Off-Center Alignment</option>
          <option value="liveness">Fail: Liveness Spoof Alert</option>
        </select>
      </div>

      <div className="scan-camera-container" style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {/* Live Stream View */}
        <video 
          ref={videoRef}
          autoPlay 
          playsInline 
          muted 
          className="webcam-stream"
          style={{ display: (hasCamera && cameraPermission === 'granted') ? 'block' : 'none' }}
        />

        {(!hasCamera || cameraPermission !== 'granted') && (
          /* Fallback Simulation Layout */
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'radial-gradient(circle, #1e293b 0%, #020617 100%)',
            position: 'relative',
            height: '100%'
          }}>
            <CameraOff size={44} className="text-secondary" style={{ marginBottom: 12, opacity: 0.5 }} />
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', maxWidth: '240px' }}>
              {cameraPermission === 'denied' 
                ? 'Camera permission denied or unavailable. Running in Biometric Simulation Mode.' 
                : 'Initializing Camera stream...'}
            </p>
            
            {/* Simulated oval indicator */}
            <div className="oval-guide" style={{
              borderColor: activeScan ? 'var(--success)' : 'rgba(255, 255, 255, 0.1)',
              boxShadow: activeScan ? '0 0 0 9999px rgba(0, 0, 0, 0.75), 0 0 30px var(--success-glow)' : '0 0 0 9999px rgba(0, 0, 0, 0.75)'
            }} />
          </div>
        )}

        {/* Shared Biometrics Landmarks Canvas */}
        <canvas 
          ref={canvasRef} 
          className="scanner-overlay-canvas"
        />

        {/* Guide frame indicator */}
        <div className={`oval-guide ${activeScan ? 'success' : ''} ${scanError ? 'error' : ''}`} />

        {/* HUD Checklist Overlay */}
        <div className="scanner-hud-checklist">
          <div className="hud-title">Scan Verification HUD</div>
          
          <div className="hud-item">
            <span className="hud-dot" style={{ backgroundColor: getRuleStatus('lighting').color }} />
            <div className="hud-info">
              <span className="hud-label">Lighting Check</span>
              <span className="hud-status" style={{ color: getRuleStatus('lighting').color }}>
                {getRuleStatus('lighting').label}
              </span>
            </div>
          </div>

          <div className="hud-item">
            <span className="hud-dot" style={{ backgroundColor: getRuleStatus('distance').color }} />
            <div className="hud-info">
              <span className="hud-label">Distance Check</span>
              <span className="hud-status" style={{ color: getRuleStatus('distance').color }}>
                {getRuleStatus('distance').label}
              </span>
            </div>
          </div>

          <div className="hud-item">
            <span className="hud-dot" style={{ backgroundColor: getRuleStatus('alignment').color }} />
            <div className="hud-info">
              <span className="hud-label">Face Alignment</span>
              <span className="hud-status" style={{ color: getRuleStatus('alignment').color }}>
                {getRuleStatus('alignment').label}
              </span>
            </div>
          </div>

          <div className="hud-item">
            <span className="hud-dot" style={{ backgroundColor: getRuleStatus('liveness').color }} />
            <div className="hud-info">
              <span className="hud-label">Liveness (Blink)</span>
              <span className="hud-status" style={{ color: getRuleStatus('liveness').color }}>
                {getRuleStatus('liveness').label}
              </span>
            </div>
          </div>
        </div>

        {/* Scan Error Overlay */}
        {scanError && (
          <div className="scan-error-overlay">
            <AlertCircle size={32} className="text-danger" style={{ marginBottom: '8px' }} />
            <div className="error-title">Verification Halted</div>
            <div className="error-desc">{scanError}</div>
            <button className="btn btn-secondary" onClick={handleRetake} style={{ marginTop: '12px', fontSize: '11px', padding: '6px 12px' }}>
              <RefreshCw size={10} /> Retry Scan
            </button>
          </div>
        )}

        {/* Scanning status banner */}
        {activeScan && (
          <div style={{
            position: 'absolute',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            backdropFilter: 'blur(8px)',
            padding: '6px 14px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 700,
            color: 'var(--success)',
            letterSpacing: '1px',
            zIndex: 20
          }}>
            VERIFYING: {Math.round(scanProgress)}%
          </div>
        )}

        {/* Instructions */}
        <div className="scan-instruction">
          <span className="scan-instruction-text">
            {activeScan 
              ? `Running biometric check...` 
              : scanError 
                ? `Verification failed. Adjust and retry.`
                : instructionText}
          </span>
        </div>
      </div>

      {/* Scanner bottom quick controls */}
      <div className="scan-controls">
        {!activeScan && scanProgress === 100 ? (
          <button className="btn btn-secondary" onClick={handleRetake}>
            <RefreshCw size={16} /> Retake
          </button>
        ) : (
          <button 
            className="btn btn-success" 
            onClick={handleTriggerScan}
            disabled={activeScan || !!scanError}
            style={{ width: '80%', padding: '14px 20px', fontSize: '15px' }}
          >
            <Camera size={18} /> {activeScan ? 'Scanning...' : buttonLabel}
          </button>
        )}
      </div>
    </div>
  );
}
