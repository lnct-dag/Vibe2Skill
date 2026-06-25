import { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Clock, List, LayoutGrid, BrainCircuit, AlertCircle, Calendar } from 'lucide-react';
import type { Task } from '../services/firebase';

interface TaskBoardProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onDeleteTask: (id: string) => void;
  onCompleteTask: (id: string) => void;
  onTriggerPrioritize: () => void;
  isPrioritizing: boolean;
}

export default function TaskBoard({
  tasks,
  onAddTask,
  onDeleteTask,
  onCompleteTask,
  onTriggerPrioritize,
  isPrioritizing
}: TaskBoardProps) {
  const [viewMode, setViewMode] = useState<'matrix' | 'list'>('matrix');
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [workload, setWorkload] = useState(1);
  const [urgency, setUrgency] = useState(3);
  const [importance, setImportance] = useState(3);
  const [category, setCategory] = useState<'work' | 'personal' | 'study' | 'other'>('work');

  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline) return;
    
    onAddTask({
      title: title.trim(),
      description: description.trim(),
      deadline: new Date(deadline).toISOString(),
      workload: Number(workload),
      urgency: Number(urgency),
      importance: Number(importance),
      category,
      status: 'pending',
      subtasks: []
    });

    // Reset Form
    setTitle('');
    setDescription('');
    setDeadline('');
    setWorkload(1);
    setUrgency(3);
    setImportance(3);
    setShowAddForm(false);
  };

  // Group tasks by quadrant
  const getQuadrantTasks = (q: 'Q1' | 'Q2' | 'Q3' | 'Q4') => {
    return pendingTasks.filter(t => t.quadrant === q || (!t.quadrant && q === 'Q4'));
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Task Command Board</h1>
          <p className="text-gray-400 text-sm">Sort tasks, analyze priorities with AI, and track milestones.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-gray-900/60 border border-white/10 rounded-xl p-1 flex">
            <button
              onClick={() => setViewMode('matrix')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'matrix' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'} cursor-pointer`}
              title="Matrix View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'} cursor-pointer`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={onTriggerPrioritize}
            disabled={isPrioritizing || tasks.length === 0}
            className="px-4 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-medium text-sm transition-all duration-200 flex items-center space-x-1.5 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] disabled:opacity-50 cursor-pointer"
          >
            <BrainCircuit className={`w-4 h-4 ${isPrioritizing ? 'animate-spin' : ''}`} />
            <span>AI Classify</span>
          </button>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all duration-200 flex items-center space-x-1.5 hover:shadow-[0_0_15px_rgba(99,102,241,0.3)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Add Task Form overlay/box */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="glass-panel p-6 rounded-2xl border-indigo-500/20 max-w-2xl mx-auto space-y-4 animate-in fade-in zoom-in-95 duration-200">
          <h2 className="text-xl font-display font-bold text-white">Create New Task</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Task Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Write Physics Report"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="glass-input w-full"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Deadline</label>
              <input
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="glass-input w-full text-gray-300"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Description</label>
              <textarea
                placeholder="Details, specifications or subtasks..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="glass-input w-full min-h-[80px]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Est. Workload (Hours)</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                required
                value={workload}
                onChange={(e) => setWorkload(Number(e.target.value))}
                className="glass-input w-full"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="glass-input w-full text-gray-300"
              >
                <option value="work">Work</option>
                <option value="study">Study</option>
                <option value="personal">Personal</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Urgency (1 = low, 5 = high)</label>
              <input
                type="range"
                min="1"
                max="5"
                value={urgency}
                onChange={(e) => setUrgency(Number(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
              />
              <div className="flex justify-between text-[10px] text-gray-500 font-bold px-1">
                <span>1 (Not Urgent)</span>
                <span>{urgency}</span>
                <span>5 (Immediate)</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Importance (1 = low, 5 = high)</label>
              <input
                type="range"
                min="1"
                max="5"
                value={importance}
                onChange={(e) => setImportance(Number(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
              />
              <div className="flex justify-between text-[10px] text-gray-500 font-bold px-1">
                <span>1 (Nice to have)</span>
                <span>{importance}</span>
                <span>5 (Critical)</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl bg-gray-900 border border-white/10 text-gray-300 font-medium text-sm transition-all hover:bg-gray-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all hover:shadow-[0_0_12px_rgba(99,102,241,0.3)] cursor-pointer"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* MATRIX VIEW */}
      {viewMode === 'matrix' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* QUADRANT 1: Urgent & Important */}
          <div className="glass-panel p-5 rounded-2xl quadrant-ui-qi flex flex-col min-h-[250px]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display font-extrabold text-sm uppercase tracking-wider text-red-400">
                Quadrant I: Do First (Urgent & Important)
              </h3>
              <span className="bg-red-500/10 text-red-400 text-xs px-2 py-0.5 rounded-full font-bold">
                {getQuadrantTasks('Q1').length}
              </span>
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1">
              {getQuadrantTasks('Q1').map(t => (
                <TaskCard key={t.id} task={t} onComplete={onCompleteTask} onDelete={onDeleteTask} />
              ))}
              {getQuadrantTasks('Q1').length === 0 && <EmptyQuadrantMessage text="No urgent/important tasks." />}
            </div>
          </div>

          {/* QUADRANT 2: Important but Not Urgent */}
          <div className="glass-panel p-5 rounded-2xl quadrant-ui-qii flex flex-col min-h-[250px]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display font-extrabold text-sm uppercase tracking-wider text-amber-400">
                Quadrant II: Plan Next (Important, Not Urgent)
              </h3>
              <span className="bg-amber-500/10 text-amber-400 text-xs px-2 py-0.5 rounded-full font-bold">
                {getQuadrantTasks('Q2').length}
              </span>
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1">
              {getQuadrantTasks('Q2').map(t => (
                <TaskCard key={t.id} task={t} onComplete={onCompleteTask} onDelete={onDeleteTask} />
              ))}
              {getQuadrantTasks('Q2').length === 0 && <EmptyQuadrantMessage text="No important/non-urgent tasks." />}
            </div>
          </div>

          {/* QUADRANT 3: Urgent but Not Important */}
          <div className="glass-panel p-5 rounded-2xl quadrant-ui-qiii flex flex-col min-h-[250px]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display font-extrabold text-sm uppercase tracking-wider text-blue-400">
                Quadrant III: Delegate/Automate (Urgent, Not Important)
              </h3>
              <span className="bg-blue-500/10 text-blue-400 text-xs px-2 py-0.5 rounded-full font-bold">
                {getQuadrantTasks('Q3').length}
              </span>
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1">
              {getQuadrantTasks('Q3').map(t => (
                <TaskCard key={t.id} task={t} onComplete={onCompleteTask} onDelete={onDeleteTask} />
              ))}
              {getQuadrantTasks('Q3').length === 0 && <EmptyQuadrantMessage text="No urgent/non-important tasks." />}
            </div>
          </div>

          {/* QUADRANT 4: Neither */}
          <div className="glass-panel p-5 rounded-2xl quadrant-ui-qiv flex flex-col min-h-[250px]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display font-extrabold text-sm uppercase tracking-wider text-emerald-400">
                Quadrant IV: Eliminate/Postpone (Neither)
              </h3>
              <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-0.5 rounded-full font-bold">
                {getQuadrantTasks('Q4').length}
              </span>
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1">
              {getQuadrantTasks('Q4').map(t => (
                <TaskCard key={t.id} task={t} onComplete={onCompleteTask} onDelete={onDeleteTask} />
              ))}
              {getQuadrantTasks('Q4').length === 0 && <EmptyQuadrantMessage text="No low priority tasks." />}
            </div>
          </div>
        </div>
      )}

      {/* LIST VIEW */}
      {viewMode === 'list' && (
        <div className="glass-panel p-6 rounded-2xl space-y-6">
          <div className="space-y-3">
            <h3 className="font-display font-semibold text-lg text-indigo-300">Pending Tasks ({pendingTasks.length})</h3>
            <div className="space-y-2">
              {pendingTasks.map(t => (
                <div key={t.id} className="p-4 rounded-xl border border-white/5 bg-gray-900/30 flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3 min-w-0">
                    <button
                      onClick={() => onCompleteTask(t.id)}
                      className="p-1 rounded-full hover:bg-emerald-500/10 text-gray-500 hover:text-emerald-400 transition-colors shrink-0"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-white truncate">{t.title}</h4>
                      <p className="text-xs text-gray-400 truncate mt-0.5">{t.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    <span className="text-[10px] text-gray-400 flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-gray-500" />
                      <span>{new Date(t.deadline).toLocaleDateString()}</span>
                    </span>
                    <span className="text-[10px] text-gray-400">{t.workload}h</span>
                    {t.quadrant && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                        t.quadrant === 'Q1' ? 'bg-red-500/10 text-red-400' :
                        t.quadrant === 'Q2' ? 'bg-amber-500/10 text-amber-400' :
                        t.quadrant === 'Q3' ? 'bg-blue-500/10 text-blue-400' :
                        'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {t.quadrant}
                      </span>
                    )}
                    <button
                      onClick={() => onDeleteTask(t.id)}
                      className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {pendingTasks.length === 0 && <p className="text-gray-400 text-sm">No pending tasks.</p>}
            </div>
          </div>

          <div className="border-t border-white/5 pt-6 space-y-3">
            <h3 className="font-display font-semibold text-lg text-gray-400">Completed Tasks ({completedTasks.length})</h3>
            <div className="space-y-2">
              {completedTasks.map(t => (
                <div key={t.id} className="p-4 rounded-xl border border-white/5 bg-gray-900/10 opacity-60 flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <h4 className="text-sm font-semibold text-gray-400 line-through truncate">{t.title}</h4>
                  </div>
                  <button
                    onClick={() => onDeleteTask(t.id)}
                    className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {completedTasks.length === 0 && <p className="text-gray-500 text-sm">No completed tasks yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Inner helper components
interface TaskCardProps {
  task: Task;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
}

function TaskCard({ task, onComplete, onDelete }: TaskCardProps) {
  const isHighRisk = task.riskLevel === 'high';
  
  return (
    <div className={`p-4 rounded-xl bg-gray-900/50 border border-white/5 relative overflow-hidden transition-all duration-200 ${
      isHighRisk ? 'shadow-[0_0_8px_rgba(239,68,68,0.15)] border-red-500/20' : ''
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start space-x-2.5 min-w-0">
          <button 
            onClick={() => onComplete(task.id)}
            className="p-0.5 rounded-full text-gray-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors shrink-0 mt-0.5"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
          
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-white truncate">{task.title}</h4>
            <p className="text-xs text-gray-400 line-clamp-2 mt-0.5">{task.description}</p>
          </div>
        </div>

        <button 
          onClick={() => onDelete(task.id)}
          className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded shrink-0 transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5 text-[10px] text-gray-400">
        <span className="flex items-center space-x-1">
          <Clock className="w-3 h-3 text-gray-500" />
          <span className={isHighRisk ? 'text-red-400 font-bold' : ''}>
            {new Date(task.deadline).toLocaleDateString()}
          </span>
        </span>
        
        <div className="flex items-center space-x-1.5">
          <span className="bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded">{task.workload}h</span>
          {task.riskLevel && task.riskLevel !== 'low' && (
            <AlertCircle className={`w-3.5 h-3.5 ${task.riskLevel === 'high' ? 'text-red-400 animate-pulse' : 'text-amber-400'}`} />
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyQuadrantMessage({ text }: { text: string }) {
  return (
    <div className="flex-1 flex items-center justify-center border border-dashed border-white/5 rounded-xl p-6 text-center text-xs text-gray-500">
      {text}
    </div>
  );
}
