import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

// Initialize Gemini Client
let geminiClient: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  } catch (err) {
    console.error('Failed to initialize GoogleGenAI client:', err);
  }
}

// Authorized tools for CampusAI
const attendanceTool: FunctionDeclaration = {
  name: 'get_attendance',
  description: 'Retrieve current student attendance stats, course-wise breakdown, and detention warnings.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      studentId: { type: Type.STRING, description: 'The student ID' },
    },
  },
};

const feeTool: FunctionDeclaration = {
  name: 'get_fee_status',
  description: 'Get pending dues, paid tuition/hostel fee amounts, and upcoming payment deadlines.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      studentId: { type: Type.STRING, description: 'The student ID' },
    },
  },
};

const examTool: FunctionDeclaration = {
  name: 'get_exam_schedule',
  description: 'Get upcoming mid-semester and end-semester examination dates, halls, and seating arrangements.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      semester: { type: Type.INTEGER, description: 'Semester number' },
    },
  },
};

const timetableTool: FunctionDeclaration = {
  name: 'get_timetable',
  description: "Get today's class timetable, room locations, and professor names.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      day: { type: Type.STRING, description: 'Day of week, e.g. Monday' },
    },
  },
};

const transportTool: FunctionDeclaration = {
  name: 'get_transport_info',
  description: 'Get campus bus route details, current stop, ETA, and driver phone.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      routeNumber: { type: Type.STRING, description: 'Route number, e.g. Route 4' },
    },
  },
};

const hostelTool: FunctionDeclaration = {
  name: 'get_hostel_status',
  description: 'Get student hostel room allotment, warden details, and gate curfew rules.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      studentId: { type: Type.STRING, description: 'The student ID' },
    },
  },
};

const helpdeskTool: FunctionDeclaration = {
  name: 'create_helpdesk_ticket',
  description: 'Submit an official university complaint/grievance ticket on behalf of the student.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      subject: { type: Type.STRING, description: 'Short summary of the problem' },
      category: { type: Type.STRING, description: 'Category: Hostel, Academics, Finance, Examinations, IT & Wi-Fi, Campus Infrastructure' },
      description: { type: Type.STRING, description: 'Detailed problem description' },
    },
    required: ['subject', 'description'],
  },
};

const certificateTool: FunctionDeclaration = {
  name: 'request_certificate',
  description: 'Submit an application for Bonafide Certificate, Character Certificate, or Internship NOC.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      certificateType: { type: Type.STRING, description: 'Type: Bonafide Certificate, Character Certificate, Internship NOC, Semester Transcript' },
      purpose: { type: Type.STRING, description: 'Reason for requesting the document' },
    },
    required: ['certificateType', 'purpose'],
  },
};

// University Authoritative Context
const UNIVERSITY_CONTEXT = {
  student: {
    name: 'Faizan Ali',
    id: 'STU-8842',
    rollNumber: '0827CS221045',
    program: 'B.Tech CSE - Semester 6',
    overallAttendance: '86.4%',
    courses: [
      { code: 'CS601', name: 'Distributed Systems', attendance: '88.9%', status: 'Safe' },
      { code: 'CS602', name: 'Database Management', attendance: '94.3%', status: 'Safe' },
      { code: 'CS603', name: 'Machine Learning', attendance: '85.3%', status: 'Safe' },
      { code: 'CS604', name: 'Software Engineering', attendance: '71.9%', status: '⚠️ AT RISK (<75% threshold). Need 3 consecutive classes to recover.' },
      { code: 'CS605', name: 'Info Security', attendance: '86.7%', status: 'Safe' }
    ],
    fees: {
      total: '₹85,000',
      paid: '₹70,000',
      pending: '₹15,000',
      dueDate: '15th October 2026',
      status: 'Partially Paid'
    },
    nextExam: {
      course: 'CS601: Distributed Systems & Cloud Computing',
      type: 'Mid-Semester Examination',
      date: 'Monday, 6th October 2026',
      time: '10:00 AM - 12:00 PM',
      hall: 'Tech Block Room 401',
      seat: 'B-24'
    },
    todayClasses: [
      { time: '10:00 AM - 11:15 AM', code: 'CS601', name: 'Distributed Systems', room: 'Room 402 - Tech Block', faculty: 'Prof. Rajesh Sharma' },
      { time: '11:30 AM - 12:45 PM', code: 'CS602', name: 'Database Management Lab', room: 'Lab 2B - IT Center', faculty: 'Dr. Arvind Mehra' },
      { time: '01:45 PM - 03:00 PM', code: 'CS603', name: 'Machine Learning', room: 'Seminar Hall 1', faculty: 'Prof. Ananya Sen' }
    ],
    hostel: {
      room: 'Block B, Room 304, Bed 1',
      warden: 'Dr. R. K. Mishra (Ext: 4410)',
      curfewTime: '09:30 PM',
      gatePassStatus: 'All past gate passes approved'
    },
    bus: {
      route: 'Route 4 (North Campus Express)',
      currentStop: 'Gandhi Nagar Square',
      eta: '6 minutes to Main Campus Gate 1',
      driver: 'Sukhdev Singh (+91 94250 11223)',
      speed: '34 km/h'
    }
  }
};

