import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Bus,
  Home,
  MapPin,
  Clock,
  Phone,
  Users,
  Navigation,
  FileCheck,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const TransportHostelView: React.FC = () => {
  const { busRoutes, currentUser } = useApp();
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-4');
  const [isGatePassModalOpen, setIsGatePassModalOpen] = useState(false);
  const [gatePassReason, setGatePassReason] = useState('Weekend Visit to Family / Local Guardian');
  const [gatePassReturnDate, setGatePassReturnDate] = useState('2026-09-28 08:00 PM');
  const [generatedPass, setGeneratedPass] = useState<any>(null);

  const activeBus = busRoutes.find(b => b.id === selectedRouteId) || busRoutes[0];

  const handleApplyGatePass = (e: React.FormEvent) => {
    e.preventDefault();
    const pass = {
      passId: `GP-${Math.floor(1000 + Math.random() * 9000)}`,
      studentName: currentUser.name,
      rollNumber: currentUser.rollNumber,
      room: currentUser.hostelRoom,
      reason: gatePassReason,
      returnTime: gatePassReturnDate,
      issuedAt: new Date().toLocaleString(),
      status: 'APPROVED (Warden Auto-Clearance)',
    };
    setGeneratedPass(pass);
    setIsGatePassModalOpen(false);

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#10b981'],
      });
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                Campus Logistics & Mobility
              </span>
              <span className="text-xs text-slate-300 font-medium flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-indigo-400" />
                Live GPS Telemetry & Hostel Portal
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              Smart Transport & Hostel Services
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Real-time campus transit shuttles, bus ETAs, hostel room allocation, and digital gate pass authorization.
            </p>
          </div>

          <button
            onClick={() => setIsGatePassModalOpen(true)}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 shrink-0"
          >
            <FileCheck className="w-4 h-4" />
            Request Night / Weekend Gate Pass
          </button>
        </div>
      </div>

      {/* Grid: Live Bus Tracking vs Hostel Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Campus Bus Fleet Radar (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Bus className="w-5 h-5 text-indigo-400" />
                Live Campus Transit Tracking
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Automated telemetry updated every 8 seconds</p>
            </div>

            {/* Route selector pills */}
            <div className="flex gap-2">
              {busRoutes.map(b => (
                <button
                  key={b.id}
                  onClick={() => setSelectedRouteId(b.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedRouteId === b.id
                      ? 'bg-indigo-600 text-white shadow'
                      : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {b.routeNumber}
                </button>
              ))}
            </div>
          </div>

          {/* Active Bus Telemetry Card */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900/40">
                  {activeBus.vehicleNumber}
                </span>
                <h3 className="font-bold text-white text-base mt-1">{activeBus.routeName}</h3>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-mono">Arriving at Gate 1 in</p>
                  <p className="text-xl font-extrabold text-emerald-400 font-mono">
                    ~{activeBus.etaMinutes} MINS
                  </p>
                </div>
                <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs">
              <div>
                <span className="text-slate-500 text-[10px]">Current Transit Speed</span>
                <p className="font-mono text-slate-200 mt-0.5">{activeBus.speedKmH} km/h</p>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Seat Occupancy</span>
                <p className="font-mono text-slate-200 mt-0.5">{activeBus.occupiedSeats} / {activeBus.capacity} Seats</p>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Next Scheduled Stop</span>
                <p className="text-slate-200 truncate mt-0.5">{activeBus.nextStop.split('(')[0]}</p>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Assigned Driver</span>
                <p className="text-indigo-300 font-medium mt-0.5">{activeBus.driverName}</p>
              </div>
            </div>

            {/* Route Stops Timeline */}
            <div className="pt-2 border-t border-slate-800/80">
              <p className="text-xs font-semibold text-slate-300 mb-3">Transit Route Waypoints:</p>
              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                {activeBus.stops.map((stop, i) => (
                  <div key={i} className="relative flex items-center justify-between text-xs">
                    <div
                      className={`absolute -left-6 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        stop.passed
                          ? 'bg-emerald-500 border-emerald-300'
                          : 'bg-slate-950 border-indigo-500 ring-2 ring-indigo-500/20'
                      }`}
                    />
                    <span className={stop.passed ? 'text-slate-400 line-through' : 'text-slate-200 font-semibold'}>
                      {stop.name}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">{stop.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Hostel Accommodation & Gate Pass (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Hostel Room Allotment Card */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Home className="w-4 h-4 text-indigo-400" />
              Hostel Accommodation Details
            </h3>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Allotted Room:</span>
                <span className="text-white font-bold">{currentUser.hostelRoom}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Hostel Block:</span>
                <span className="text-slate-200">Aryabhatta Hostel (Block B)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Chief Warden:</span>
                <span className="text-slate-200">Dr. R. K. Mishra</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Curfew Timing:</span>
                <span className="text-amber-400 font-mono font-bold">09:30 PM Strictly</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Mess Facility:</span>
                <span className="text-emerald-400">Registered (Central Mess 2)</span>
              </div>
            </div>
          </div>

          {/* Gate Pass Status Preview */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-400" />
              Active Night Gate Pass
            </h3>

            {generatedPass ? (
              <div className="bg-emerald-950/20 border border-emerald-500/30 p-4 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-mono text-emerald-400 font-bold">{generatedPass.passId}</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                    VALID
                  </span>
                </div>
                <p className="text-slate-300"><strong>Reason:</strong> {generatedPass.reason}</p>
                <p className="text-slate-400">Return Before: <strong>{generatedPass.returnTime}</strong></p>
                <p className="text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-800">
                  Approved by Warden Office System
                </p>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-500 text-xs">
                <p>No active gate pass requested.</p>
                <p className="text-[11px] text-slate-600 mt-1">Tap above to generate for weekend leave.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* REQUEST GATE PASS MODAL */}
      {isGatePassModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-indigo-400" />
                Hostel Gate Pass Application
              </h3>
              <button
                onClick={() => setIsGatePassModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleApplyGatePass} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Reason for Gate Pass:</label>
                <input
                  type="text"
                  value={gatePassReason}
                  onChange={e => setGatePassReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Expected Return Date & Time:</label>
                <input
                  type="text"
                  value={gatePassReturnDate}
                  onChange={e => setGatePassReturnDate(e.target.value)}
                  placeholder="e.g. 2026-09-28 08:00 PM"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="bg-indigo-950/20 border border-indigo-800/30 p-3 rounded-xl text-slate-300 text-[11px]">
                Parent SMS notification will be automatically dispatched to registered phone number upon campus gate checkout.
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsGatePassModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md shadow-indigo-600/30"
                >
                  Issue Digital Pass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
