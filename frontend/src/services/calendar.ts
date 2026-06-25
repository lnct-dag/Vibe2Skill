import type { Task } from './firebase';

export interface CalendarEvent {
  id: string;
  summary: string;
  description: string;
  start: { dateTime: string };
  end: { dateTime: string };
}

// Check if Calendar OAuth token is set
export const getCalendarAccessToken = (): string => {
  return localStorage.getItem('dp_google_cal_token') || '';
};

export const isCalendarConnected = (): boolean => {
  return getCalendarAccessToken().trim().length > 0;
};

// Sync task to Google Calendar
export const syncTaskToCalendar = async (task: Task, startTimeIso?: string, durationMinutes: number = 60): Promise<boolean> => {
  const token = getCalendarAccessToken();
  
  const startStr = startTimeIso || task.deadline;
  const startDate = new Date(startStr);
  const endDate = new Date(startDate.getTime() + durationMinutes * 60000);
  
  if (!token) {
    console.log(`[Google Calendar Sync Simulated] Synced task: "${task.title}"`);
    // Mock successful sync
    return true;
  }

  try {
    const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        summary: task.title,
        description: task.description || 'Synced from DeadlinePilot AI',
        start: {
          dateTime: startDate.toISOString()
        },
        end: {
          dateTime: endDate.toISOString()
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 30 },
            { method: 'email', minutes: 120 }
          ]
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Google Calendar API error: ${response.statusText}`);
    }

    return true;
  } catch (error) {
    console.error("Failed to sync to Google Calendar:", error);
    return false;
  }
};

// Fetch calendar events
export const fetchGoogleCalendarEvents = async (): Promise<CalendarEvent[]> => {
  const token = getCalendarAccessToken();
  if (!token) {
    // Return mock calendar events to show in the UI
    const today = new Date();
    const formattedDate = (offsetHours: number) => {
      const d = new Date(today);
      d.setHours(today.getHours() + offsetHours);
      d.setMinutes(0);
      d.setSeconds(0);
      return d.toISOString();
    };

    return [
      {
        id: 'cal-m1',
        summary: 'Team Standup (Synced)',
        description: 'Daily team alignment',
        start: { dateTime: formattedDate(1) },
        end: { dateTime: formattedDate(2) }
      },
      {
        id: 'cal-m2',
        summary: 'Project Review (Synced)',
        description: 'Vibe2Ship milestones',
        start: { dateTime: formattedDate(4) },
        end: { dateTime: formattedDate(5) }
      }
    ];
  }

  try {
    const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=10&orderBy=startTime&singleEvents=true', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to list calendar events: ${response.statusText}`);
    }

    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error("Error fetching Google Calendar:", error);
    return [];
  }
};
