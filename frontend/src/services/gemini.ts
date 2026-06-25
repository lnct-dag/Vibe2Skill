import type { Task, ScheduleItem } from './firebase';

// Helper to retrieve the active Gemini API Key
export const getGeminiApiKey = (): string => {
  return localStorage.getItem('dp_gemini_api_key') || import.meta.env.VITE_GEMINI_API_KEY || '';
};

// Check if Gemini is configured
export const isGeminiConfigured = (): boolean => {
  return getGeminiApiKey().trim().length > 0;
};

// Helper to call backend APIs relatively
const callBackendApi = async (endpoint: string, body: any): Promise<any> => {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (response.ok) {
      return await response.json();
    }
  } catch (e) {
    console.warn(`Relative backend API call failed for ${endpoint}, using client fallback.`, e);
  }
  return null;
};

// Generic function to send request to Gemini 2.5 Flash
const callGemini = async (prompt: string, expectJson: boolean = false): Promise<any> => {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("Gemini API key is not configured. Please add it in Settings.");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  
  const requestBody = {
    contents: [
      {
        parts: [
          { text: prompt }
        ]
      }
    ],
    generationConfig: expectJson ? {
      responseMimeType: "application/json"
    } : undefined
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gemini API error: ${response.statusText}`);
  }

  const result = await response.json();
  const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!text) {
    throw new Error("Empty response from Gemini API");
  }

  if (expectJson) {
    try {
      return JSON.parse(text.trim());
    } catch (e) {
      console.error("Failed to parse JSON response from Gemini:", text);
      throw new Error("Gemini response was not valid JSON");
    }
  }

  return text;
};

/* ========================================================
   1. TASK PRIORITIZATION & EISENHOWER MATRIX ANALYZER
   ======================================================== */
export const aiPrioritizeTasks = async (tasks: Task[]): Promise<Task[]> => {
  if (tasks.length === 0) return [];

  // Try relative backend Express API first
  const serverResult = await callBackendApi('/api/prioritize', { tasks });
  if (serverResult && serverResult.success && Array.isArray(serverResult.prioritization)) {
    const aiResults = serverResult.prioritization;
    return tasks.map(task => {
      const match = aiResults.find((r: any) => r.id === task.id);
      if (match) {
        return {
          ...task,
          quadrant: match.quadrant,
          urgency: match.urgency,
          importance: match.importance,
          riskLevel: match.riskLevel,
          riskReason: match.riskReason
        };
      }
      return task;
    });
  }

  if (!isGeminiConfigured()) {
    // Return mock prioritized tasks if no API key
    return tasks.map(t => {
      const u = t.urgency || 3;
      const i = t.importance || 3;
      let q: 'Q1' | 'Q2' | 'Q3' | 'Q4' = 'Q4';
      if (u >= 3 && i >= 3) q = 'Q1';
      else if (u < 3 && i >= 3) q = 'Q2';
      else if (u >= 3 && i < 3) q = 'Q3';
      
      let riskLevel: 'low' | 'medium' | 'high' = 'low';
      let riskReason = "";
      const timeRemaining = new Date(t.deadline).getTime() - Date.now();
      if (timeRemaining < 3600000 * 4 && t.status !== 'completed') {
        riskLevel = 'high';
        riskReason = "Deadline is in less than 4 hours!";
      } else if (timeRemaining < 3600000 * 24 && t.status !== 'completed') {
        riskLevel = 'medium';
        riskReason = "Deadline is less than 24 hours away.";
      }

      return { ...t, quadrant: q, riskLevel, riskReason };
    });
  }

  const prompt = `
  You are an expert productivity agent. Prioritize the following list of tasks.
  For each task, analyze the deadline, urgency scale (1-5), importance scale (1-5), and estimated workload (hours) to:
  1. Determine its Eisenhower Matrix quadrant ("Q1" = Urgent & Important, "Q2" = Important but Not Urgent, "Q3" = Urgent but Not Important, "Q4" = Neither).
  2. Compute a calculated urgency score (1-5) and importance score (1-5) if they aren't accurate.
  3. Predict deadline risk ("high", "medium", "low") based on current time (${new Date().toLocaleString()}) and the estimated workload hours compared to time remaining.
  4. Write a brief "riskReason" explaining your rating.

  Tasks list:
  ${JSON.stringify(tasks.map(t => ({ id: t.id, title: t.title, description: t.description, deadline: t.deadline, urgency: t.urgency, importance: t.importance, workload: t.workload, status: t.status })))}

  Respond ONLY with a JSON array of objects, containing fields:
  "id": string (the task ID)
  "quadrant": "Q1" | "Q2" | "Q3" | "Q4"
  "urgency": number (1-5)
  "importance": number (1-5)
  "riskLevel": "high" | "medium" | "low"
  "riskReason": string
  `;

  try {
    const aiResults = await callGemini(prompt, true);
    return tasks.map(task => {
      const match = aiResults.find((r: any) => r.id === task.id);
      if (match) {
        return {
          ...task,
          quadrant: match.quadrant,
          urgency: match.urgency,
          importance: match.importance,
          riskLevel: match.riskLevel,
          riskReason: match.riskReason
        };
      }
      return task;
    });
  } catch (error) {
    console.error("AI Prioritization failed, returning tasks:", error);
    return tasks;
  }
};

/* ========================================================
   2. DYNAMIC SCHEDULE GENERATOR
   ======================================================= */
export const aiGenerateSchedule = async (tasks: Task[], workdayStart: string = "09:00", workdayEnd: string = "18:00"): Promise<ScheduleItem[]> => {
  if (tasks.length === 0) return [];

  // Try relative backend Express API first
  const serverResult = await callBackendApi('/api/schedule', { tasks, workdayStart, workdayEnd });
  if (serverResult && serverResult.success && Array.isArray(serverResult.schedule)) {
    return serverResult.schedule;
  }

  if (!isGeminiConfigured() || tasks.length === 0) {
    // Mock schedule generator
    const pendingTasks = tasks.filter(t => t.status !== 'completed');
    const schedule: ScheduleItem[] = [];
    
    // Default routine starts
    schedule.push({ id: 'r1', title: 'Morning Review & Coffee', startTime: '09:00', endTime: '09:30', duration: 30, type: 'routine' });
    
    let currentHour = 9;
    let currentMinute = 30;
    
    pendingTasks.slice(0, 4).forEach((task, idx) => {
      // Focus blocks
      const padHour = String(currentHour).padStart(2, '0');
      const padMin = String(currentMinute).padStart(2, '0');
      
      let endHour = currentHour + 1;
      let endMinute = currentMinute + 30;
      if (endMinute >= 60) {
        endHour += 1;
        endMinute -= 60;
      }
      
      const padEndHour = String(endHour).padStart(2, '0');
      const padEndMin = String(endMinute).padStart(2, '0');

      schedule.push({
        id: `s-${task.id}`,
        taskId: task.id,
        title: `Focus Session: ${task.title}`,
        startTime: `${padHour}:${padMin}`,
        endTime: `${padEndHour}:${padEndMin}`,
        duration: 90,
        type: 'focus'
      });

      // Break blocks
      currentHour = endHour;
      currentMinute = endMinute;
      let breakEndHour = currentHour;
      let breakEndMin = currentMinute + 15;
      if (breakEndMin >= 60) {
        breakEndHour += 1;
        breakEndMin -= 60;
      }
      
      const padBreakEndH = String(breakEndHour).padStart(2, '0');
      const padBreakEndM = String(breakEndMin).padStart(2, '0');

      schedule.push({
        id: `b-${idx}`,
        title: 'Short Stretch Break',
        startTime: `${padEndHour}:${padEndMin}`,
        endTime: `${padBreakEndH}:${padBreakEndM}`,
        duration: 15,
        type: 'break'
      });

      currentHour = breakEndHour;
      currentMinute = breakEndMin;
    });

    schedule.push({
      id: 'r2',
      title: 'Daily Wrap-up & AI Check-in',
      startTime: '17:30',
      endTime: '18:00',
      duration: 30,
      type: 'routine'
    });

    return schedule;
  }

  const prompt = `
  You are an AI Scheduling Assistant. Create an optimal hourly daily timeline schedule for today between ${workdayStart} and ${workdayEnd}.
  Prioritize focus sessions for Urgent and Important tasks (Q1), followed by Q2. Incorporate 15-minute breaks after 90-minute focus sessions. Include buffer times and standard routines (e.g. Daily Review).
  
  Available tasks:
  ${JSON.stringify(tasks.filter(t => t.status !== 'completed').map(t => ({ id: t.id, title: t.title, quadrant: t.quadrant, workload: t.workload, deadline: t.deadline })))}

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
    return await callGemini(prompt, true);
  } catch (error) {
    console.error("AI Scheduling failed, returning mock:", error);
    return [];
  }
};