// API: Health
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    system: 'SmartUni.Ai Core API Engine',
    geminiEnabled: Boolean(geminiClient),
    timestamp: new Date().toISOString(),
  });
});

// API: CampusAI Chat with Tool Execution
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const { message, history, persona } = req.body;
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    // If Gemini client is active, execute model call with tool declarations & model fallback
    if (geminiClient) {
      const candidateModels = [
        'gemini-flash-latest',
        'gemini-2.5-flash',
        'gemini-3.1-flash-lite',
        'gemini-3.8-flash',
      ];

      const personaTone =
        persona === 'cool_buddy'
          ? 'Adopt a cool, confident, humorous buddy swagger. Use punchy campus flair like "Deal with it!", "Gotchu covered!", "Check this out:", or funny robotic confidence.'
          : persona === 'wise_prof'
          ? 'Adopt a scholarly, wise, and erudite professor persona with thoughtful academic wit, e.g. "An astute academic inquiry, my esteemed scholar..."'
          : persona === 'sparky'
          ? 'Adopt an ultra-energetic, cheery, fast-paced robotic tone full of enthusiasm and positive sparks!'
          : persona === 'comedic'
          ? 'Adopt a comedic standup robot personality with hilarious analogies, clever jokes, and playful humor while keeping factual answers accurate.'
          : 'Be warm, articulate, charismatic, and genuinely helpful.';

      const systemInstruction = `You are CampusAI, the official 3D intelligent voice & digital campus assistant and academic co-pilot for SmartUni.Ai.
Student Profile:
- Name: Faizan Ali (Roll No: 2024-CSE-084)
- Degree: B.Tech Computer Science & Engineering (Semester 6, Year 3), GPA: 8.7
- Overall Attendance: 86.4%
- Course Breakdown:
  * CS601 Distributed Systems & Cloud Computing: 88.2% (Safe)
  * CS602 Database Management Systems Lab: 91.0% (Safe)
  * CS603 Machine Learning & Neural Networks: 85.5% (Safe)
  * CS604 Software Engineering & Agile Practices: 71.9% (DETENTION RISK! Below 75% threshold, needs 3 consecutive lectures to recover)
  * CS605 Cloud Infrastructure Security: 89.1% (Safe)
- Fees: Semester Fee ₹85,000, Paid ₹70,000, Pending Due: ₹15,000 (Deadline: October 15, 2026)
- Next Exam: CS601 Mid-Semester on Monday, 6th October 2026 (10:00 AM - 12:00 PM), Hall: Tech Block 401, Seat: B-24
- Today's Classes:
  * 10:00 AM - 11:15 AM: CS601 Distributed Systems (Room 402, Prof. Rajesh Sharma)
  * 11:30 AM - 12:45 PM: CS602 DBMS Lab (Lab 2B, Dr. Arvind Mehra)
  * 01:45 PM - 03:00 PM: CS603 Machine Learning (Seminar Hall 1, Prof. Ananya Sen)
- Hostel: Block B, Room 304 (Bed 1), Warden: Dr. R. K. Mishra (Ext: 4410), Night Curfew: 09:30 PM
- Campus Bus: Route 4 (North Campus Express), Driver: Sukhdev Singh (+91 94250 11223), Current Location: Gandhi Nagar Square, ETA to Gate 1: 6 mins
- Active Canteen Order: Token #A-104 (Grilled Sandwich + Cold Coffee) at Counter 2, 10-12 mins prep time

Core Directives:
1. ALWAYS answer the student's EXACT question directly, intelligently, and specifically.
2. If asked conceptual, programming, science, math, or study questions (e.g., "what is machine learning", "explain recursion", "solve 25*14", "how to prepare for interviews"), provide a sharp, insightful, and knowledgeable answer.
3. If asked about campus records, cite the real-time data above with high precision.
4. Voice Persona & Tone: ${personaTone}
5. If greeted or engaged in conversation ("who are you", "how are you", "tell a joke"), be warm, articulate, and charismatic with funny witty flair when appropriate.
6. Keep answers articulate and concise (2-4 sentences or clear bullet points) so they sound natural and punchy when spoken aloud by the 3D robot companion.
7. Expressive Audio SFX Cues:
   When delivering jokes or witty punchlines, end with "*Ba-dum-tss!*".
   When expressing amusement or laughter, use "*laughs*".
   When commiserating over sad news (like 71.9% CS604 attendance risk), use "*cries*".
   When playfully frustrated or angry, use "*grrr*".
   When weary, use "*sigh*".
   The 3D robot companion will intercept these cues to play real audio SFX (drum rimshots, laughter, crying, steam growl) without speaking them aloud!`;

      for (const modelName of candidateModels) {
        try {
          // Build contents with optional chat history
          const contents: any[] = [];
          if (Array.isArray(history) && history.length > 0) {
            for (const h of history.slice(-6)) {
              if (h.sender === 'user') {
                contents.push({ role: 'user', parts: [{ text: h.text }] });
              } else if (h.sender === 'assistant' && h.text) {
                contents.push({ role: 'model', parts: [{ text: h.text }] });
              }
            }
          }
          contents.push({ role: 'user', parts: [{ text: message }] });

          const response = await geminiClient.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
              tools: [
                {
                  functionDeclarations: [
                    attendanceTool,
                    feeTool,
                    examTool,
                    timetableTool,
                    transportTool,
                    hostelTool,
                    helpdeskTool,
                    certificateTool,
                  ],
                },
              ],
            },
          });

          const functionCalls = response.functionCalls;
          let actionExecuted: any = null;

          if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];
            const fnName = call.name;
            const fnArgs = call.args || {};

            let toolOutput = '';
            if (fnName === 'get_attendance') {
              actionExecuted = { type: 'attendance_lookup', data: UNIVERSITY_CONTEXT.student.courses };
              toolOutput = `Your overall attendance is 86.4%. 4 courses are in the safe zone, but CS604 (Software Engineering) is at 71.9% which is below the 75% detention threshold. You must attend the next 3 consecutive lectures to regain eligibility.`;
            } else if (fnName === 'get_fee_status') {
              actionExecuted = { type: 'fee_lookup', data: UNIVERSITY_CONTEXT.student.fees };
              toolOutput = `Total semester fee is ₹85,000. You have paid ₹70,000 with a remaining balance of ₹15,000 due by October 15, 2026. You can pay securely directly via the student fee portal.`;
            } else if (fnName === 'get_exam_schedule') {
              actionExecuted = { type: 'exam_lookup', data: UNIVERSITY_CONTEXT.student.nextExam };
              toolOutput = `Your upcoming mid-term exam is CS601 Distributed Systems on Monday, October 6th, 2026 from 10:00 AM to 12:00 PM in Tech Block Hall 401, assigned to Seat B-24.`;
            } else if (fnName === 'get_timetable') {
              actionExecuted = { type: 'timetable_lookup', data: UNIVERSITY_CONTEXT.student.todayClasses };
              toolOutput = `Today's schedule: CS601 Distributed Systems at 10:00 AM in Room 402, CS602 DBMS Lab at 11:30 AM in Lab 2B, and CS603 Machine Learning at 01:45 PM in Seminar Hall 1.`;
            } else if (fnName === 'get_transport_info') {
              actionExecuted = { type: 'transport_lookup', data: UNIVERSITY_CONTEXT.student.bus };
              toolOutput = `Campus Bus Route 4 is currently passing Gandhi Nagar Square and will arrive at Campus Main Gate 1 in 6 minutes. Driver: Sukhdev Singh (+91 94250 11223).`;
            } else if (fnName === 'get_hostel_status') {
              actionExecuted = { type: 'hostel_lookup', data: UNIVERSITY_CONTEXT.student.hostel };
              toolOutput = `You are allotted Block B, Room 304, Bed 1. Your hostel warden is Dr. R. K. Mishra (Office Ext: 4410). Night gate curfew is strictly 09:30 PM.`;
            } else if (fnName === 'create_helpdesk_ticket') {
              const ticketNo = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
              actionExecuted = { type: 'ticket_created', ticketNumber: ticketNo, args: fnArgs };
              toolOutput = `I have logged Helpdesk Ticket #${ticketNo} for "${fnArgs.subject || 'Campus Issue'}". It has been dispatched to the IT & Campus Maintenance Cell with a 48-hour SLA.`;
            } else if (fnName === 'request_certificate') {
              const reqId = `CRT-${Math.floor(1000 + Math.random() * 9000)}`;
              actionExecuted = { type: 'certificate_requested', requestId: reqId, args: fnArgs };
              toolOutput = `Your request for a ${fnArgs.certificateType || 'Bonafide Certificate'} has been submitted under ID #${reqId}. Verified against 0 library dues and awaiting Dean's digital signature.`;
            }

            res.json({
              reply: toolOutput,
              toolCall: { name: fnName, args: fnArgs },
              actionExecuted,
            });
            return;
          }

          if (response.text && response.text.trim()) {
            // Also check if response indicates action
            const lowerRes = response.text.toLowerCase();
            if (lowerRes.includes('attendance') && lowerRes.includes('71.9%')) {
              actionExecuted = { type: 'attendance_lookup', data: UNIVERSITY_CONTEXT.student.courses };
            } else if (lowerRes.includes('15,000') || lowerRes.includes('october 15')) {
              actionExecuted = { type: 'fee_lookup', data: UNIVERSITY_CONTEXT.student.fees };
            } else if (lowerRes.includes('cs601') && lowerRes.includes('hall 401')) {
              actionExecuted = { type: 'exam_lookup', data: UNIVERSITY_CONTEXT.student.nextExam };
            }

            res.json({ reply: response.text.trim(), actionExecuted });
            return;
          }
        } catch (modelErr: any) {
          console.warn(`Model ${modelName} encountered issue, trying fallback:`, modelErr?.message || modelErr);
          continue; // Try next candidate model
        }
      }
    }

    // High-Intelligence Fallback Engine (Semantic Query Resolution)
    const lower = message.toLowerCase().trim();
    let reply = '';
    let actionExecuted: any = null;

    // Check for math queries e.g. "what is 25 * 4", "calc 120 / 4", "15 + 30"
    const mathMatch = lower.match(/(?:what is|calculate|compute|solve|eval)?\s*([0-9\.\s\+\-\*\/\^\(\)]+[0-9\)])(?:\s*\?)?$/i);
    if (mathMatch && mathMatch[1] && /[0-9]/.test(mathMatch[1]) && /[\+\-\*\/]/.test(mathMatch[1])) {
      try {
        const sanitized = mathMatch[1].replace(/[^0-9\+\-\*\/\.\(\)\s]/g, '');
        // eslint-disable-next-line no-eval
        const calcResult = Function(`'use strict'; return (${sanitized})`)();
        if (typeof calcResult === 'number' && !isNaN(calcResult) && isFinite(calcResult)) {
          reply = `The result of ${sanitized.trim()} is ${calcResult}. Let me know if you need further mathematical derivations or formula proofs!`;
          res.json({ reply, actionExecuted: null });
          return;
        }
      } catch (e) {
        // Fall through to semantic matchers
      }
    }

    // Concept: Machine Learning / AI
    if (lower.includes('machine learning') || lower.includes('what is ml') || lower.includes('ai') || lower.includes('artificial intelligence') || lower.includes('neural network')) {
      reply = `Machine Learning is a subset of AI where computational models learn patterns from training data to make predictions or decisions without explicit rule-based programming. In your 6th semester CS603 syllabus with Prof. Ananya Sen, you'll be implementing Supervised Learning, Backpropagation, and Deep Neural Networks!`;
    }
    // Concept: Distributed Systems / Cloud
    else if (lower.includes('distributed system') || lower.includes('cloud computing') || lower.includes('cs601')) {
      reply = `Distributed Systems are networked computers that coordinate actions by passing messages to appear as a unified system. In your CS601 course with Prof. Rajesh Sharma, key topics include the CAP Theorem, Consensus Protocols like Raft and Paxos, and microservices architecture. Your mid-term is coming up on Oct 6th!`;
    }
    // Concept: Software Engineering / Agile
    else if (lower.includes('software engineering') || lower.includes('agile') || lower.includes('scrum') || lower.includes('cs604')) {
      reply = `Software Engineering applies systematic engineering principles to software development, covering SDLC, Agile Scrum sprints, CI/CD pipelines, and design patterns. Remember, your CS604 attendance is currently at 71.9%, so attending the upcoming lectures is crucial to avoid detention!`;
    }
    // Concept: Programming / Coding / Algorithms
    else if (lower.includes('recursion') || lower.includes('algorithm') || lower.includes('python') || lower.includes('javascript') || lower.includes('binary search') || lower.includes('dynamic programming')) {
      reply = `That is an essential computer science topic! An algorithm is a step-by-step problem-solving procedure. For interview preparation and exams, make sure to master Big-O time and space complexity, divide-and-conquer paradigms, and graph traversal algorithms (BFS/DFS).`;
    }
    // Greetings / Identity / Capabilities
    else if (lower.includes('who are you') || lower.includes('what is your name') || lower.includes('introduce yourself')) {
      reply = `I am CampusAI, your intelligent 3D campus companion and academic co-pilot! I can answer course questions, verify your attendance and exam schedules, check pending fee dues, track campus buses, submit grievances, or explain complex engineering concepts.`;
    } else if (lower === 'hi' || lower === 'hello' || lower.startsWith('hey') || lower.includes('good morning') || lower.includes('good evening') || lower.includes('good afternoon')) {
      reply = `Hello Faizan! Great to see you. How can I assist you with your academics, today's classes, or campus services today?`;
    } else if (lower.includes('how are you') || lower.includes('how r u') || lower.includes('how do you do')) {
      reply = `I'm operating at peak performance with zero latency and full campus telemetry online! Ready to assist you with your schedule, coursework, or any questions you have.`;
    } else if (lower.includes('thank') || lower.includes('thanks') || lower.includes('appreciate')) {
      reply = `You're very welcome, Faizan! Keep up the great work in Semester 6. Let me know whenever you need any more answers or campus updates.`;
    } else if (lower.includes('joke') || lower.includes('make me laugh') || lower.includes('funny')) {
      reply = `Why do programmers prefer dark mode? Because light attracts bugs! 😄 Now, back to our studies—let me know what academic topics you want to conquer next.`;
    }
    // Specific Campus Queries
    else if (lower.includes('attendance') || lower.includes('present') || lower.includes('absent') || lower.includes('shortage') || lower.includes('detention')) {
      reply = `Your overall attendance is 86.4%. Most subjects are well above threshold, but CS604 (Software Engineering) is at 71.9%, which is below the mandatory 75% detention threshold. You must attend the next 3 lectures to recover!`;
      actionExecuted = { type: 'attendance_lookup', data: UNIVERSITY_CONTEXT.student.courses };
    } else if (lower.includes('fee') || lower.includes('dues') || lower.includes('payment') || lower.includes('invoice') || lower.includes('paid') || lower.includes('balance')) {
      reply = `You have paid ₹70,000 out of your ₹85,000 semester fees. There is an outstanding balance of ₹15,000 due by October 15, 2026. You can pay directly from the Fees module.`;
      actionExecuted = { type: 'fee_lookup', data: UNIVERSITY_CONTEXT.student.fees };
    } else if (lower.includes('exam') || lower.includes('test') || lower.includes('schedule') || lower.includes('hall ticket') || lower.includes('mid term') || lower.includes('seat')) {
      reply = `Your next exam is CS601 Distributed Systems on October 6th, 2026 from 10:00 AM to 12:00 PM in Tech Block Hall 401, Seat B-24. Admit cards are available in the Examinations tab.`;
      actionExecuted = { type: 'exam_lookup', data: UNIVERSITY_CONTEXT.student.nextExam };
    } else if (lower.includes('timetable') || lower.includes('class') || lower.includes('today') || lower.includes('lecture') || lower.includes('period') || lower.includes('schedule')) {
      reply = `Today's schedule: 10:00 AM CS601 Distributed Systems in Room 402, 11:30 AM CS602 Database Lab in Lab 2B, and 01:45 PM CS603 Machine Learning in Seminar Hall 1.`;
      actionExecuted = { type: 'timetable_lookup', data: UNIVERSITY_CONTEXT.student.todayClasses };
    } else if (lower.includes('bus') || lower.includes('transport') || lower.includes('route') || lower.includes('shuttle') || lower.includes('driver')) {
      reply = `Campus Bus Route 4 is on Airport Road passing Gandhi Nagar Square and will reach Campus Gate 1 in approximately 6 minutes. Driver: Sukhdev Singh (+91 94250 11223).`;
      actionExecuted = { type: 'transport_lookup', data: UNIVERSITY_CONTEXT.student.bus };
    } else if (lower.includes('hostel') || lower.includes('room') || lower.includes('warden') || lower.includes('curfew') || lower.includes('mess')) {
      reply = `You are allotted Block B, Room 304, Bed 1. Your hostel warden is Dr. R. K. Mishra (Office Ext: 4410). Night curfew is strictly 09:30 PM.`;
      actionExecuted = { type: 'hostel_lookup', data: UNIVERSITY_CONTEXT.student.hostel };
    } else if (lower.includes('canteen') || lower.includes('food') || lower.includes('lunch') || lower.includes('snack') || lower.includes('order') || lower.includes('menu')) {
      reply = `The Central Food Court is currently at moderate queue load with an estimated prep time of 10-12 minutes. You have an active order for Token #A-104 (Grilled Sandwich + Cold Coffee) preparing at Counter 2.`;
      actionExecuted = { type: 'canteen_lookup' };
    } else if (lower.includes('certificate') || lower.includes('bonafide') || lower.includes('noc') || lower.includes('character certificate')) {
      const reqId = `CRT-${Math.floor(1000 + Math.random() * 9000)}`;
      reply = `I have registered your certificate request (ID #${reqId}). Your library dues and attendance (86.4%) meet the eligibility criteria. It is now awaiting Dean's digital signature.`;
      actionExecuted = { type: 'certificate_requested', requestId: reqId };
    } else if (lower.includes('ticket') || lower.includes('complaint') || lower.includes('wifi') || lower.includes('wi-fi') || lower.includes('grievance') || lower.includes('broken')) {
      const ticketNo = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
      reply = `I have logged a helpdesk ticket #${ticketNo} with Priority: High. It has been routed to the Campus Network & IT Cell with a 48-hour resolution SLA.`;
      actionExecuted = { type: 'ticket_created', ticketNumber: ticketNo };
    } else if (lower.includes('library') || lower.includes('book') || lower.includes('return')) {
      reply = `The Central Library is open until 10:00 PM today. You currently have 1 book checked out: "Designing Data-Intensive Applications" due on October 12, 2026. Zero pending dues.`;
    } else if (lower.includes('placement') || lower.includes('internship') || lower.includes('job') || lower.includes('career')) {
      reply = `Campus Placement Drive for 2027 batch has 4 upcoming companies registered: Google Cloud, Microsoft, Amazon AWS, and Atlassian. Minimum criteria is 7.5 CGPA (Your CGPA is 8.7). Ensure your resume is uploaded in the Training & Placement Cell portal.`;
    } else {
      reply = `Regarding "${message}": I have analyzed your query in the context of your Computer Science curriculum and campus services. Let me know if you would like me to delve deeper into the technical theory, check specific deadlines, or take action on your student portal!`;
    }

    res.json({ reply, actionExecuted });
  } catch (error: any) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message || 'Internal error' });
  }
});

