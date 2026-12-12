import React, { useState, useEffect } from 'react';
import { Clock, ShieldCheck } from 'lucide-react';
import { MaintenanceConfig } from '../types.js';

interface MaintenanceScreenProps {
  config: MaintenanceConfig;
  onAdminLoginClick: () => void;
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({
  config,
  onAdminLoginClick,
}) => {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    if (!config.endsAt) {
      setTimeLeft(null);
      return;
    }

    const updateTimer = () => {
      const target = new Date(config.endsAt!).getTime();
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [config.endsAt]);

  return (
    <div className="min-h-screen bg-white text-zinc-950 flex flex-col justify-between p-6 sm:p-12">
      <div className="flex items-center justify-between border-b border-zinc-200 pb-6">
        <span className="font-serif text-2xl tracking-[0.16em] uppercase font-semibold">
          Kagzi Collection
        </span>
        <button
          onClick={onAdminLoginClick}
          className="flex items-center gap-1.5 text-xs uppercase tracking-widest text-zinc-600 hover:text-zinc-950 border border-zinc-200 px-3 py-2 transition-colors"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Admin Access</span>
        </button>
      </div>

      <div className="max-w-2xl mx-auto text-center space-y-8 py-16">
        <span className="text-[11px] uppercase tracking-[0.25em] text-zinc-500 block">
          Scheduled Maison Curation
        </span>

        <h1 className="font-serif text-4xl sm:text-6xl font-normal text-zinc-950 leading-tight text-balance">
          We Are Curating the Next Collection
        </h1>

        <p className="text-sm sm:text-base text-zinc-600 max-w-lg mx-auto leading-relaxed">
          {config.message ||
            'Kagzi Collection is currently undergoing scheduled maintenance. Please return shortly.'}
        </p>

        {timeLeft && (
          <div className="pt-4">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-zinc-500 mb-4">
              <Clock className="w-3.5 h-3.5" />
              <span>Estimated Reopening</span>
            </div>
            <div className="grid grid-cols-4 gap-3 sm:gap-5 max-w-md mx-auto tabular-nums">
              {[
                { label: 'Days', value: timeLeft.days },
                { label: 'Hours', value: timeLeft.hours },
                { label: 'Minutes', value: timeLeft.minutes },
                { label: 'Seconds', value: timeLeft.seconds },
              ].map(unit => (
                <div key={unit.label} className="border border-zinc-200 bg-zinc-50 py-4 px-2">
                  <span className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-950 block">
                    {String(unit.value).padStart(2, '0')}
                  </span>
                  <span className="text-[10px] uppercase tracking-widest text-zinc-500 mt-1 block">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-zinc-200 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
        <span>concierge@kagzicollection.com</span>
        <span>&copy; {new Date().getFullYear()} Kagzi Collection</span>
      </div>
    </div>
  );
};
