import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { GoogleGenAI } from '@google/genai';

admin.initializeApp();

// Helper to initialize Google Gen AI
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpsError('failed-precondition', 'GEMINI_API_KEY environment variable is not configured on the backend.');
  }
  return new GoogleGenAI({ apiKey });
};

/* ========================================================
   1. TASK PRIORITIZATION CALLABLE FUNCTION
   ======================================================= */
export const prioritizeTasks = onCall(async (request) => {
  const { tasks } = request.data || {};
  if (!Array.isArray(tasks)) {
    throw new HttpsError('invalid-argument', 'The "tasks" field must be an array of task objects.');
  }

  const ai = getGenAI();
  const prompt = `
  You are an expert productivity agent. Prioritize the following list of tasks.
  For each task, analyze the deadline, urgency scale (1-5), importance scale (1-5), and estimated workload (hours) to:
  1. Determine its Eisenhower Matrix quadrant ("Q1" = Urgent & Important, "Q2" = Important but Not Urgent, "Q3" = Urgent but Not Important, "Q4" = Neither).
  2. Compute a calculated urgency score (1-5) and importance score (1-5) if they aren't accurate.
  3. Predict deadline risk ("high", "medium", "low") based on current time (${new Date().toLocaleString()}) and the estimated workload hours compared to time remaining.
  4. Write a brief "riskReason" explaining your rating.

  Tasks list:
  ${JSON.stringify(tasks.map((t: any) => ({ id: t.id, title: t.title, description: t.description, deadline: t.deadline, urgency: t.urgency, importance: t.importance, workload: t.workload, status: t.status })))}

  Respond ONLY with a JSON array of objects, containing fields:
  "id": string (the task ID)
  "quadrant": "Q1" | "Q2" | "Q3" | "Q4"
  "urgency": number (1-5)
  "importance": number (1-5)
  "riskLevel": "high" | "medium" | "low"
  "riskReason": string
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = JSON.parse(text.trim());
    return { success: true, prioritization: parsed };
  } catch (error: any) {
    throw new HttpsError('internal', error.message || 'Failed to analyze task priorities using Gemini AI.');
  }
});

/* ========================================================
   2. DAILY SCHEDULE DYNAMIC TIMELINE CALCULATOR
   ======================================================= */
export const generateSchedule = onCall(async (request) => {
  const { tasks, workdayStart = "09:00", workdayEnd = "18:00" } = request.data || {};
  if (!Array.isArray(tasks)) {
    throw new HttpsError('invalid-argument', 'The "tasks" field must be an array of task objects.');
  }

  const ai = getGenAI();
  const prompt = `
  You are an AI Scheduling Assistant. Create an optimal hourly daily timeline schedule for today between ${workdayStart} and ${workdayEnd}.
  Prioritize focus sessions for Urgent and Important tasks (Q1), followed by Q2. Incorporate 15-minute breaks after 90-minute focus sessions. Include buffer times and standard routines (e.g. Daily Review).
  
  Available tasks:
  ${JSON.stringify(tasks.filter((t: any) => t.status !== 'completed').map((t: any) => ({ id: t.id, title: t.title, quadrant: t.quadrant, workload: t.workload, deadline: t.deadline })))}

  Respond ONLY with a JSON array of objects:
  "id": string (unique item identifier)
  "taskId": string (optional, the task ID associated if it's a focus block)
  "title": string (e.g., "Focus Session: Task Title", "Morning Routine", "Lunch Break", "Buffer Block")
  "startTime": string (format "HH:MM", 24h format)
  "endTime": string (format "HH:MM", 24h format)
  "duration": number (minutes)
  "type": "focus" | "break" | "buffer" | "routine"
  
  Ensure starting and ending times flow sequentially and stay within ${workdayStart} to ${workdayEnd}. Sort the items chronologically.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = JSON.parse(text.trim());
    return { success: true, schedule: parsed };
  } catch (error: any) {
    throw new HttpsError('internal', error.message || 'Failed to generate schedule using Gemini AI.');
  }
});

/* ========================================================
   3. VOICE TRANSCRIPT NATURAL LANGUAGE INTERPRETER
   ======================================================= */
export const processVoiceCommand = onCall(async (request) => {
  const { transcript, tasks } = request.data || {};
  if (!transcript) {
    throw new HttpsError('invalid-argument', 'The "transcript" parameter is required.');
  }

  const ai = getGenAI();
  const prompt = `
  You are DeadlinePilot AI's Voice Assistant. The user has spoken the following command:
  "${transcript}"

  Current user tasks list for reference (to complete, match, or query):
  ${JSON.stringify(Array.isArray(tasks) ? tasks.map((t: any) => ({ id: t.id, title: t.title, deadline: t.deadline, status: t.status })) : [])}
  
  The current time is ${new Date().toLocaleString()}.

  Analyze the spoken command and determine if they want to:
  1. Add/Create a task (Action: "ADD_TASK", extract taskTitle, taskDeadline if mentioned, and estimate urgency/importance from language context).
  2. Complete a task (Action: "COMPLETE_TASK", find the matching task id).
  3. Plan/schedule their day (Action: "PLAN_DAY").
  4. Start Focus Mode or Pomodoro (Action: "FOCUS_MODE", extract the taskId/taskTitle they want to focus on).
  5. General greeting, question, or unmapped query (Action: "NONE").

  Generate a short, friendly, spoken voice response (fields: "speech") confirming what you did. Keep the speech brief (1-2 sentences) and natural, like a co-pilot.
  
  Respond ONLY with a JSON object:
  {
    "action": "ADD_TASK" | "COMPLETE_TASK" | "PLAN_DAY" | "FOCUS_MODE" | "NONE",
    "data": {
       "taskTitle": string (if ADD_TASK),
       "taskDeadline": string (ISO date string if ADD_TASK, resolve terms like "tomorrow", "next Friday" relative to ${new Date().toISOString()}),
       "taskUrgency": number (1-5, default 3),
       "taskImportance": number (1-5, default 3),
       "taskId": string (if COMPLETE_TASK or FOCUS_MODE)
    },
    "speech": string (the assistant verbal confirmation)
  }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = JSON.parse(text.trim());
    return { success: true, commandResult: parsed };
  } catch (error: any) {
    throw new HttpsError('internal', error.message || 'Failed to parse voice command using Gemini AI.');
  }
});