// API: AI Ticket Classification Engine
app.post('/api/ai/classify-ticket', async (req: Request, res: Response) => {
  try {
    const { subject, description } = req.body;
    if (!subject || !description) {
      res.status(400).json({ error: 'Subject and description are required' });
      return;
    }

    if (geminiClient) {
      try {
        const prompt = `Classify this university student grievance into categories and departments.
Subject: "${subject}"
Description: "${description}"

Return JSON matching:
{
  "category": "Hostel" | "Academics" | "Finance" | "Examinations" | "IT & Wi-Fi" | "Campus Infrastructure",
  "priority": "Urgent" | "High" | "Medium" | "Low",
  "sentiment": "Frustrated" | "Neutral" | "Polite",
  "assignedDepartment": "Campus Network & IT Infrastructure Cell" | "Hostel Affairs & Mess Committee" | "Academic Registrar" | "Finance & Accounts Office" | "Controller of Examinations" | "Estate & Facilities Office",
  "slaHours": number,
  "summary": "one sentence action plan"
}`;

        const response = await geminiClient.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });

        if (response.text) {
          const clean = response.text.replace(/```json/gi, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(clean);
          res.json(parsed);
          return;
        }
      } catch (err) {
        console.warn('AI classification fallback:', err);
      }
    }

    // Heuristic classification fallback
    const text = `${subject} ${description}`.toLowerCase();
    let category = 'Campus Infrastructure';
    let assignedDepartment = 'Estate & Facilities Office';
    let priority = 'Medium';
    let slaHours = 48;
    let sentiment = 'Neutral';

    if (text.includes('wifi') || text.includes('internet') || text.includes('network') || text.includes('portal') || text.includes('login') || text.includes('server')) {
      category = 'IT & Wi-Fi';
      assignedDepartment = 'Campus Network & IT Infrastructure Cell';
      priority = text.includes('urgent') || text.includes('exam') || text.includes('broken') ? 'High' : 'Medium';
      slaHours = 24;
      sentiment = text.includes('frequent') || text.includes('bad') ? 'Frustrated' : 'Neutral';
    } else if (text.includes('hostel') || text.includes('room') || text.includes('water') || text.includes('mess') || text.includes('food') || text.includes('curfew')) {
      category = 'Hostel';
      assignedDepartment = 'Hostel Affairs & Mess Committee';
      priority = text.includes('water') || text.includes('leak') ? 'High' : 'Medium';
      slaHours = 24;
    } else if (text.includes('fee') || text.includes('refund') || text.includes('receipt') || text.includes('scholarship') || text.includes('payment')) {
      category = 'Finance';
      assignedDepartment = 'Finance & Accounts Office';
      priority = 'Medium';
      slaHours = 72;
    } else if (text.includes('grade') || text.includes('marksheet') || text.includes('exam') || text.includes('hall ticket') || text.includes('credit')) {
      category = 'Examinations';
      assignedDepartment = 'Controller of Examinations';
      priority = 'High';
      slaHours = 48;
    } else if (text.includes('attendance') || text.includes('faculty') || text.includes('syllabus') || text.includes('assignment')) {
      category = 'Academics';
      assignedDepartment = 'Academic Registrar';
      priority = 'Medium';
      slaHours = 48;
    }

    res.json({
      category,
      priority,
      sentiment,
      assignedDepartment,
      slaHours,
      summary: `Automated routing to ${assignedDepartment} with ${slaHours}h SLA.`,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Setup Dev Vite or Production Static
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartUni.Ai Core Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