/* ========================================================
   3. TASK BREAKDOWN (SUBTASKS CHECKLIST)
   ======================================================= */
export const aiBreakdownTask = async (taskTitle: string, description: string): Promise<string[]> => {
  if (!isGeminiConfigured()) {
    return [
      "Define requirements and scope",
      "Draft first mock outlines",
      "Develop core features and logic",
      "Run self-tests and review code",
      "Deploy and present final version"
    ];
  }

  const prompt = `
  You are an productivity advisor. Create a simple, step-by-step checklist to complete the following task.
  Keep steps clear, actionable, and suitable as Pomodoro subtasks. Write between 4 to 7 steps.

  Task Title: ${taskTitle}
  Description: ${description}

  Respond ONLY with a JSON array of strings (the steps).
  `;

  try {
    return await callGemini(prompt, true);
  } catch (error) {
    console.error("AI Task Breakdown failed, returning default steps:", error);
    return [
      "Review project specifications",
      "Design basic structure",
      "Write core features",
      "Validate outputs",
      "Mark task as complete"
    ];
  }
};

/* ========================================================
   4. VOICE COMMAND AGENT ENGINE
   ======================================================= */
export interface VoiceActionResult {
  action: 'ADD_TASK' | 'COMPLETE_TASK' | 'PLAN_DAY' | 'FOCUS_MODE' | 'NONE';
  data?: {
    taskTitle?: string;
    taskDeadline?: string; // ISO date string or formatted date
    taskId?: string;
    taskUrgency?: number;
    taskImportance?: number;
  };
  speech: string;
}

