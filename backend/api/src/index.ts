import express from 'express';
import cors from 'cors';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Initialize Google Gen AI with backend API Key
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured.');
  }
  return new GoogleGenAI({ apiKey });
};

/* ========================================================
   1. TASK PRIORITIZATION ENDPOINT
   ======================================================= */
app.post('/api/prioritize', async (req, res) => {
  const { tasks } = req.body || {};
  if (!Array.isArray(tasks)) {
    return res.status(400).json({ error: 'The "tasks" field must be an array.' });
  }

  try {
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

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from Gemini");

    const parsed = JSON.parse(text.trim());
    return res.json({ success: true, prioritization: parsed });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ error: error.message || 'AI Prioritization failed.' });
  }
});

/* ========================================================
   2. DAILY SCHEDULE GENERATOR ENDPOINT
   ======================================================= */
app.post('/api/schedule', async (req, res) => {
  const { tasks, workdayStart = "09:00", workdayEnd = "18:00" } = req.body || {};
  if (!Array.isArray(tasks)) {
    return res.status(400).json({ error: 'The "tasks" field must be an array.' });
  }

  try {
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

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from Gemini");

    const parsed = JSON.parse(text.trim());
    return res.json({ success: true, schedule: parsed });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ error: error.message || 'AI Scheduling failed.' });
  }
});

/* ========================================================
   3. VOICE COMMAND INTERPRETER ENDPOINT
   ======================================================= */
app.post('/api/voice', async (req, res) => {
  const { transcript, tasks } = req.body || {};
  if (!transcript) {
    return res.status(400).json({ error: 'The "transcript" parameter is required.' });
  }

  try {
    const ai = getGenAI();
    const prompt = `
    You are DeadlinePilot AI's Voice Assistant. The user has spoken the following command:
    "${transcript}"

    Current user tasks list for reference:
    ${JSON.stringify(Array.isArray(tasks) ? tasks.map((t: any) => ({ id: t.id, title: t.title, deadline: t.deadline, status: t.status })) : [])}
    
    The current time is ${new Date().toLocaleString()}.

    Analyze the command and determine action:
    ADD_TASK, COMPLETE_TASK, PLAN_DAY, FOCUS_MODE, NONE. Return speech response.

    Respond ONLY with a JSON object:
    {
      "action": "ADD_TASK" | "COMPLETE_TASK" | "PLAN_DAY" | "FOCUS_MODE" | "NONE",
      "data": {
         "taskTitle": string (if ADD_TASK),
         "taskDeadline": string (ISO date string if ADD_TASK),
         "taskUrgency": number,
         "taskImportance": number,
         "taskId": string
      },
      "speech": string
    }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from Gemini");

    const parsed = JSON.parse(text.trim());
    return res.json({ success: true, commandResult: parsed });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ error: error.message || 'AI Voice processing failed.' });
  }
});

// Serve Frontend static files
const staticPath = path.join(__dirname, '../static');
app.use(express.static(staticPath));

// Fallback for Single Page App routing
app.get('*', (req, res) => {
  res.sendFile(path.join(staticPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
