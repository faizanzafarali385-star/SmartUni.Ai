import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  BookOpen,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Download,
  User,
  GraduationCap,
  FileCheck,
  Building
} from 'lucide-react';

export const AcademicsView: React.FC = () => {
  const { courses, exams, currentUser } = useApp();
  const [selectedDay, setSelectedDay] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday'>('Monday');
  const [showHallTicketModal, setShowHallTicketModal] = useState(false);

  // Overall attendance calculation
  const totalClasses = courses.reduce((a, b) => a + b.totalClasses, 0);
  const attendedClasses = courses.reduce((a, b) => a + b.attendedClasses, 0);
  const aggregateAttendance = ((attendedClasses / totalClasses) * 100).toFixed(1);

  const days: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday')[] = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                Academic Portal • Semester 6
              </span>
              <span className="text-xs text-slate-300 font-medium">
                B.Tech Computer Science & Engineering
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              Curriculum, Attendance & Examinations
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Course syllabus tracking, weekly timetable, attendance thresholds, and examination schedules.
            </p>
          </div>

          <button
            onClick={() => setShowHallTicketModal(true)}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 shrink-0"
          >
            <FileCheck className="w-4 h-4" />
            Download Mid-Term Hall Ticket
          </button>
        </div>
      </div>

      {/* Aggregate Stats & Detention Warning Alert */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-4 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl flex flex-col justify-between">
          <div>
            <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Attendance Overview</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-4xl font-extrabold text-white font-mono">{aggregateAttendance}%</span>
              <span className="text-xs text-emerald-400 font-bold">Good Standing</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Attended {attendedClasses} out of {totalClasses} scheduled lectures across 5 registered subjects.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>University Minimum Bar:</span>
              <span className="text-slate-200 font-bold">75.0%</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Detention Threshold:</span>
              <span className="text-rose-400 font-bold">&lt; 75.0%</span>
            </div>
          </div>
        </div>

        {/* Warning Callout Box for CS604 */}
        <div className="md:col-span-8 bg-amber-950/20 border border-amber-500/30 rounded-3xl p-5 shadow-2xl flex flex-col justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-amber-300 text-sm">Attendance Shortage Alert: CS604 Software Engineering</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/30 text-amber-200 font-bold">
                  71.9% ATTENDANCE
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Your current attendance for CS604 is <strong>71.9% (23/32 classes)</strong>, which is currently below the mandatory 75% exam eligibility threshold.
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-amber-500/20 bg-slate-950/60 p-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="text-slate-300">
              💡 <strong>Recovery Calculation:</strong> You need to attend the next <strong>3 consecutive lectures</strong> without missing to elevate your attendance to <strong>76.4%</strong>.
            </div>
            <span className="px-3 py-1 bg-amber-500/20 text-amber-300 font-mono text-xs rounded-xl font-bold border border-amber-500/30 shrink-0">
              Next Class: Tomorrow 9:00 AM
            </span>
          </div>
        </div>
      </div>

      {/* Courses List Grid */}
      <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-400" />
          Enrolled Subjects & Syllabus Completion
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map(course => (
            <div
              key={course.id}
              className="bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 shadow space-y-3 transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-900/40">
                    {course.code}
                  </span>
                  <h3 className="font-bold text-white text-sm mt-1">{course.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{course.faculty}</p>
                </div>
                <span
                  className={`text-xs font-mono font-bold px-2 py-1 rounded-xl ${
                    course.attendancePercent < 75
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {course.attendancePercent}%
                </span>
              </div>

              {/* Progress bars */}
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-slate-400 text-[11px] mb-1">
                    <span>Syllabus Covered</span>
                    <span className="text-slate-200 font-mono">{course.syllabusCovered}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${course.syllabusCovered}%` }}
                    />
                  </div>
                </div>

                <div className="flex justify-between text-slate-400 text-[11px] pt-1 border-t border-slate-800">
                  <span>Room: {course.room}</span>
                  <span>Credits: {course.credits}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Timetable & Examination Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Interactive Timetable */}
        <div className="lg:col-span-7 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-400" />
              Weekly Class Schedule
            </h2>

            {/* Day Selector Pills */}
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {days.map(d => (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                    selectedDay === d
                      ? 'bg-indigo-600 text-white shadow'
                      : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {d.substring(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Timetable slots */}
          <div className="space-y-3">
            {(
              selectedDay === 'Monday'
                ? [
                    { time: '10:00 AM - 11:15 AM', code: 'CS601', title: 'Distributed Systems & Cloud Computing', room: 'Room 402 - Tech Block', faculty: 'Prof. Rajesh Sharma', active: true },
                    { time: '11:30 AM - 12:45 PM', code: 'CS602', title: 'Database Management & Advanced SQL', room: 'Lab 2B - IT Center', faculty: 'Dr. Arvind Mehra', active: false },
                    { time: '01:45 PM - 03:00 PM', code: 'CS603', title: 'Machine Learning & Deep Neural Networks', room: 'Seminar Hall 1', faculty: 'Prof. Ananya Sen', active: false },
                    { time: '03:15 PM - 04:30 PM', code: 'CS605', title: 'Information Security & Cryptography', room: 'Room 401 - Tech Block', faculty: 'Dr. Neha Saxena', active: false },
                  ]
                : selectedDay === 'Tuesday'
                ? [
                    { time: '09:00 AM - 10:15 AM', code: 'CS604', title: 'Software Engineering & Agile Architectures', room: 'Room 305 - Main Block', faculty: 'Prof. Vikas Gupta', active: false },
                    { time: '10:30 AM - 11:45 AM', code: 'CS601', title: 'Distributed Systems & Cloud Computing', room: 'Room 402 - Tech Block', faculty: 'Prof. Rajesh Sharma', active: false },
                    { time: '01:30 PM - 03:30 PM', code: 'CS603L', title: 'Machine Learning Practical Hands-on Lab', room: 'AI Lab 3 - Tech Block', faculty: 'Prof. Ananya Sen', active: false },
                  ]
                : selectedDay === 'Wednesday'
                ? [
                    { time: '10:00 AM - 11:15 AM', code: 'CS602', title: 'Database Management & Advanced SQL', room: 'Lab 2B - IT Center', faculty: 'Dr. Arvind Mehra', active: false },
                    { time: '11:30 AM - 12:45 PM', code: 'CS604', title: 'Software Engineering & Agile Architectures', room: 'Room 305 - Main Block', faculty: 'Prof. Vikas Gupta', active: false },
                    { time: '02:00 PM - 03:15 PM', code: 'CS605', title: 'Information Security & Cryptography', room: 'Room 401 - Tech Block', faculty: 'Dr. Neha Saxena', active: false },
                  ]
                : selectedDay === 'Thursday'
                ? [
                    { time: '09:30 AM - 11:30 AM', code: 'CS601L', title: 'Distributed Cloud Systems Lab', room: 'Lab 1A - Main Block', faculty: 'Prof. Rajesh Sharma', active: false },
                    { time: '01:45 PM - 03:00 PM', code: 'CS603', title: 'Machine Learning & Deep Neural Networks', room: 'Seminar Hall 1', faculty: 'Prof. Ananya Sen', active: false },
                    { time: '03:15 PM - 04:30 PM', code: 'CS602', title: 'Advanced Database Systems', room: 'Room 402 - Tech Block', faculty: 'Dr. Arvind Mehra', active: false },
                  ]
                : [
                    { time: '10:00 AM - 11:15 AM', code: 'CS604', title: 'Software Engineering & Capstone Project Review', room: 'Room 305 - Main Block', faculty: 'Prof. Vikas Gupta', active: false },
                    { time: '11:30 AM - 12:45 PM', code: 'CS605', title: 'Information Security & Network Defense', room: 'Room 401 - Tech Block', faculty: 'Dr. Neha Saxena', active: false },
                    { time: '02:00 PM - 04:00 PM', code: 'SEM6', title: 'Industry Mentor Tech Talk / Research Colloquium', room: 'Auditorium 2', faculty: 'Dean Dr. Sunita Verma', active: false },
                  ]
            ).map((slot, i) => (
              <div
                key={i}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  slot.active
                    ? 'bg-indigo-950/40 border-indigo-500/50 shadow-lg shadow-indigo-950/50'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900/40">
                      {slot.code}
                    </span>
                    <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {slot.time}
                    </span>
                    {slot.active && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Current Lecture
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-white text-sm">{slot.title}</h4>
                  <p className="text-xs text-slate-400">{slot.faculty}</p>
                </div>

                <div className="text-xs text-slate-400 flex items-center gap-1 sm:self-center font-mono">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                  {slot.room}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Examination Schedule */}
        <div className="lg:col-span-5 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-400" />
              Examination Roster
            </h2>
            <span className="text-xs font-mono text-indigo-300 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-800/40">
              October 2026
            </span>
          </div>

          <div className="space-y-3">
            {exams.map(exam => (
              <div
                key={exam.id}
                className="bg-slate-950/60 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 shadow space-y-2 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900/40">
                      {exam.courseCode}
                    </span>
                    <h4 className="font-bold text-white text-xs mt-1">{exam.courseName}</h4>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      exam.status === 'Upcoming'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {exam.status === 'Upcoming' ? 'Upcoming Exam' : `Marks: ${exam.obtainedMarks}/${exam.maxMarks} (${exam.grade})`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800 font-mono text-[11px]">
                  <div>Date: <strong className="text-slate-200">{exam.date}</strong></div>
                  <div>Time: <strong className="text-slate-200">{exam.time}</strong></div>
                  <div>Hall: <strong className="text-indigo-300">{exam.hallNumber}</strong></div>
                  <div>Seat No: <strong className="text-indigo-300">{exam.seatNumber}</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HALL TICKET MODAL */}
      {showHallTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-indigo-400" />
                Mid-Term Admit Card / Hall Ticket
              </h3>
              <button
                onClick={() => setShowHallTicketModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="bg-white text-slate-900 p-6 rounded-2xl border-4 border-indigo-900/20 space-y-4 font-sans text-xs">
              <div className="text-center border-b pb-2">
                <h4 className="font-extrabold text-sm uppercase text-indigo-950">SMART UNIVERSITY</h4>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Mid-Semester Examination • October 2026</p>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={currentUser.avatar}
                  alt="Student"
                  className="w-16 h-16 rounded-lg object-cover border"
                />
                <div className="space-y-0.5 text-xs">
                  <p><strong>Candidate Name:</strong> {currentUser.name}</p>
                  <p><strong>Roll Number:</strong> {currentUser.rollNumber}</p>
                  <p><strong>Program:</strong> {currentUser.program}</p>
                  <p><strong>Exam Center:</strong> Tech Block Central Halls</p>
                </div>
              </div>

              <div className="border-t pt-2 space-y-1">
                <p className="font-bold text-indigo-950">Scheduled Papers:</p>
                <div className="bg-slate-50 p-2 rounded border space-y-1 text-[11px]">
                  <p>• Oct 6: CS601 Distributed Systems (Hall 401, Seat B-24)</p>
                  <p>• Oct 8: CS602 Database Management (Hall 202, Seat A-18)</p>
                  <p>• Oct 10: CS603 Machine Learning (Hall 402, Seat C-05)</p>
                </div>
              </div>

              <p className="text-[10px] text-slate-500 italic">
                * Note: Candidate must carry physical student ID card and verify biometric attendance at examination room entrance.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <Download className="w-4 h-4" />
                Print / Save Admit Card
              </button>
              <button
                onClick={() => setShowHallTicketModal(false)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
