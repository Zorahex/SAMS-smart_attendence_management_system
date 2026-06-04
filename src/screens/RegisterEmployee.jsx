import React, { useState } from 'react';
import { ArrowLeft, UserPlus, CheckCircle, RefreshCw } from 'lucide-react';
import CameraScanner from '../components/CameraScanner';
import { biometrics } from '../services/biometrics';
import { db } from '../services/db';
import confetti from 'canvas-confetti';

export default function RegisterEmployee({ onNavigate, addToast, onRefreshData }) {
  const [step, setStep] = useState('scan'); // 'scan', 'confirm-scan', 'form'
  const [faceHash, setFaceHash] = useState('');
  const [faceDescriptor, setFaceDescriptor] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    mobile: '',
    email: ''
  });

  const handleScanComplete = (descriptor) => {
    // Generate a temporary template vector display hash
    const randomHex = Math.floor(Math.random() * 10000).toString(16).padStart(4, '0');
    const mockHash = `face_vector_temp_${randomHex}`;
    setFaceHash(mockHash);
    setFaceDescriptor(descriptor);
    setStep('confirm-scan');
    
    addToast({
      title: 'Face Captured',
      message: 'AI generated 128D biometric vector template.',
      type: 'success'
    });
  };

  const handleConfirmScan = () => {
    setStep('form');
  };

  const handleRetake = () => {
    setFaceHash('');
    setStep('scan');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      addToast({ title: 'Validation Error', message: 'Employee Name is required.', type: 'danger' });
      return;
    }

    // Save to DB
    const finalHash = `face_vector_${formData.name.toLowerCase().replace(/\s+/g, '_')}_${Math.floor(Math.random() * 10000).toString(16)}`;
    db.addEmployee({
      name: formData.name,
      age: formData.age,
      mobile: formData.mobile,
      email: formData.email,
      faceHash: finalHash,
      faceDescriptor: faceDescriptor
    });

    // Trigger success confetti
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });

    addToast({
      title: 'Registration Success',
      message: `${formData.name} is now enrolled in the biometric system.`,
      type: 'success'
    });

    onRefreshData();
    onNavigate('dashboard');
  };

  return (
    <div className="screen" style={{ paddingBottom: '30px' }}>
      {/* Screen Header */}
      <div className="screen-header">
        <button className="header-back-btn" onClick={() => onNavigate('dashboard')}>
          <ArrowLeft size={16} /> Go Back
        </button>
        <span className="screen-title">Register Employee</span>
        <div style={{ width: 24 }} />
      </div>

      {step === 'scan' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1 }}>
            <CameraScanner 
              onScanComplete={handleScanComplete} 
              buttonLabel="Scan & Capture Face"
              instructionText="Center your face inside the dashed oval frame"
            />
          </div>
          <div style={{ padding: '16px 0', display: 'flex', justifyContent: 'center' }}>
            <button className="btn btn-secondary" onClick={() => onNavigate('dashboard')} style={{ width: '80%' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {step === 'confirm-scan' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '20px' }}>
          <div style={{ 
            flex: 1, 
            background: 'radial-gradient(circle, #1e293b 0%, #020617 100%)', 
            borderRadius: '24px', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            border: '1px solid var(--border)',
            padding: '24px'
          }}>
            <div className="modal-icon-container" style={{ width: 80, height: 80, fontSize: '36px' }}>
              <CheckCircle size={36} />
            </div>
            
            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '12px 0 6px 0' }}>Scan Confirmed</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '20px' }}>
              Facial landmarks generated successfully. Biometric Vector Hash Key:
            </p>
            <code style={{ 
              fontSize: '11px', 
              color: 'var(--success)', 
              backgroundColor: 'rgba(16, 185, 129, 0.1)', 
              padding: '8px 14px', 
              borderRadius: '8px', 
              fontFamily: 'monospace',
              border: '1px dashed rgba(16, 185, 129, 0.3)',
              wordBreak: 'break-all'
            }}>
              {faceHash}
            </code>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button className="btn btn-success" onClick={handleConfirmScan} style={{ padding: '14px' }}>
              Confirm & Continue
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button className="btn btn-secondary" onClick={handleRetake}>
                <RefreshCw size={14} /> Retake
              </button>
              <button className="btn btn-secondary" onClick={() => onNavigate('dashboard')}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'form' && (
        <form onSubmit={handleSubmit} className="register-form-overlay" style={{ position: 'relative', flex: 1, borderTop: 'none', borderRadius: 0, padding: 0 }}>
          <h3 className="form-title">
            <UserPlus size={20} className="text-primary" /> Employee Details
          </h3>
          
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input 
              type="text" 
              name="name" 
              className="form-input" 
              placeholder="e.g. Johnathan Doe" 
              value={formData.name} 
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Age</label>
            <input 
              type="number" 
              name="age" 
              className="form-input" 
              placeholder="e.g. 30" 
              value={formData.age} 
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Mobile Number</label>
            <input 
              type="tel" 
              name="mobile" 
              className="form-input" 
              placeholder="e.g. +1 (555) 000-0000" 
              value={formData.mobile} 
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input 
              type="email" 
              name="email" 
              className="form-input" 
              placeholder="e.g. john.doe@work.com" 
              value={formData.email} 
              onChange={handleChange}
            />
          </div>

          <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button type="submit" className="btn btn-primary" style={{ padding: '14px' }}>
              Register Employee
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleRetake}>
              <RefreshCw size={14} /> Reset Scan
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
