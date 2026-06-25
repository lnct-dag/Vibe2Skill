import { Play, CheckCircle2, AlertTriangle, Flame, Clock, Award, CheckSquare, BrainCircuit, ArrowRight } from 'lucide-react';
import type { Task, Habit } from '../services/firebase';

interface DashboardProps {
  tasks: Task[];
  habits: Habit[];
  onCompleteTask: (id: string) => void;
  onSelectTab: (tab: string) => void;
  onFocusTask: (task: Task) => void;
  onTriggerPrioritize: () => void;
  isPrioritizing: boolean;
}

export default function Dashboard({
  tasks,
  habits,
  onCompleteTask,
  onSelectTab,
  onFocusTask,
  onTriggerPrioritize,
  isPrioritizing
}: DashboardProps) {
  
  // Calculate Stats
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  // High risk tasks
  const atRiskTasks = pendingTasks.filter(t => t.riskLevel === 'high' || t.riskLevel === 'medium');
  const highRiskCount = pendingTasks.filter(t => t.riskLevel === 'high').length;
  
  // Eisenhower matrix distribution
  const q1Count = pendingTasks.filter(t => t.quadrant === 'Q1').length;
  
  // Next critical task: Q1 with highest urgency, or any highest risk task
  const nextTask = [...pendingTasks].sort((a, b) => {
    // Sort high risk first
    const riskA = a.riskLevel === 'high' ? 2 : a.riskLevel === 'medium' ? 1 : 0;
    const riskB = b.riskLevel === 'high' ? 2 : b.riskLevel === 'medium' ? 1 : 0;
    if (riskA !== riskB) return riskB - riskA;
    // Then Q1 first
    const quadA = a.quadrant === 'Q1' ? 1 : 0;
    const quadB = b.quadrant === 'Q1' ? 1 : 0;
    if (quadA !== quadB) return quadB - quadA;
    // Finally by deadline
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  })[0];

  // Best habit streak
  const bestStreak = habits.length > 0 ? Math.max(...habits.map(h => h.streak), 0) : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Hero Panel */}
      <div className="glass-panel p-8 rounded-3xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 border-indigo-500/10">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
        
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider">
            <BrainCircuit className="w-4 h-4 animate-pulse-slow" />
            <span>AI Productivity Pilot Online</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-extrabold tracking-tight">
            Dashboard
          </h1>
          <p className="text-gray-400 text-sm max-w-xl">
            {highRiskCount > 0 
              ? `Attention: Gemini detected ${highRiskCount} task${highRiskCount > 1 ? 's' : ''} at high risk of missing deadlines. Prioritize focus blocks to recover.` 
              : "All system parameters clear. Your schedule is optimized for maximum completion."}
          </p>
        </div>

        <div className="flex gap-3">
          <button 
            onClick={onTriggerPrioritize}
            disabled={isPrioritizing || tasks.length === 0}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all duration-250 flex items-center space-x-2 hover:shadow-[0_0_15px_rgba(99,102,241,0.4)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <BrainCircuit className={`w-4 h-4 ${isPrioritizing ? 'animate-spin' : ''}`} />
            <span>{isPrioritizing ? 'Analyzing priorities...' : 'AI Analyze Priorities'}</span>
          </button>
          
          <button 
            onClick={() => onSelectTab('voice')}
            className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 border border-white/10 text-gray-200 font-medium text-sm transition-all duration-200 cursor-pointer"
          >
            Talk to Copilot
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-gray-400 text-xs font-medium">Completion Rate</span>
            <div className="text-2xl font-bold font-display">{completionRate}%</div>
          </div>
          <div className="w-12 h-12 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 flex items-center justify-center font-display font-bold text-xs text-indigo-400">
            {completedTasks}/{totalTasks}
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-gray-400 text-xs font-medium">Q1 (Urgent/Important)</span>
            <div className="text-2xl font-bold font-display text-red-400">{q1Count}</div>
          </div>
          <div className="p-3 rounded-full bg-red-500/10 text-red-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-gray-400 text-xs font-medium">Workload Remaining</span>
            <div className="text-2xl font-bold font-display text-cyan-400">
              {pendingTasks.reduce((acc, t) => acc + (t.workload || 0), 0)} hrs
            </div>
          </div>
          <div className="p-3 rounded-full bg-cyan-500/10 text-cyan-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-gray-400 text-xs font-medium">Best Habit Streak</span>
            <div className="text-2xl font-bold font-display text-amber-400">{bestStreak} Days</div>
          </div>
          <div className="p-3 rounded-full bg-amber-500/10 text-amber-400">
            <Flame className="w-5 h-5 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Next Critical Task & Quick Habits */}
        <div className="lg:col-span-2 space-y-6">
          {/* Next Task Alert */}
          {nextTask ? (
            <div className="glass-panel p-6 rounded-2xl border-l-4 border-l-amber-500 space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-500/10 text-amber-400 uppercase tracking-wider">
                  Next Critical Action
                </span>
                <span className="text-gray-400 text-xs flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Due: {new Date(nextTask.deadline).toLocaleDateString()} {new Date(nextTask.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </span>
              </div>
              
              <div>
                <h3 className="text-xl font-display font-bold text-white">{nextTask.title}</h3>
                <p className="text-gray-400 text-sm mt-1 line-clamp-2">
                  {nextTask.description || "No description provided. Use AI Focus Mode to split this into subtasks."}
                </p>
              </div>

              {nextTask.riskReason && (
                <div className="p-3 rounded-xl bg-red-950/20 border border-red-500/15 flex items-start space-x-2 text-red-400 text-xs leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
                  <span><strong>AI Alert:</strong> {nextTask.riskReason}</span>
                </div>
              )}

              <div className="flex items-center space-x-3 pt-2">
                <button
                  onClick={() => onFocusTask(nextTask)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition-all duration-200 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Enter Focus Chamber</span>
                </button>
                <button
                  onClick={() => onCompleteTask(nextTask.id)}
                  className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-white/10 text-gray-300 font-medium text-xs transition-all duration-200 flex items-center space-x-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Mark Complete</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-panel p-8 rounded-2xl text-center space-y-4 flex flex-col items-center justify-center border-dashed">
              <div className="p-4 rounded-full bg-emerald-500/10 text-emerald-400">
                <Award className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold text-white">No Pending Tasks</h3>
                <p className="text-gray-400 text-sm mt-1">You are fully on track! Rest, build a habit, or plan a new goal.</p>
              </div>
              <button 
                onClick={() => onSelectTab('tasks')}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition-all duration-200 cursor-pointer"
              >
                Go to Task Board
              </button>
            </div>
          )}

          {/* Quick List of pending tasks */}
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-lg flex items-center space-x-2 text-indigo-300">
                <CheckSquare className="w-5 h-5" />
                <span>Upcoming Tasks</span>
              </h3>
              <button 
                onClick={() => onSelectTab('tasks')}
                className="text-indigo-400 hover:text-indigo-300 text-xs flex items-center space-x-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-white/5">
              {pendingTasks.slice(0, 3).map(task => (
                <div key={task.id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                  <div className="flex items-center space-x-3 min-w-0">
                    <button 
                      onClick={() => onCompleteTask(task.id)}
                      className="p-1 rounded-full hover:bg-emerald-500/10 text-gray-500 hover:text-emerald-400 transition-colors"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate text-white">{task.title}</p>
                      <p className="text-xs text-gray-400 truncate">
                        Due: {new Date(task.deadline).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {task.quadrant && (
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        task.quadrant === 'Q1' ? 'bg-red-500/10 text-red-400' :
                        task.quadrant === 'Q2' ? 'bg-amber-500/10 text-amber-400' :
                        task.quadrant === 'Q3' ? 'bg-blue-500/10 text-blue-400' :
                        'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {task.quadrant}
                      </span>
                    )}
                    {task.riskLevel && task.riskLevel !== 'low' && (
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        task.riskLevel === 'high' ? 'bg-red-500/20 text-red-300 animate-pulse' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        {task.riskLevel} risk
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {pendingTasks.length === 0 && (
                <p className="text-gray-400 text-sm py-2">No pending tasks. Great job!</p>
              )}
            </div>
          </div>
        </div>

        {/* AI Deadline Risk Warnings Panel */}
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <h3 className="font-display font-semibold text-lg flex items-center space-x-2 text-rose-400">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            <span>AI Risk Warnings ({atRiskTasks.length})</span>
          </h3>
          <p className="text-gray-400 text-xs leading-relaxed">
            Gemini actively monitors task deadlines, workload estimates, and progress speed.
          </p>

          <div className="space-y-4 pt-2 overflow-y-auto max-h-[350px]">
            {atRiskTasks.map(task => (
              <div key={task.id} className={`p-4 rounded-xl border border-white/5 space-y-2 bg-gray-900/30 ${
                task.riskLevel === 'high' ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-amber-500'
              }`}>
                <div className="flex justify-between items-start">
                  <h4 className="text-sm font-bold text-white truncate max-w-[150px]">{task.title}</h4>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                    task.riskLevel === 'high' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'
                  }`}>
                    {task.riskLevel === 'high' ? 'HIGH RISK' : 'MED RISK'}
                  </span>
                </div>
                
                <p className="text-xs text-gray-400 leading-relaxed italic">
                  "{task.riskReason || "At risk of missing deadline due to estimated workload vs remaining hours."}"
                </p>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-gray-500">Est. Workload: {task.workload}h</span>
                  <button 
                    onClick={() => onSelectTab('planner')}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-0.5"
                  >
                    <span>Recovery Plan</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
            {atRiskTasks.length === 0 && (
              <div className="p-8 text-center text-gray-400 text-xs border border-dashed border-white/5 rounded-xl">
                All deadlines healthy. No risk alerts triggered!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
