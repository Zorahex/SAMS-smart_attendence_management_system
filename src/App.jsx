import React, { useState, useEffect } from 'react';
import DeviceFrame from './components/DeviceFrame';
import Dashboard from './screens/Dashboard';
import RegisterEmployee from './screens/RegisterEmployee';
import MarkAttendance from './screens/MarkAttendance';
import WorkforceAnalytics from './screens/WorkforceAnalytics';
import RegisteredUsers from './screens/RegisteredUsers';
import Toast from './components/Toast';
import { db } from './services/db';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [employees, setEmployees] = useState([]);
  const [logs, setLogs] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Load database records
  const loadDatabaseRecords = () => {
    const allEmployees = db.getEmployees();
    const allLogs = db.getAttendanceLogs();
    setEmployees(allEmployees);
    setLogs(allLogs);
  };

  useEffect(() => {
    loadDatabaseRecords();
  }, []);

  const handleNavigate = (screenName) => {
    setCurrentScreen(screenName);
  };

  const addToast = (toastData) => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts(prev => [...prev, { id, ...toastData }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <Dashboard 
            employees={employees} 
            logs={logs} 
            onNavigate={handleNavigate} 
            addToast={addToast} 
          />
        );
      case 'register-employee':
        return (
          <RegisterEmployee 
            onNavigate={handleNavigate} 
            addToast={addToast} 
            onRefreshData={loadDatabaseRecords} 
          />
        );
      case 'scan-attendance':
        return (
          <MarkAttendance 
            employees={employees} 
            onNavigate={handleNavigate} 
            addToast={addToast} 
            onRefreshData={loadDatabaseRecords} 
          />
        );
      case 'workforce-analytics':
        return (
          <WorkforceAnalytics 
            employees={employees} 
            logs={logs} 
            onNavigate={handleNavigate} 
          />
        );
      case 'registered-users':
        return (
          <RegisteredUsers 
            employees={employees} 
            onNavigate={handleNavigate} 
            addToast={addToast} 
            onRefreshData={loadDatabaseRecords} 
          />
        );
      default:
        return (
          <Dashboard 
            employees={employees} 
            logs={logs} 
            onNavigate={handleNavigate} 
            addToast={addToast} 
          />
        );
    }
  };

  return (
    <DeviceFrame>
      {/* Absolute Toast Container */}
      <div className="toast-container">
        {toasts.map(toast => (
          <Toast 
            key={toast.id} 
            toast={toast} 
            onClose={removeToast} 
          />
        ))}
      </div>
      
      {/* Active Screen */}
      {renderActiveScreen()}
    </DeviceFrame>
  );
}
