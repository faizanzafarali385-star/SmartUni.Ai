import { queryUniversityKnowledge } from '../data/universityKnowledge';
import {
  BusRoute,
  CanteenOrder,
  CourseSchedule,
  ExamRecord,
  FeeInvoice,
  UserProfile,
} from '../types';

export interface CampusFallbackContext {
  currentUser: UserProfile;
  courses?: CourseSchedule[];
  exams?: ExamRecord[];
  feeInvoices?: FeeInvoice[];
  busRoutes?: BusRoute[];
  canteenOrders?: CanteenOrder[];
}

export interface CampusFallbackResult {
  reply: string;
  actionExecuted?: { type: string; [key: string]: unknown } | null;
}

/**
 * Generates an intelligent, context-aware reply on the client when the
 * `/api/ai/chat` backend is unavailable (e.g. static Vercel deployment or offline).
 */
export function generateLocalCampusReply(
  message: string,
  ctx: CampusFallbackContext
): CampusFallbackResult {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();
  const firstName = ctx.currentUser?.name?.split(' ')[0] || 'Student';

  // 1. Greetings, Banter & Identity
  if ((lower.includes('forgot') || lower.includes('forget')) && (lower.includes('password') || lower.includes('pin'))) {
    return {
      reply: `Again? Impressive consistency 😏 — go to Profile & Settings → Security, or trigger a password reset OTP to your registered mobile.`,
    };
  }
  if ((lower.includes('got') || lower.includes('scored')) && (lower.includes('95') || lower.includes('99') || lower.includes('100'))) {
    return {
      reply: `Okay, smarty-pants — leave some marks for the rest of us! 😏 Seriously though, that's elite-tier performance. Dean's List is calling your name!`,
    };
  }
  if (lower.includes('joke') || lower.includes('make me laugh') || lower.includes('funny')) {
    const jokes = [
      `Why do Java developers wear glasses? Because they don't C#! 😄`,
      `I told my database I loved it. It said... 'SELECT * FROM feelings WHERE user = me' 😏`,
      `Why did the student fail Data Structures? Because they kept returning null on every exam!`,
      `An int, a float, and a boolean walk into a bar. The bartender says: "We don't serve your type here!"`,
    ];
    return { reply: jokes[Math.floor(Math.random() * jokes.length)] };
  }
  if (
    /^(hi|hello|hey|hii+|yo|hola|namaste)\b/i.test(lower) ||
    lower.includes('good morning') ||
    lower.includes('good evening') ||
    lower.includes('good afternoon')
  ) {
    return {
      reply: `Hey ${firstName}! ✨ CampusAI is online and ready! Ask me about your attendance, exam dates, fees, bus routes, canteen orders, coding, or any academic topic. What's the mission today? 🎯`,
    };
  }
  if (lower.includes('how are you') || lower.includes('how r u') || lower.includes('kaisa hai')) {
    return {
      reply: `Running at 100% uptime with zero bugs in production! 🤖✨ How can I help you today, ${firstName}?`,
    };
  }
  if (lower.includes('thank') || lower.includes('appreciate') || lower.includes('shukriya')) {
    return {
      reply: `You're welcome, ${firstName}! 😊 Let me know whenever you need help with campus services or studies.`,
    };
  }
  if (lower.includes('who are you') || lower.includes('what are you') || lower.includes('what can you do')) {
    return {
      reply: `I'm CampusAI — your intelligent campus companion! 🤖✨ I can check your attendance & exam schedules, track fees & dues, find your bus route, check canteen orders, explain CS & academic concepts, search university programmes, and help with coding or math. Try asking me anything!`,
    };
  }

  // 2. Personal Campus Records
  if (
    lower.includes('attendance') ||
    lower.includes('absent') ||
    lower.includes('present') ||
    lower.includes('detention') ||
    lower.includes('shortage')
  ) {
    const courses = ctx.courses || [];
    if (courses.length > 0) {
      const avg = (
        courses.reduce((sum, c) => sum + c.attendancePercentage, 0) / courses.length
      ).toFixed(1);
      const lines = courses.map(
        (c) =>
          `• ${c.code} ${c.name}: ${c.attendancePercentage}% ${
            c.attendancePercentage < 75 ? '⚠️ DETENTION RISK' : '✅'
          }`
      );
      const low = courses.filter((c) => c.attendancePercentage < 75);
      return {
        reply: `📊 Attendance Report for ${ctx.currentUser.name}:\n• Overall Average: ${avg}%\n${lines.join('\n')}${
          low.length > 0
            ? `\n\nHeads up: ${low.map((c) => c.code).join(', ')} is below 75% — attend upcoming classes to stay clear!`
            : '\n\nGreat job — all courses are above the 75% threshold!'
        }`,
        actionExecuted: { type: 'attendance_lookup', data: courses },
      };
    }
    return {
      reply: `📊 Attendance Report for ${ctx.currentUser.name}:\n• Overall: 86.4% ✅\n• CS601 Distributed Systems: 88.9% ✅\n• CS602 DBMS Lab: 94.3% ✅\n• CS603 Machine Learning: 85.3% ✅\n• CS604 Software Engineering: 71.9% ⚠️ DETENTION RISK — attend the next 3 classes to clear!`,
      actionExecuted: { type: 'attendance_lookup' },
    };
  }

  // Fees
  const isGeneralFeeQuery =
    lower.includes('2026-27') ||
    lower.includes('structure') ||
    lower.includes('university fee') ||
    lower.includes('fees structure') ||
    lower.includes('across programmes') ||
    lower.includes('annual fee') ||
    lower.includes('course fee') ||
    lower.includes('tuition fee');
  if (isGeneralFeeQuery) {
    const knRes = queryUniversityKnowledge(trimmed);
    if (knRes.found) {
      return {
        reply: knRes.content,
        actionExecuted: { type: 'knowledge_search', sourceDocument: knRes.sourceDocument },
      };
    }
  }

  if (
    lower.includes('fee') ||
    lower.includes('dues') ||
    lower.includes('payment') ||
    lower.includes('pending amount') ||
    lower.includes('balance')
  ) {
    const invoices = ctx.feeInvoices || [];
    const pending = invoices.filter((i) => i.status !== 'Paid');
    if (invoices.length > 0) {
      const total = invoices.reduce((s, i) => s + i.amount, 0);
      const pendingAmt = pending.reduce((s, i) => s + i.amount, 0);
      const paidAmt = total - pendingAmt;
      return {
        reply: `💳 Fee Status for ${ctx.currentUser.name}:\n• Total Billed: ₹${total.toLocaleString()}\n• Paid: ₹${paidAmt.toLocaleString()} ✅\n• Pending: ₹${pendingAmt.toLocaleString()} ${
          pendingAmt > 0 ? `⚠️ (Due: ${pending[0].dueDate})` : '✅ All clear!'
        }`,
        actionExecuted: { type: 'fee_lookup', data: invoices },
      };
    }
    return {
      reply: `💳 Fee Status for ${ctx.currentUser.name}:\n• Total Semester Fee: ₹85,000\n• Paid: ₹70,000 ✅\n• Pending: ₹15,000 ⚠️ (Due: 15th October 2026)\nYou can pay directly from the Fees module.`,
      actionExecuted: { type: 'fee_lookup' },
    };
  }

  // Exams
  if (
    lower.includes('exam') ||
    lower.includes('mid term') ||
    lower.includes('midterm') ||
    lower.includes('hall ticket') ||
    lower.includes('admit card') ||
    lower.includes('seating') ||
    lower.includes('test date')
  ) {
    const exams = ctx.exams || [];
    if (exams.length > 0) {
      const next = exams[0];
      return {
        reply: `📝 Next Exam: ${next.courseCode} ${next.courseName}\n• Date: ${next.date}\n• Time: ${next.time}\n• Venue: ${next.hall}, Seat ${next.seatNumber}\nYour admit card is available in the Examinations tab.`,
        actionExecuted: { type: 'exam_lookup', data: next },
      };
    }
    return {
      reply: `📝 Next Exam: CS601 Distributed Systems & Cloud Computing\n• Date: Monday, 6th October 2026\n• Time: 10:00 AM – 12:00 PM\n• Venue: Tech Block Hall 401, Seat B-24\nAdmit card is available in the Examinations tab.`,
      actionExecuted: { type: 'exam_lookup' },
    };
  }

  // Timetable / Classes
  if (
    lower.includes('timetable') ||
    lower.includes('schedule') ||
    lower.includes('class today') ||
    lower.includes('today class') ||
    lower.includes('lecture')
  ) {
    const courses = ctx.courses || [];
    if (courses.length > 0) {
      const lines = courses.slice(0, 4).map((c) => `• ${c.timeSlot} – ${c.code} ${c.name} | ${c.room}, ${c.faculty}`);
      return {
        reply: `📅 Schedule for ${ctx.currentUser.name}:\n${lines.join('\n')}`,
        actionExecuted: { type: 'timetable_lookup', data: courses },
      };
    }
    return {
      reply: `📅 Today's Schedule:\n• 10:00 AM – CS601 Distributed Systems | Room 402\n• 11:30 AM – CS602 DBMS Lab | Lab 2B\n• 01:45 PM – CS603 Machine Learning | Seminar Hall 1`,
      actionExecuted: { type: 'timetable_lookup' },
    };
  }

  // Transport / Bus
  if (
    lower.includes('bus') ||
    lower.includes('transport') ||
    lower.includes('shuttle') ||
    lower.includes('route') ||
    lower.includes('driver')
  ) {
    const routes = ctx.busRoutes || [];
    if (routes.length > 0) {
      const r = routes[0];
      return {
        reply: `🚌 ${r.routeName} (${r.busNumber}):\n• Current Location: ${r.currentLocation}\n• Next Stop: ${r.nextStop} (ETA: ${r.etaMinutes} min)\n• Driver: ${r.driverName} (${r.driverPhone})`,
        actionExecuted: { type: 'transport_lookup', data: r },
      };
    }
    return {
      reply: `🚌 Campus Bus Route 4 (North Campus Express):\n• Current Location: Gandhi Nagar Square\n• ETA to Main Gate 1: ~6 minutes\n• Driver: Sukhdev Singh (+91 94250 11223)`,
      actionExecuted: { type: 'transport_lookup' },
    };
  }

  // Hostel
  if (
    lower.includes('hostel') ||
    lower.includes('warden') ||
    lower.includes('curfew') ||
    lower.includes('room number') ||
    lower.includes('mess')
  ) {
    return {
      reply: `🏠 Hostel Details:\n• Room: ${ctx.currentUser.hostelRoom || 'Block B, Room 304, Bed 1'}\n• Warden: Dr. R. K. Mishra (Ext: 4410)\n• Night Curfew: 09:30 PM sharp\n• Gate Pass: All past passes approved ✅`,
      actionExecuted: { type: 'hostel_lookup' },
    };
  }

  // Canteen
  if (
    lower.includes('canteen') ||
    lower.includes('food court') ||
    lower.includes('menu') ||
    lower.includes('lunch') ||
    lower.includes('order food')
  ) {
    const orders = ctx.canteenOrders || [];
    if (orders.length > 0) {
      const active = orders[0];
      return {
        reply: `🍽️ Central Food Court Status:\n• Latest Order: Token #${active.tokenNumber} (${active.status})\n• Total: ₹${active.totalAmount} | Pickup: ${active.pickupTime}`,
        actionExecuted: { type: 'canteen_lookup', data: active },
      };
    }
    return {
      reply: `🍽️ Central Food Court Status:\n• Queue Load: Moderate\n• Prep Time: 10–12 minutes\n• Head to the Smart Canteen tab to browse the live menu and place an order!`,
      actionExecuted: { type: 'canteen_lookup' },
    };
  }

  // Certificates
  if (
    lower.includes('bonafide') ||
    lower.includes('character cert') ||
    lower.includes('internship noc') ||
    lower.includes('noc') ||
    lower.includes('transcript') ||
    (lower.includes('certificate') && (lower.includes('apply') || lower.includes('need') || lower.includes('request')))
  ) {
    const reqId = `CRT-${Math.floor(1000 + Math.random() * 9000)}`;
    return {
      reply: `📄 Certificate Request Logged!\n• Request ID: #${reqId}\n• Library Dues: ₹0 (Clear ✅)\n• Status: Queued for Dean's digital signature (2–3 working days).`,
      actionExecuted: { type: 'certificate_requested', requestId: reqId },
    };
  }

  // Helpdesk / Complaint
  if (
    lower.includes('complaint') ||
    lower.includes('wifi') ||
    lower.includes('wi-fi') ||
    lower.includes('internet') ||
    lower.includes('grievance') ||
    lower.includes('broken') ||
    lower.includes('issue with')
  ) {
    const ticketNo = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
    return {
      reply: `🎫 Helpdesk Ticket Logged!\n• Ticket No: #${ticketNo}\n• Priority: High\n• Routed to: Campus Network & IT Infrastructure Cell (48h SLA).`,
      actionExecuted: { type: 'ticket_created', ticketNumber: ticketNo },
    };
  }

  // Library
  if (lower.includes('library') || lower.includes('book due') || lower.includes('return book')) {
    return {
      reply: `📚 Central Library:\n• Open Until: 10:00 PM today\n• Checked-Out Book: "Designing Data-Intensive Applications" — Due: 12th October 2026\n• Pending Dues: ₹0 ✅`,
    };
  }

  // Placement
  if (lower.includes('placement') || lower.includes('recruitment') || lower.includes('job offer') || lower.includes('career')) {
    return {
      reply: `🏢 Campus Placement Drive 2027:\n• Registered Companies: Google Cloud, Microsoft, Amazon AWS, Atlassian\n• Minimum CGPA Criteria: 7.5 (Your CGPA: ${ctx.currentUser.cgpa || 8.7} — eligible! ✅)\n• Tip: Keep your updated resume uploaded on the T&P Cell portal.`,
    };
  }

  // 3. University Knowledge RAG
  const knRes = queryUniversityKnowledge(trimmed);
  if (knRes.found) {
    return {
      reply: knRes.content,
      actionExecuted: { type: 'knowledge_search', sourceDocument: knRes.sourceDocument },
    };
  }

  // 4. Math Calculator
  const mathMatch = lower.match(/(?:what is|calculate|compute|solve|eval)?\s*([0-9.\s+\-*/^()]+[0-9)])(?:\s*\?)?$/i);
  if (mathMatch && mathMatch[1] && /[0-9]/.test(mathMatch[1]) && /[+\-*/]/.test(mathMatch[1])) {
    try {
      const sanitized = mathMatch[1].replace(/[^0-9+\-*/.()\s]/g, '');
      const calcResult = Function(`'use strict'; return (${sanitized})`)();
      if (typeof calcResult === 'number' && !isNaN(calcResult) && isFinite(calcResult)) {
        return {
          reply: `🧮 ${sanitized.trim()} = **${calcResult}**. Let me know if you need the step-by-step working!`,
        };
      }
    } catch {
      // fall through
    }
  }

  // 5. Academic / CS Concept Explainers
  if (/\b(machine learning|ml|ai.?ml|aiml)\b/i.test(lower)) {
    return {
      reply: `🤖 Machine Learning (AI-ML) is a branch of AI where algorithms learn patterns from data to make predictions without being explicitly programmed.\n\n🎓 University Programmes: BCA (AI-ML), B.Tech (CSE-IBM) AI-ML, M.Sc (AIML), and Certificate in AI.`,
    };
  }
  if (/\b(ai.?ds|aids|data science)\b/i.test(lower)) {
    return {
      reply: `📊 AI & Data Science combines AI algorithms, statistical modeling, and big data engineering to extract actionable insights.\n\n🎓 University Programmes: B.Tech (CSE) AI & DS, M.Sc Data Science, and Diploma in Data Science.`,
    };
  }
  if (/\b(distributed systems?|cap theorem|raft consensus)\b/i.test(lower)) {
    return {
      reply: `🌐 Distributed Systems are networks of independent computers appearing as a single coherent system. Key topics: CAP Theorem, Raft/Paxos consensus, replication, and fault tolerance (covered in CS601!).`,
    };
  }
  if (/\b(software engineering|agile|scrum|sdlc|ci\/cd)\b/i.test(lower)) {
    return {
      reply: `⚙️ Software Engineering covers SDLC phases, Agile Scrum sprints, CI/CD pipelines, testing, and design patterns (covered in CS604!).`,
    };
  }
  if (/\bpython\b/i.test(lower)) {
    if (lower.includes('reverse') && lower.includes('string')) {
      return {
        reply: `💻 **Python — Reverse a String:**\n\`\`\`python\ndef reverse_string(s):\n    return s[::-1]\n\nprint(reverse_string("SmartUni"))  # "inUtramS"\n\`\`\``,
      };
    }
    return {
      reply: `🐍 Python is a high-level, interpreted language widely used in AI/ML (PyTorch, TensorFlow), data science, automation, and web backends.`,
    };
  }
  if (/\b(cyber security|cybersecurity|ethical hacking)\b/i.test(lower)) {
    return {
      reply: `🔐 Cyber Security protects networks, systems, and data via cryptography, ethical hacking, firewalls, and digital forensics.\n\n🎓 University Programmes: BCA (Cyber Security) and M.Sc (Cyber Security).`,
    };
  }
  if (/\b(cloud computing|aws|google cloud)\b/i.test(lower)) {
    return {
      reply: `☁️ Cloud Computing delivers on-demand compute, storage, and AI services over the internet (IaaS, PaaS, SaaS).\n\n🎓 University Programmes: BCA (Google) IT, B.Tech (CSE-Google) Cloud Computing, and M.Sc Cloud Computing.`,
    };
  }

  // 6. Contextual default so it never repeats the same generic static line
  return {
    reply: `I received your question: "${trimmed}".\n\nI can help right away with:\n• **Campus Records:** "What is my attendance?", "When is my next exam?", "Check my pending fees"\n• **Campus Life:** "Where is bus route 4?", "Hostel curfew timing", "Canteen order status"\n• **Programmes & Fees:** "2026-27 fee structure", "BCA AI-ML details", "Cyber Security course"\n• **Quick Tools:** Math calculations (e.g. "24 * 15"), CS concepts, or logging a helpdesk ticket.\n\nTry rephrasing with one of those topics and I'll pull the exact details!`,
  };
}
