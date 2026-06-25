import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, CheckSquare, BrainCircuit, Smile, Award, Clock } from 'lucide-react';
import type { Task } from '../services/firebase';
import { aiBreakdownTask } from '../services/gemini';
import confetti from 'canvas-confetti';

interface FocusModeProps {
  tasks: Task[];
  activeTask: Task | null;
  onUpdateTask: (task: Task) => void;
  onCompleteTask: (id: string) => void;
}

export default function FocusMode({
  tasks,
  activeTask: initialActiveTask,
  onUpdateTask,
  onCompleteTask
}: FocusModeProps) {
  
  const [selectedTaskId, setSelectedTaskId] = useState<string>(initialActiveTask?.id || '');
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<'work' | 'break'>('work');
  
  // Ambient Sound State
  const [ambientSound, setAmbientSound] = useState<'none' | 'rain' | 'alpha'>('none');
  
  // Web Audio Nodes refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const noiseSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // AI Breakdown state
  const [isBreakingDown, setIsBreakingDown] = useState(false);

  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const activeTask = tasks.find(t => t.id === selectedTaskId) || null;

  // Sync selected task from props
  useEffect(() => {
    if (initialActiveTask) {
      setSelectedTaskId(initialActiveTask.id);
    }
  }, [initialActiveTask]);

  // Pomodoro countdown timer logic
  useEffect(() => {
    let interval: any = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      handleTimerComplete();
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft]);

  const handleTimerComplete = () => {
    setIsRunning(false);
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 }
    });
    
    // Play alert sound (using Web Audio synthesizer)
    playAlertTone();

    if (mode === 'work') {
      alert("Pomodoro complete! Time for a short break.");
      setMode('break');
      setTimeLeft(5 * 60); // 5 min break
    } else {
      alert("Break complete! Ready to start focusing?");
      setMode('work');
      setTimeLeft(25 * 60);
    }
  };

  const playAlertTone = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
      
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(mode === 'work' ? 25 * 60 : 5 * 60);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  /* ========================================================
     WEB AUDIO SYNTHESIZER FOR FOCUS ATMOSPHERES
     ======================================================= */
  const startAmbientSound = (type: 'rain' | 'alpha') => {
    stopAmbientSound();

    try {
      // 1. Initialize Audio Context
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.08, ctx.currentTime); // Keep it low and soothing
      masterGain.connect(ctx.destination);
      gainNodeRef.current = masterGain;

      if (type === 'rain') {
        // Generate brownish soothing rain noise
        const bufferSize = ctx.sampleRate * 2; // 2 seconds of audio
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          // Brownian noise filter (integrates white noise)
          output[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = output[i];
          // Scale it up
          output[i] *= 3.5;
        }

        const noiseNode = ctx.createBufferSource();
        noiseNode.buffer = noiseBuffer;
        noiseNode.loop = true;

        // Create lowpass filter to make it sound like rain
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 400; // Soothing low frequency

        noiseNode.connect(filter);
        filter.connect(masterGain);
        noiseNode.start();
        
        noiseSourceRef.current = noiseNode;
      } 
      else if (type === 'alpha') {
        // Generate Binaural Hum (Alpha waves, 10Hz difference)
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(150, ctx.currentTime); // Left channel frequency
        
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(160, ctx.currentTime); // Right channel frequency (Creates 10Hz Alpha beat)

        // Split channels to create binaural beats
        const panner1 = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        const panner2 = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

        if (panner1 && panner2) {
          panner1.pan.setValueAtTime(-1, ctx.currentTime); // Pan left
          panner2.pan.setValueAtTime(1, ctx.currentTime);  // Pan right
          
          osc1.connect(panner1);
          osc2.connect(panner2);
          
          panner1.connect(masterGain);
          panner2.connect(masterGain);
        } else {
          osc1.connect(masterGain);
          osc2.connect(masterGain);
        }

        osc1.start();
        osc2.start();

        osc1Ref.current = osc1;
        osc2Ref.current = osc2;
      }

      setAmbientSound(type);
    } catch (e) {
      console.error("Failed to initialize Web Audio Synthesizer:", e);
    }
  };

  const stopAmbientSound = () => {
    try {
      if (noiseSourceRef.current) {
        noiseSourceRef.current.stop();
        noiseSourceRef.current.disconnect();
        noiseSourceRef.current = null;
      }
      if (osc1Ref.current) {
        osc1Ref.current.stop();
        osc1Ref.current.disconnect();
        osc1Ref.current = null;
      }
      if (osc2Ref.current) {
        osc2Ref.current.stop();
        osc2Ref.current.disconnect();
        osc2Ref.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
      setAmbientSound('none');
    } catch (e) {
      console.error("Error stopping sound:", e);
    }
  };

  // Stop sound on unmount
  useEffect(() => {
    return () => {
      stopAmbientSound();
    };
  }, []);

  /* ========================================================
     AI SUBTASK CHECKLIST BREAKDOWN
     ======================================================= */
  const handleAIBreakdown = async () => {
    if (!activeTask) return;
    setIsBreakingDown(true);

    try {
      const subtaskTitles = await aiBreakdownTask(activeTask.title, activeTask.description || '');
      
      const newSubtasks = subtaskTitles.map((title, idx) => ({
        id: `sub-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        title,
        completed: false
      }));

      const updatedTask: Task = {
        ...activeTask,
        subtasks: newSubtasks
      };

      onUpdateTask(updatedTask);
      
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 }
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 }
      });

    } catch (e) {
      console.error(e);
      alert("Failed to break down task. Please try again.");
    } finally {
      setIsBreakingDown(false);
    }
  };

  const toggleSubtask = (subId: string) => {
    if (!activeTask) return;
    
    const updatedSubtasks = activeTask.subtasks?.map(sub => {
      if (sub.id === subId) {
        const nextState = !sub.completed;
        if (nextState) {
          // Play micro click/complete confetti
          confetti({
            particleCount: 15,
            spread: 30,
            origin: { y: 0.8 }
          });
        }
        return { ...sub, completed: nextState };
      }
      return sub;
    }) || [];

    const updatedTask: Task = {
      ...activeTask,
      subtasks: updatedSubtasks
    };

    onUpdateTask(updatedTask);
  };

  const allSubtasksCompleted = activeTask?.subtasks && 
                               activeTask.subtasks.length > 0 && 
                               activeTask.subtasks.every(s => s.completed);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center space-x-3 mb-2">
        <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
          <Clock className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Focus Chamber</h1>
          <p className="text-gray-400 text-sm">Enter the workspace. Block out distractions and work in structured Pomodoro cycles.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Timer Console Card */}
        <div className="glass-panel p-8 rounded-2xl flex flex-col items-center justify-between text-center space-y-6 relative overflow-hidden">
          
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              {mode === 'work' ? 'FOCUS INTERVAL' : 'BREAK CYCLE'}
            </span>
            <div className="text-5xl font-display font-extrabold tracking-widest text-glow-indigo tabular-nums text-white mt-1">
              {formatTime(timeLeft)}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-4">
            <button
              onClick={resetTimer}
              className="p-3 rounded-full bg-gray-900 border border-white/10 hover:bg-gray-800 text-gray-300 transition-all cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              onClick={toggleTimer}
              className={`p-5 rounded-full text-white transition-all transform hover:scale-105 cursor-pointer ${
                isRunning 
                  ? 'bg-amber-600 hover:bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.3)]' 
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.4)]'
              }`}
            >
              {isRunning ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
            </button>
          </div>

          {/* Audio Synthesizer Panel */}
          <div className="w-full border-t border-white/5 pt-5 space-y-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest block text-left">
              Synthesized Focus Sounds
            </span>
            
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={stopAmbientSound}
                className={`py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  ambientSound === 'none' 
                    ? 'bg-gray-800 border-white/10 text-white' 
                    : 'bg-transparent border-white/5 text-gray-500 hover:text-gray-300'
                }`}
              >
                Mute
              </button>

              <button
                onClick={() => startAmbientSound('rain')}
                className={`py-2 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                  ambientSound === 'rain'
                    ? 'bg-cyan-950/40 border-cyan-500/30 text-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                    : 'bg-transparent border-white/5 text-gray-400 hover:text-gray-200'
                }`}
              >
                <span>Rain Hum</span>
              </button>

              <button
                onClick={() => startAmbientSound('alpha')}
                className={`py-2 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                  ambientSound === 'alpha'
                    ? 'bg-indigo-950/40 border-indigo-500/30 text-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.2)]'
                    : 'bg-transparent border-white/5 text-gray-400 hover:text-gray-200'
                }`}
              >
                <span>Alpha Beat</span>
              </button>
            </div>
            
            <span className="text-[10px] text-gray-500 leading-normal block text-left">
              Generated in-browser using Web Audio oscillators. No downloads required.
            </span>
          </div>

        </div>

        {/* Task checklist panel */}
        <div className="md:col-span-2 space-y-4">
          <div className="glass-panel p-6 rounded-2xl min-h-[350px] flex flex-col justify-between">
            
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="font-display font-semibold text-lg flex items-center space-x-2 text-indigo-300">
                  <CheckSquare className="w-5 h-5" />
                  <span>Target Focus Task</span>
                </h3>
                
                {/* Task selector drop-down */}
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="glass-input text-xs max-w-xs text-gray-300"
                >
                  <option value="">Select a task to focus on...</option>
                  {pendingTasks.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>

              {activeTask ? (
                <div className="space-y-4 pt-2">
                  <div className="p-4 rounded-xl bg-gray-900/40 border border-white/5">
                    <h4 className="text-md font-bold text-white">{activeTask.title}</h4>
                    <p className="text-xs text-gray-400 mt-1">{activeTask.description || 'No description provided.'}</p>
                    
                    {!activeTask.subtasks || activeTask.subtasks.length === 0 ? (
                      <button
                        onClick={handleAIBreakdown}
                        disabled={isBreakingDown}
                        className="mt-4 px-4 py-2 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/25 text-indigo-400 font-semibold text-xs transition-all duration-200 flex items-center space-x-1.5 cursor-pointer"
                      >
                        <BrainCircuit className={`w-4 h-4 ${isBreakingDown ? 'animate-spin' : ''}`} />
                        <span>{isBreakingDown ? 'AI breaking down task...' : 'AI Split Into Pomodoro Steps'}</span>
                      </button>
                    ) : null}
                  </div>

                  {activeTask.subtasks && activeTask.subtasks.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest block">
                        AI Recommended Steps
                      </span>

                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {activeTask.subtasks.map(sub => (
                          <div
                            key={sub.id}
                            onClick={() => toggleSubtask(sub.id)}
                            className={`p-3 rounded-xl border text-xs flex items-center space-x-3 cursor-pointer transition-all duration-150 ${
                              sub.completed 
                                ? 'bg-emerald-950/15 border-emerald-500/20 text-gray-400' 
                                : 'bg-gray-900/50 border-white/5 text-gray-200 hover:border-white/10'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={sub.completed}
                              onChange={() => {}} // Handled by outer click
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 focus:ring-offset-gray-900 bg-gray-800 border-white/10"
                            />
                            <span className={sub.completed ? 'line-through text-gray-500' : 'font-medium'}>{sub.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 text-xs border border-dashed border-white/5 rounded-xl flex-1 flex flex-col items-center justify-center space-y-3">
                  <Smile className="w-8 h-8 text-gray-600 animate-bounce" />
                  <span>Choose a task from the drop-down to break it down using Gemini AI.</span>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            {activeTask && (
              <div className="pt-4 border-t border-white/5 mt-4 flex justify-between items-center">
                {allSubtasksCompleted ? (
                  <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold animate-bounce">
                    <Award className="w-4 h-4" />
                    <span>All micro-steps finished!</span>
                  </div>
                ) : (
                  <span className="text-[10px] text-gray-500">
                    Estimate: {activeTask.workload} hours focus.
                  </span>
                )}

                <button
                  onClick={() => {
                    onCompleteTask(activeTask.id);
                    setSelectedTaskId('');
                    confetti({
                      particleCount: 100,
                      spread: 60,
                      origin: { y: 0.6 }
                    });
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-all duration-200 flex items-center space-x-1 cursor-pointer"
                >
                  <Smile className="w-3.5 h-3.5" />
                  <span>Mark Task Completed</span>
                </button>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
