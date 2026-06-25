import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  query
} from 'firebase/firestore';

// Default Firebase config keys (can be configured in .env or Settings UI)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
};

let db: any = null;
let auth: any = null;
let isFirebaseEnabled = false;

// Check if we have valid Firebase configuration
if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    db = getFirestore(app);
    auth = getAuth(app);
    isFirebaseEnabled = true;
    console.log("Firebase initialized successfully");
  } catch (error) {
    console.error("Failed to initialize Firebase, falling back to LocalStorage:", error);
  }
} else {
  console.log("No Firebase configuration found, using LocalStorage fallback mode");
}

export { isFirebaseEnabled };

// Task structure interface
export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string;
  urgency: number; // 1-5
  importance: number; // 1-5
  workload: number; // hours estimated
  status: 'pending' | 'completed' | 'in_progress';
  category: 'work' | 'personal' | 'study' | 'other';
  quadrant?: 'Q1' | 'Q2' | 'Q3' | 'Q4'; // Q1: Urgent-Important, Q2: Not Urgent-Important, Q3: Urgent-Not Important, Q4: Not Urgent-Not Important
  subtasks?: { id: string; title: string; completed: boolean }[];
  riskLevel?: 'high' | 'medium' | 'low';
  riskReason?: string;
}

// Habit structure interface
export interface Habit {
  id: string;
  title: string;
  streak: number;
  lastCompleted: string | null; // Date string
  history: string[]; // List of completed date strings
}

// Schedule structure interface
export interface ScheduleItem {
  id: string;
  taskId?: string;
  title: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  duration: number; // minutes
  type: 'focus' | 'break' | 'buffer' | 'routine';
}

// Helper to generate a random ID if Firebase is not used
const generateId = () => Math.random().toString(36).substring(2, 11);

// User auth helper
export const getCurrentUserId = async (): Promise<string> => {
  if (isFirebaseEnabled && auth) {
    if (!auth.currentUser) {
      try {
        const userCredential = await signInAnonymously(auth);
        return userCredential.user.uid;
      } catch (err) {
        console.error("Firebase Anonymous Auth error:", err);
      }
    } else {
      return auth.currentUser.uid;
    }
  }
  return "local-user";
};

// Listen to auth changes
export const subscribeToAuth = (callback: (user: User | null | { uid: string }) => void) => {
  if (isFirebaseEnabled && auth) {
    return onAuthStateChanged(auth, callback);
  }
  callback({ uid: "local-user" });
  return () => {};
};

/* ==========================================
   TASKS DATA METHODS
   ========================================== */

export const fetchTasks = async (): Promise<Task[]> => {
  const userId = await getCurrentUserId();
  if (isFirebaseEnabled && db) {
    try {
      const q = query(collection(db, 'users', userId, 'tasks'));
      const querySnapshot = await getDocs(q);
      const tasks: Task[] = [];
      querySnapshot.forEach((doc) => {
        tasks.push({ id: doc.id, ...doc.data() } as Task);
      });
      return tasks;
    } catch (error) {
      console.error("Firestore fetchTasks failed, using local storage:", error);
    }
  }
  
  // Local storage fallback
  const localTasks = localStorage.getItem(`dp_tasks_${userId}`);
  return localTasks ? JSON.parse(localTasks) : [];
};

export const saveTask = async (task: Omit<Task, 'id'> & { id?: string }): Promise<Task> => {
  const userId = await getCurrentUserId();
  const taskId = task.id || generateId();
  
  // Determine Eisenhower matrix quadrant
  const u = task.urgency || 3;
  const i = task.importance || 3;
  let quadrant: 'Q1' | 'Q2' | 'Q3' | 'Q4' = 'Q4';
  if (u >= 3 && i >= 3) quadrant = 'Q1';
  else if (u < 3 && i >= 3) quadrant = 'Q2';
  else if (u >= 3 && i < 3) quadrant = 'Q3';
  
  const fullTask: Task = {
    ...task,
    id: taskId,
    quadrant,
    status: task.status || 'pending',
    subtasks: task.subtasks || []
  };

  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, 'users', userId, 'tasks', taskId), fullTask);
      return fullTask;
    } catch (error) {
      console.error("Firestore saveTask failed:", error);
    }
  }

  // Local storage fallback
  const tasks = await fetchTasks();
  const existingIdx = tasks.findIndex(t => t.id === taskId);
  if (existingIdx >= 0) {
    tasks[existingIdx] = fullTask;
  } else {
    tasks.push(fullTask);
  }
  localStorage.setItem(`dp_tasks_${userId}`, JSON.stringify(tasks));
  return fullTask;
};

