import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Signal } from 'lucide-react';

export default function DeviceFrame({ children }) {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // 12-hour format
      setTime(`${hours}:${minutes}`);
    };
    
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="desktop-wrapper">
      <div className="phone-device">
        {/* Hardware Notch */}
        <div className="phone-notch" />
        
        {/* Status Bar */}
        <div className="phone-status-bar">
          <span className="phone-time">{time}</span>
          <div className="phone-status-right">
            <Signal size={14} fill="currentColor" strokeWidth={1.5} />
            <Wifi size={14} strokeWidth={2.5} />
            <Battery size={16} fill="currentColor" strokeWidth={1.5} style={{ transform: 'rotate(0deg)' }} />
          </div>
        </div>

        {/* Dynamic Screen Content */}
        <div className="phone-content">
          {children}
        </div>

        {/* Home Indicator */}
        <div className="phone-home-indicator">
          <div className="home-bar" />
        </div>
      </div>
    </div>
  );
}
