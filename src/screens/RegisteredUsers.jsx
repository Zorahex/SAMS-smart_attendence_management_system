import React from 'react';
import { ArrowLeft, Trash2, RotateCcw, ShieldCheck, Mail, Phone, Calendar } from 'lucide-react';
import { db } from '../services/db';

export default function RegisteredUsers({ employees, onNavigate, addToast, onRefreshData }) {
  const handleDelete = (empId, empName) => {
    if (window.confirm(`Are you sure you want to delete ${empName}? This will remove all their attendance logs.`)) {
      db.deleteEmployee(empId);
      addToast({
        title: 'Employee Deleted',
        message: `${empName} and associated logs removed.`,
        type: 'danger'
      });
      onRefreshData();
    }
  };

  const handleResetData = () => {
    if (window.confirm('Wipe database? This will clear all employee profiles and attendance logs.')) {
      db.resetDatabase();
      addToast({
        title: 'Database Cleared',
        message: 'All employees and logs have been deleted.',
        type: 'success'
      });
      onRefreshData();
    }
  };

  // Get initials for profile placeholder
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="screen" style={{ overflowY: 'auto' }}>
      {/* Screen Header */}
      <div className="screen-header">
        <button className="header-back-btn" onClick={() => onNavigate('dashboard')}>
          <ArrowLeft size={16} /> Dashboard
        </button>
        <span className="screen-title">Database Records</span>
        <button className="user-delete-btn" onClick={handleResetData} title="Wipe All Records">
          <RotateCcw size={16} className="text-secondary" />
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <p style={{ fontSize: '13px' }}>Enrolled Employees ({employees.length})</p>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Scroll to view all</span>
      </div>

      {/* Users List Container */}
      <div className="users-list">
        {employees.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px 20px', 
            background: 'var(--bg-secondary)', 
            borderRadius: '16px',
            border: '1px dashed var(--border)' 
          }}>
            <p style={{ color: 'var(--text-secondary)' }}>No registered employees found.</p>
            <button 
              className="btn btn-primary" 
              onClick={() => onNavigate('register-employee')}
              style={{ marginTop: '12px', padding: '8px 16px', fontSize: '12px' }}
            >
              Enroll First Employee
            </button>
          </div>
        ) : (
          employees.map(emp => (
            <div key={emp.id} className="user-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div className="user-item-left">
                  <div className="user-avatar">{getInitials(emp.name)}</div>
                  <div>
                    <div className="user-info-name">{emp.name}</div>
                    <div style={{ display: 'flex', gap: '8px', fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      <span>Age: {emp.age}</span>
                      <span>•</span>
                      <span style={{ color: 'var(--success)', fontWeight: 600 }}>Rank #{emp.rank}</span>
                    </div>
                  </div>
                </div>
                
                <button 
                  className="user-delete-btn" 
                  onClick={() => handleDelete(emp.id, emp.name)}
                  title="Remove Employee"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              {/* Collapsed/Expanded Metadata Details */}
              <div style={{ 
                backgroundColor: 'rgba(0, 0, 0, 0.2)', 
                borderRadius: '8px', 
                padding: '8px 12px',
                fontSize: '11px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                  <Phone size={10} />
                  <span>{emp.mobile || 'No mobile listed'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                  <Mail size={10} />
                  <span style={{ wordBreak: 'break-all' }}>{emp.email || 'No email listed'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                  <Calendar size={10} />
                  <span>Enrolled: {new Date(emp.registeredAt).toLocaleDateString()}</span>
                </div>
                <div style={{ 
                  marginTop: '4px',
                  paddingTop: '4px',
                  borderTop: '1px solid var(--border)',
                  fontSize: '9px', 
                  fontFamily: 'monospace', 
                  color: 'var(--success)',
                  wordBreak: 'break-all'
                }}>
                  BIOMETRIC SIGNATURE: {emp.faceHash}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
