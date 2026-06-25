# DeadlinePilot AI - Architecture & Design Document

DeadlinePilot AI is designed as a modern, premium, co-pilot productivity suite. This document outlines the system architecture, AI prompt interfaces, data integration patterns, and advanced browser integrations.

---

## 🏗️ High-Level System Architecture

The application is structured as a decoupled client-server architecture with direct client-side fallback triggers to optimize for hackathon demonstration resilience.

```mermaid
graph TD
    User([User Speech / Input]) --> Frontend[React + TS Client]
    
    subgraph Frontend Logic
        Frontend --> Auth[Firebase Auth]
        Frontend --> SyncService{Sync Service}
        SyncService -- Configured --> Firestore[(Cloud Firestore)]
        SyncService -- Not Configured --> LocalStorage[(Browser LocalStorage)]
        Frontend --> SpeechRec[Web Speech API Recognition]
        Frontend --> SynthAmbient[Web Audio Synthesizer]
    end
    
    subgraph AI Layer
        SyncService --> GeminiClient{Gemini Client Fallback}
        GeminiClient -- Key Available --> GeminiRest[Gemini REST API]
        GeminiClient -- Key Offline --> MockSimulator[Mock AI Engine]
    end

    subgraph Backend Cloud Services
        Frontend -- Callable Https --> CloudFunctions[Firebase Cloud Functions]
        CloudFunctions --> GenAiSdk[Google Gen AI SDK]
        GenAiSdk --> Gemini2.5[Gemini 2.5 Flash]
    end
```

---

## 📡 Data Flow & Synchronization Resiliency

To guarantee the application always runs instantly on a developer's local machine without requiring immediate Firebase configuration, all CRUD services operate through a unified fallback provider (`src/services/firebase.ts`):

1. **Authentication**: Uses Firebase Anonymous Auth to partition user profiles. If Firebase config keys are absent, it assigns a default ID (`local-user`).
2. **Database Routing**: Operations (`fetchTasks`, `saveTask`, `removeTask`) check if Firebase was successfully initialized.
   - **Firestore Mode**: Saves data in `/users/{userId}/tasks/{taskId}`.
   - **LocalStorage Fallback**: Reads and writes to `dp_tasks_{userId}` keys.
3. **Calendar Integration**: Synchronizes the daily schedule timeline to Google Calendar. If the Google OAuth token is absent, it simulates the calendar feed and marks the task as calendar-synced in local state.

---

## 🧠 AI Prompt Design & Structured Outputs

Gemini 2.5 Flash is called either via Firebase Cloud Functions (v2 HTTPS Callables using `@google/genai`) or directly from the client using a standard REST fetch fallback. To ensure predictability, responses are requested in JSON format using `responseMimeType: "application/json"`.

### 1. Eisenhower Task Prioritizer
- **Goal**: Analyze raw user tasks and categorize them into Urgency/Importance quadrants, predicting deadline risks based on remaining hours.
- **Structured Schema**:
  ```json
  [
    {
      "id": "task-id-string",
      "quadrant": "Q1" | "Q2" | "Q3" | "Q4",
      "urgency": 1-5,
      "importance": 1-5,
      "riskLevel": "high" | "medium" | "low",
      "riskReason": "explanatory string"
    }
  ]
  ```

### 2. Daily Hourly Schedule Planner
- **Goal**: Allocate a sequenced hourly timeline for today, prioritizing Q1 and Q2 focus blocks and inserting 15-minute breaks after 90-minute study blocks.
- **Structured Schema**:
  ```json
  [
    {
      "id": "unique-item-id",
      "taskId": "optional-task-id",
      "title": "e.g., Focus Session: Build Pitch Video",
      "startTime": "HH:MM",
      "endTime": "HH:MM",
      "duration": 90,
      "type": "focus" | "break" | "buffer" | "routine"
    }
  ]
  ```

### 3. Voice Copilot Assistant
- **Goal**: Interpret natural speech transcripts, map them to database commands (e.g. creating/completing tasks, starting a timer), and generate natural spoken replies.
- **Structured Schema**:
  ```json
  {
    "action": "ADD_TASK" | "COMPLETE_TASK" | "PLAN_DAY" | "FOCUS_MODE" | "NONE",
    "data": {
       "taskTitle": "extracted title",
       "taskDeadline": "resolved ISO string",
       "taskUrgency": 1-5,
       "taskImportance": 1-5,
       "taskId": "target task ID"
    },
    "speech": "Confirming spoken reply statement."
  }
  ```

---

## 🎙️ Advanced Browser Integrations

### 1. Speech Recognition & Text-to-Speech
DeadlinePilot AI leverages HTML5 Speech APIs:
- **SpeechRecognition**: Starts when clicking the pulsing mic button. Transcribes the user's vocal query and automatically submits it to the Gemini voice parser.
- **SpeechSynthesis**: Synthesizes the AI's returned text response into speech using the browser's built-in text-to-speech engine, creating a voice dialogue.

### 2. Organic Web Audio Ambient Noise Synthesizer
Rather than loading large external MP3 loops (which can fail due to network delays), the Pomodoro focus chamber synthesizes soundscapes in-memory:
- **Brownian Rain Generator**: Fills a 2-second audio buffer with white noise, filters it with a integrating coefficient (brownian integration) to create a low rumble, and feeds it into a `BiquadFilterNode` configured as a low-pass filter (400Hz threshold) to simulate soothing rain.
- **Alpha Binaural Beats**: Spawns two `OscillatorNode` instances playing sine waves at slightly offset frequencies (150Hz in the left ear and 160Hz in the right ear via a `StereoStereoPannerNode`). The 10Hz offset frequency synthesizes a binaural alpha wave to improve concentration.