export const aiProcessVoiceCommand = async (transcript: string, tasks: Task[]): Promise<VoiceActionResult> => {
  // Try relative backend Express API first
  const serverResult = await callBackendApi('/api/voice', { transcript, tasks });
  if (serverResult && serverResult.success && serverResult.commandResult) {
    return serverResult.commandResult;
  }

  if (!isGeminiConfigured()) {
    // Basic local logic for voice commands if Gemini is offline
    const t = transcript.toLowerCase();
    if (t.includes('add') || t.includes('create')) {
      const match = transcript.match(/(?:add|create)\s+([a-zA-Z0-9\s]+?)(?:\s+(?:by|due|for)\s+(.*))?$/i);
      const title = match ? match[1].trim() : "New Voice Task";
      const deadline = match && match[2] ? new Date(match[2]).toISOString() : new Date(Date.now() + 86400000 * 2).toISOString();
      return {
        action: 'ADD_TASK',
        data: {
          taskTitle: title,
          taskDeadline: deadline,
          taskUrgency: 3,
          taskImportance: 3
        },
        speech: `I've registered the task "${title}" and set the deadline for you.`
      };
    } else if (t.includes('plan') || t.includes('schedule')) {
      return {
        action: 'PLAN_DAY',
        speech: "Creating a personalized daily timeline based on your pending tasks. Check your schedule view!"
      };
    } else if (t.includes('focus') || t.includes('pomodoro') || t.includes('start')) {
      // Find first task
      const firstTask = tasks.find(t => t.status !== 'completed');
      return {
        action: 'FOCUS_MODE',
        data: firstTask ? { taskId: firstTask.id, taskTitle: firstTask.title } : undefined,
        speech: firstTask 
          ? `Opening Focus Mode for: ${firstTask.title}. Let's get to work!`
          : "Opening Focus Mode. Select a task to break it down!"
      };
    } else if (t.includes('complete') || t.includes('done') || t.includes('finish')) {
      // Complete first pending task
      const firstTask = tasks.find(t => t.status !== 'completed');
      if (firstTask) {
        return {
          action: 'COMPLETE_TASK',
          data: { taskId: firstTask.id },
          speech: `Superb! Marking "${firstTask.title}" as completed. Great work!`
        };
      }
    }
    
    return {
      action: 'NONE',
      speech: `I heard: "${transcript}". I can help you plan your day, add a task, start focus mode, or mark items complete. What would you like to do?`
    };
  }

  const prompt = `
  You are DeadlinePilot AI's Voice Assistant. The user has spoken the following command:
  "${transcript}"

  Current user tasks list for reference (to complete, match, or query):
  ${JSON.stringify(tasks.map(t => ({ id: t.id, title: t.title, deadline: t.deadline, status: t.status })))}
  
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
    return await callGemini(prompt, true);
  } catch (error) {
    console.error("AI Voice Assistant failed:", error);
    return {
      action: 'NONE',
      speech: "I ran into a connection error. Could you try saying that again?"
    };
  }
};