export const removeTask = async (taskId: string): Promise<void> => {
  const userId = await getCurrentUserId();
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, 'users', userId, 'tasks', taskId));
      return;
    } catch (error) {
      console.error("Firestore removeTask failed:", error);
    }
  }

  // Local storage fallback
  const tasks = await fetchTasks();
  const filtered = tasks.filter(t => t.id !== taskId);
  localStorage.setItem(`dp_tasks_${userId}`, JSON.stringify(filtered));
};

/* ==========================================
   HABITS DATA METHODS
   ========================================== */

export const fetchHabits = async (): Promise<Habit[]> => {
  const userId = await getCurrentUserId();
  if (isFirebaseEnabled && db) {
    try {
      const q = query(collection(db, 'users', userId, 'habits'));
      const querySnapshot = await getDocs(q);
      const habits: Habit[] = [];
      querySnapshot.forEach((doc) => {
        habits.push({ id: doc.id, ...doc.data() } as Habit);
      });
      return habits;
    } catch (error) {
      console.error("Firestore fetchHabits failed:", error);
    }
  }

  // Local storage fallback
  const localHabits = localStorage.getItem(`dp_habits_${userId}`);
  return localHabits ? JSON.parse(localHabits) : [];
};

export const saveHabit = async (habit: Omit<Habit, 'id'> & { id?: string }): Promise<Habit> => {
  const userId = await getCurrentUserId();
  const habitId = habit.id || generateId();
  const fullHabit: Habit = {
    ...habit,
    id: habitId
  };

  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, 'users', userId, 'habits', habitId), fullHabit);
      return fullHabit;
    } catch (error) {
      console.error("Firestore saveHabit failed:", error);
    }
  }

  const habits = await fetchHabits();
  const existingIdx = habits.findIndex(h => h.id === habitId);
  if (existingIdx >= 0) {
    habits[existingIdx] = fullHabit;
  } else {
    habits.push(fullHabit);
  }
  localStorage.setItem(`dp_habits_${userId}`, JSON.stringify(habits));
  return fullHabit;
};

export const removeHabit = async (habitId: string): Promise<void> => {
  const userId = await getCurrentUserId();
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, 'users', userId, 'habits', habitId));
      return;
    } catch (error) {
      console.error("Firestore removeHabit failed:", error);
    }
  }

  const habits = await fetchHabits();
  const filtered = habits.filter(h => h.id !== habitId);
  localStorage.setItem(`dp_habits_${userId}`, JSON.stringify(filtered));
};

/* ==========================================
   SCHEDULE DATA METHODS
   ========================================== */

export const fetchSchedule = async (): Promise<ScheduleItem[]> => {
  const userId = await getCurrentUserId();
  if (isFirebaseEnabled && db) {
    try {
      const q = query(collection(db, 'users', userId, 'schedules'));
      const querySnapshot = await getDocs(q);
      const schedule: ScheduleItem[] = [];
      querySnapshot.forEach((doc) => {
        schedule.push({ id: doc.id, ...doc.data() } as ScheduleItem);
      });
      return schedule.sort((a, b) => a.startTime.localeCompare(b.startTime));
    } catch (error) {
      console.error("Firestore fetchSchedule failed:", error);
    }
  }

  // Local storage fallback
  const localSchedule = localStorage.getItem(`dp_schedule_${userId}`);
  return localSchedule ? JSON.parse(localSchedule) : [];
};

export const saveSchedule = async (items: ScheduleItem[]): Promise<void> => {
  const userId = await getCurrentUserId();
  
  if (isFirebaseEnabled && db) {
    try {
      // Clear old schedule first
      const q = query(collection(db, 'users', userId, 'schedules'));
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      
      // Save new items
      const savePromises = items.map(item => 
        setDoc(doc(db, 'users', userId, 'schedules', item.id), item)
      );
      await Promise.all(savePromises);
      return;
    } catch (error) {
      console.error("Firestore saveSchedule failed:", error);
    }
  }

  localStorage.setItem(`dp_schedule_${userId}`, JSON.stringify(items));
};
