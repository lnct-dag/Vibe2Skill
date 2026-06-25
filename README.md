# DeadlinePilot AI ✈️

> **Tagline:** *Your AI Productivity Co-Pilot That Ensures Nothing Gets Missed.*

## 🌍 Production Deployment
The application is successfully packaged and deployed to Google Cloud Run:
- **Live Deployed App**: [https://deadlinepilot-service-798965583582.europe-west1.run.app](https://deadlinepilot-service-798965583582.europe-west1.run.app)
- **GCP Project ID**: `deadlinepilot-ai-83712`

---

## 🚀 Key Features

1. **Smart Task Prioritization**: AI ranks tasks based on urgency, importance, workload, and deadlines using the Eisenhower Matrix.
2. **AI Schedule Planner**: Automatically generates daily hourly schedules and reallocates tasks when plans change.
3. **Deadline Risk Prediction**: Evaluates tasks likely to be missed based on workload and remaining time, providing custom recovery actions.
4. **Voice Assistant (Speech-to-Speech)**: Talk directly to your copilot using browser Web Speech API (Speech Recognition & Synthesis) to add tasks, plan days, or focus.
5. **Focus Mode (Pomodoro Chamber)**: Breaks large tasks into manageable subtasks using AI. Includes ambient sounds synthesized locally using the browser Web Audio API (Rain Noise and Alpha Binaural Beats).
6. **Calendar Integration**: Client-side Google Calendar API integration to synchronize task timelines, with simulated local fallback.
7. **Habit & Goal Tracking**: Log routines, track streaks, and unlock pilot achievement badges (Ignition, Unstoppable, Iron Will, Habit Architect).
8. **Resilient Offline Fallback**: Features a fully client-side sandbox mode utilizing browser `localStorage` if Firebase connection is unavailable.

---

## 🛠️ Technologies Used

### Frontend
- **React.js & TypeScript**
- **Tailwind CSS v4** (Vite CSS-first build integration)
- **Framer Motion** (smooth glassmorphism transitions)
- **Lucide React** (icon pack)
- **Canvas Confetti** (completion rewards)

### Backend
- **Firebase Authentication**
- **Cloud Firestore Database**
- **Firebase Hosting**
- **Firebase Cloud Functions (v2 HTTPS Triggers)**

### AI & Google Cloud Layer
- **Gemini 2.5 Flash** (via `@google/genai` on backend & direct fetch client fallback)
- **Google AI Studio**
- **Google Calendar API**

---

## 📂 Repository Structure

```text
DeadlinePilot-AI/
├── frontend/                  # React + Vite + TS Frontend
│   ├── src/
│   │   ├── components/       # Dashboard, Matrix, Focus, Voice, Habits
│   │   ├── services/         # Firebase sync, Gemini API, Calendar sync
│   │   ├── App.tsx           # Layout Shell & State Manager
│   │   └── index.css         # Styling & Glassmorphic Themes
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                   # Cloud Functions Backend
│   └── functions/
│       ├── src/
│       │   └── index.ts      # AI endpoints (Prioritize, Schedule, Voice)
│       ├── package.json
│       └── tsconfig.json
│
├── docs/
│   └── architecture.md        # Technical architectural design document
│
├── firebase.json              # Firebase services configuration
├── .firebaserc                # Active Firebase project indicator
├── firestore.rules            # User-level security sandbox rules
├── firestore.indexes.json     # Firestore index definitions
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites
- Node.js (v18 or higher, Node v24 recommended)
- npm (v9 or higher)

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/DeadlinePilot-AI.git
cd DeadlinePilot-AI
```

### 2. Configure Environment Variables
Create a `.env` file in the `./frontend/` folder:
```env
VITE_GEMINI_API_KEY=your_google_ai_studio_api_key
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```
*(Alternatively, you can launch the app and paste your Gemini API Key directly inside the **System Settings** dashboard. Keys are stored locally in your browser cache.)*

Create a `.env` file in the `./backend/functions/` folder:
```env
GEMINI_API_KEY=your_google_ai_studio_api_key
```

### 3. Run Frontend Locally
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Test Cloud Functions Locally (Emulators)
```bash
cd backend/functions
npm install
npm run build
cd ../..
npx firebase-tools emulators:start
```

---

## 🛡️ License

This project is licensed under the MIT License - see the LICENSE file for details.
