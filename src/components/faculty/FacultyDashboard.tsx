import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Users,
  Radio,
  Camera,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Bell,
  BookOpen,
  Calendar,
  Sparkles,
  MapPin,
  Clock
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const FacultyDashboard: React.FC = () => {
  const {
    currentUser,
    courses,
    attendanceRecords,
    markAttendance,
    facultySessionActive,
    setFacultySessionActive,
    activeCourseId,
    setActiveCourseId
  } = useApp();

  const [announcementText, setAnnouncementText] = useState('');
  const [announcementSent, setAnnouncementSent] = useState(false);

  const activeCourse = courses.find(c => c.id === activeCourseId) || courses[0];

  const handleBroadcastAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementText.trim()) return;
    setAnnouncementSent(true);
    setAnnouncementText('');
    setTimeout(() => setAnnouncementSent(false), 3000);
  };

  const presentCount = attendanceRecords.filter(r => r.status === 'present' || r.status === 'manual_override').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2">
      {/* Faculty Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-400/40 shadow-lg"
            />
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                  {currentUser.id}
                </span>
                <span className="text-xs text-indigo-300 font-medium">{currentUser.designation}</span>
              </div>
              <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
                {currentUser.name}
              </h1>
              <p className="text-xs lg:text-sm text-slate-300 mt-0.5">
                {currentUser.department} • Cabin: {currentUser.cabinNumber}
              </p>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 flex items-center gap-4">
            <div>
              <p className="text-[11px] text-slate-400 font-mono">SmartAttend AI Session Status</p>
              <div className="flex items-center gap-2 mt-0.5">
                <Radio className={`w-3.5 h-3.5 ${facultySessionActive ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
                <span className="text-sm font-bold text-white">
                  {facultySessionActive ? 'Active Biometric Window' : 'Session Paused'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setFacultySessionActive(!facultySessionActive)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                facultySessionActive
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
              }`}
            >
              {facultySessionActive ? 'Close Window' : 'Open Attendance Window'}
            </button>
          </div>
        </div>
      </div>

      {/* Classroom Controller Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Attendance Controller & Student Roster (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                Live Classroom Roster: {activeCourse.code}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Tech Block Room 402 • 10:00 - 11:15 AM</p>
            </div>
            <span className="text-xs px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full font-bold border border-emerald-500/30">
              {presentCount} Present
            </span>
          </div>

          {/* Roster entries */}
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {attendanceRecords.map(rec => (
              <div
                key={rec.id}
                className="bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 flex items-center justify-between transition-all"
              >
                <div>
                  <h4 className="text-sm font-bold text-white">{rec.studentName}</h4>
                  <p className="text-xs text-slate-400 font-mono">{rec.rollNumber}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {rec.date} at {rec.time} • Method: {rec.verificationMethod}
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                      rec.status === 'present'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : rec.status === 'manual_override'
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {rec.status === 'present' ? 'Geo+Face Verified' : rec.status}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">
                    Landmarks Score: {rec.faceConfidence}%
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Faculty Manual Override Action */}
          <div className="pt-3 border-t border-slate-800/80 bg-indigo-950/20 p-3 rounded-2xl border border-indigo-900/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-indigo-300 flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5" />
                Faculty Manual Exception Override
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Tamper-Proof Audit Enforced</span>
            </div>
            <p className="text-xs text-slate-400 mb-2">
              Manually correct attendance for absent student with formal department justification.
            </p>
            <button
              onClick={() => {
                markAttendance({
                  studentId: 'STU-9011',
                  studentName: 'Zoya Khan',
                  rollNumber: '0827CS221088',
                  courseId: activeCourse.code,
                  courseName: activeCourse.name,
                  facultyId: currentUser.id,
                  date: new Date().toISOString().split('T')[0],
                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  status: 'manual_override',
                  verificationMethod: 'manual_faculty',
                  locationVerified: true,
                  faceConfidence: 100,
                  livenessVerified: true,
                  notes: 'Faculty manual exemption: Authorized university research paper presentation',
                });
              }}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-bold border border-slate-700 transition-all"
            >
              + Grant Manual Exemption for Zoya Khan (Research Duty)
            </button>
          </div>
        </div>

        {/* Right Column: Assigned Courses & Broadcast Announcements (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Courses handled */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              Assigned Courses (Semester 6)
            </h3>

            <div className="space-y-3">
              {courses.slice(0, 2).map(c => (
                <div key={c.id} className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900/40">
                        {c.code}
                      </span>
                      <h4 className="font-bold text-white text-xs mt-1">{c.name}</h4>
                    </div>
                    <span className="text-xs font-mono text-emerald-400 font-bold">
                      {c.attendancePercent}% Avg
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>{c.room}</span>
                    <span>{c.totalClasses} Lectures Scheduled</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Broadcast Announcement to Students */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" />
              Broadcast Classroom Announcement
            </h3>

            <form onSubmit={handleBroadcastAnnouncement} className="space-y-3">
              <textarea
                rows={3}
                value={announcementText}
                onChange={e => setAnnouncementText(e.target.value)}
                placeholder="Broadcast a message directly to all students enrolled in CS601 (e.g. Lab assignment deadline extended to Friday)..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
              />

              {announcementSent && (
                <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Broadcast successfully dispatched to 64 enrolled students!
                </div>
              )}

              <button
                type="submit"
                disabled={!announcementText.trim()}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all"
              >
                Send Classroom Push Broadcast
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
