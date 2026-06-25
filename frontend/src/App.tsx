import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Calendar, 
  Mic, 
  Clock, 
  Flame, 
  Settings as SettingsIcon, 
  Sparkles,
  Database,
  CloudLightning
} from 'lucide-react';
import { 
  fetchTasks, 
  saveTask, 
  removeTask, 
  fetchHabits, 
  saveHabit, 
  removeHabit, 
  fetchSchedule, 
  saveSchedule,
  isFirebaseEnabled,
  subscribeToAuth
} from './services/firebase';
import type { Task, Habit, ScheduleItem } from './services/firebase';
import { aiPrioritizeTasks, aiGenerateSchedule } from './services/gemini';
import { syncTaskToCalendar } from './services/calendar';

// Import child components
import Dashboard from './components/Dashboard';
import TaskBoard from './components/TaskBoard';
import Planner from './components/Planner';
import VoiceAssistant from './components/VoiceAssistant';
import FocusMode from './components/FocusMode';
import HabitsGoals from './components/HabitsGoals';
import Settings from './components/Settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // App Global State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // AI Progress states
  const [isPrioritizing, setIsPrioritizing] = useState<boolean>(false);
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState<boolean>(false);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState<boolean>(false);
  
  const [activeFocusTask, setActiveFocusTask] = useState<Task | null>(null);
  
  // API Key local status indicators
  const [hasGeminiKey, setHasGeminiKey] = useState<boolean>(false);

  // Load initial data
  const loadData = async () => {
    setLoading(true);
    try {
      const fetchedTasks = await fetchTasks();
      const fetchedHabits = await fetchHabits();
      const fetchedSchedule = await fetchSchedule();
      
      setTasks(fetchedTasks);
      setHabits(fetchedHabits);
      setSchedule(fetchedSchedule);
      
      setHasGeminiKey(!!localStorage.getItem('dp_gemini_api_key') || !!import.meta.env.VITE_GEMINI_API_KEY);
    } catch (error) {
      console.error("Failed to load application data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Listen to Firebase auth changes to load data appropriately
    const unsubscribe = subscribeToAuth(() => {
      loadData();
    });
    return () => unsubscribe();
  }, []);

  /* ========================================================
     STATE MUTATORS
     ======================================================== */
  
  // TASKS
  const handleAddTask = async (taskData: Omit<Task, 'id'>) => {
    const newTask = await saveTask(taskData);
    setTasks(prev => [...prev, newTask]);
    
    // Proactively check priorities with Gemini if key is set
    if (hasGeminiKey) {
      triggerPrioritization([...tasks, newTask]);
    }
  };

  const handleUpdateTask = async (updatedTask: Task) => {
    await saveTask(updatedTask);
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
  };

  const handleDeleteTask = async (taskId: string) => {
    await removeTask(taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
    if (activeFocusTask?.id === taskId) {
      setActiveFocusTask(null);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    const target = tasks.find(t => t.id === taskId);
    if (target) {
      const updated: Task = { ...target, status: 'completed' };
      await saveTask(updated);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      if (activeFocusTask?.id === taskId) {
        setActiveFocusTask(null);
      }
    }
  };

  // HABITS
  const handleAddHabit = async (habitData: Omit<Habit, 'id'>) => {
    const newHabit = await saveHabit(habitData);
    setHabits(prev => [...prev, newHabit]);
  };

  const handleUpdateHabit = async (updatedHabit: Habit) => {
    await saveHabit(updatedHabit);
    setHabits(prev => prev.map(h => h.id === updatedHabit.id ? updatedHabit : h));
  };

  const handleDeleteHabit = async (habitId: string) => {
    await removeHabit(habitId);
    setHabits(prev => prev.filter(h => h.id !== habitId));
  };

  // REDIRECT TO FOCUS CHAMBER
  const handleFocusTask = (task: Task) => {
    setActiveFocusTask(task);
    setActiveTab('focus');
  };

  /* ========================================================
     GEMINI ACTION WORKFLOWS
     ======================================================== */

  // AI Priorities Classifier
  const triggerPrioritization = async (tasksList = tasks) => {
    if (tasksList.length === 0) return;
    setIsPrioritizing(true);
    try {
      const prioritized = await aiPrioritizeTasks(tasksList);
      
      // Save all updated tasks
      const savePromises = prioritized.map(t => saveTask(t));
      await Promise.all(savePromises);
      
      setTasks(prioritized);
    } catch (e) {
      console.error(e);
    } finally {
      setIsPrioritizing(false);
    }
  };

  // AI Schedule Generator
  const handleGenerateSchedule = async () => {
    if (tasks.length === 0) {
      alert("Please add some tasks first!");
      return;
    }
    setIsGeneratingSchedule(true);
    try {
      const newSchedule = await aiGenerateSchedule(tasks);
      await saveSchedule(newSchedule);
      setSchedule(newSchedule);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingSchedule(false);
    }
  };

  // Google Calendar Sync
  const handleSyncCalendar = async () => {
    const pending = tasks.filter(t => t.status !== 'completed');
    if (pending.length === 0) {
      alert("No pending tasks to sync!");
      return;
    }
    
    setIsSyncingCalendar(true);
    let successCount = 0;
    
    try {
      for (const t of pending) {
        const ok = await syncTaskToCalendar(t);
        if (ok) successCount++;
      }
      alert(`Successfully synchronized ${successCount} tasks to Google Calendar!`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  /* ========================================================
     SIDEBAR LOGIC & CONTENT VIEW ROUTER
     ======================================================== */
  
  const navItems = [
    { id: 'dashboard', label: "Cockpit Dashboard", icon: LayoutDashboard },
    { id: 'tasks', label: "Task Command Board", icon: CheckSquare },
    { id: 'planner', label: "AI Planner & Timeline", icon: Calendar },
    { id: 'voice', label: "AI Copilot Voice", icon: Mic },
    { id: 'focus', label: "Focus Chamber", icon: Clock },
    { id: 'habits', label: "Habits & Streaks", icon: Flame },
    { id: 'settings', label: "System Settings", icon: SettingsIcon }
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#030712] text-gray-100 font-sans antialiased">
      
      {/* Sidebar Nav */}
      <aside className="w-full md:w-64 shrink-0 bg-gray-950/80 border-b md:border-b-0 md:border-r border-white/5 backdrop-blur-xl p-4 flex flex-col justify-between">
        <div className="space-y-6">
          {/* Logo Header */}
          <div className="flex items-center space-x-2.5 px-2.5 py-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 shadow-md">
              <CloudLightning className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base tracking-tight text-white block">
                DeadlinePilot AI
              </span>
              <span className="text-[10px] text-gray-400 font-medium tracking-wide uppercase">
                Productivity Co-Pilot
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? 'bg-indigo-600/90 text-white shadow-[0_0_12px_rgba(99,102,241,0.25)] border-l-2 border-l-indigo-400' 
                      : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer (Status indicators) */}
        <div className="mt-8 border-t border-white/5 pt-4 space-y-2.5 text-xs text-gray-400 px-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center space-x-1.5">
              <Sparkles className={`w-3.5 h-3.5 ${hasGeminiKey ? 'text-cyan-400' : 'text-gray-600'}`} />
              <span>Gemini AI Link</span>
            </span>
            <span className={`w-2.5 h-2.5 rounded-full ${hasGeminiKey ? 'bg-cyan-500 animate-pulse' : 'bg-amber-500'}`}></span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center space-x-1.5">
              <Database className={`w-3.5 h-3.5 ${isFirebaseEnabled ? 'text-indigo-400' : 'text-emerald-400'}`} />
              <span>Database Link</span>
            </span>
            <span className={`w-2.5 h-2.5 rounded-full ${isFirebaseEnabled ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'}`}></span>
          </div>
        </div>
      </aside>

      {/* Main Panel Viewport */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto max-h-screen">
        
        {/* Loading Spinner */}
        {loading ? (
          <div className="h-full flex items-center justify-center flex-col space-y-3">
            <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
            <span className="text-sm text-gray-400 font-medium">Booting pilot telemetry...</span>
          </div>
        ) : (
          <div className="animate-in fade-in duration-300">
            {activeTab === 'dashboard' && (
              <Dashboard 
                tasks={tasks} 
                habits={habits} 
                onCompleteTask={handleCompleteTask} 
                onSelectTab={setActiveTab}
                onFocusTask={handleFocusTask}
                onTriggerPrioritize={() => triggerPrioritization()}
                isPrioritizing={isPrioritizing}
              />
            )}
            {activeTab === 'tasks' && (
              <TaskBoard 
                tasks={tasks} 
                onAddTask={handleAddTask} 
                onDeleteTask={handleDeleteTask} 
                onCompleteTask={handleCompleteTask}
                onTriggerPrioritize={() => triggerPrioritization()}
                isPrioritizing={isPrioritizing}
              />
            )}
            {activeTab === 'planner' && (
              <Planner 
                tasks={tasks} 
                schedule={schedule} 
                onGenerateSchedule={handleGenerateSchedule}
                isGeneratingSchedule={isGeneratingSchedule}
                onSyncCalendar={handleSyncCalendar}
                isSyncingCalendar={isSyncingCalendar}
              />
            )}
            {activeTab === 'voice' && (
              <VoiceAssistant 
                tasks={tasks} 
                onAddTask={handleAddTask} 
                onCompleteTask={handleCompleteTask} 
                onGenerateSchedule={handleGenerateSchedule}
                onFocusTask={handleFocusTask}
              />
            )}
            {activeTab === 'focus' && (
              <FocusMode 
                tasks={tasks} 
                activeTask={activeFocusTask} 
                onUpdateTask={handleUpdateTask}
                onCompleteTask={handleCompleteTask}
              />
            )}
            {activeTab === 'habits' && (
              <HabitsGoals 
                habits={habits} 
                onAddHabit={handleAddHabit} 
                onDeleteHabit={handleDeleteHabit} 
                onUpdateHabit={handleUpdateHabit}
              />
            )}
            {activeTab === 'settings' && (
              <Settings onRefreshData={loadData} />
            )}
          </div>
        )}
      </main>

    </div>
  );
}
