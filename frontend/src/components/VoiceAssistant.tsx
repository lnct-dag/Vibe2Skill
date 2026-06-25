import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Sparkles, BrainCircuit, Play, CheckCircle, PlusCircle, Volume2, VolumeX, MessageSquare } from 'lucide-react';
import type { Task } from '../services/firebase';
import { aiProcessVoiceCommand } from '../services/gemini';
import type { VoiceActionResult } from '../services/gemini';

interface VoiceAssistantProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onCompleteTask: (id: string) => void;
  onGenerateSchedule: () => void;
  onFocusTask: (task: Task) => void;
}

interface Message {
  sender: 'user' | 'pilot';
  text: string;
  actionExecuted?: string;
  timestamp: Date;
}

export default function VoiceAssistant({
  tasks,
  onAddTask,
  onCompleteTask,
  onGenerateSchedule,
  onFocusTask
}: VoiceAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'pilot',
      text: "Hello! I am your AI Productivity Pilot. Click the microphone and speak a command (e.g. 'plan my day' or 'add write essay task due tomorrow') or type in the box below.",
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [recognition, setRecognition] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error:", e);
        setIsListening(false);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        handleSendMessage(transcript);
      };

      setRecognition(rec);
    }
  }, []);

  const startListening = () => {
    if (recognition) {
      try {
        // Cancel any ongoing speech synthesis
        window.speechSynthesis.cancel();
        recognition.start();
      } catch (e) {
        console.error(e);
      }
    } else {
      alert("Speech recognition is not supported in this browser. Please type your command instead!");
    }
  };

  const stopListening = () => {
    if (recognition) {
      recognition.stop();
    }
  };

  const speakText = (text: string) => {
    if (!soundEnabled) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Select a nice premium female or default voice if available
      const voices = window.speechSynthesis.getVoices();
      const premiumVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Natural'));
      if (premiumVoice) utterance.voice = premiumVoice;

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("Speech synthesis failed:", e);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isProcessing) return;
    
    // 1. Add user message
    const userMsg: Message = {
      sender: 'user',
      text: text,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsProcessing(true);

    try {
      // 2. Call Gemini voice parsing model
      const result: VoiceActionResult = await aiProcessVoiceCommand(text, tasks);
      
      // 3. Execute actions based on AI findings
      let actionLabel = "";
      if (result.action === 'ADD_TASK' && result.data?.taskTitle) {
        onAddTask({
          title: result.data.taskTitle,
          description: "Created via voice command",
          deadline: result.data.taskDeadline || new Date(Date.now() + 86400000).toISOString(),
          urgency: result.data.taskUrgency || 3,
          importance: result.data.taskImportance || 3,
          workload: 1,
          category: 'other',
          status: 'pending',
          subtasks: []
        });
        actionLabel = `Added task: "${result.data.taskTitle}"`;
      } 
      else if (result.action === 'PLAN_DAY') {
        onGenerateSchedule();
        actionLabel = "Regenerated daily schedule";
      } 
      else if (result.action === 'FOCUS_MODE') {
        const taskToFocus = tasks.find(t => t.id === result.data?.taskId) || 
                            tasks.find(t => t.title.toLowerCase().includes(result.data?.taskTitle?.toLowerCase() || ''));
        if (taskToFocus) {
          onFocusTask(taskToFocus);
          actionLabel = `Opened Focus chamber for: "${taskToFocus.title}"`;
        } else {
          // Mock focus activation
          actionLabel = "Opened Focus Chamber";
        }
      }
      else if (result.action === 'COMPLETE_TASK' && result.data?.taskId) {
        onCompleteTask(result.data.taskId);
        const taskName = tasks.find(t => t.id === result.data?.taskId)?.title || "";
        actionLabel = `Completed task: "${taskName}"`;
      }

      // 4. Add Pilot reply
      const pilotMsg: Message = {
        sender: 'pilot',
        text: result.speech,
        actionExecuted: actionLabel,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, pilotMsg]);
      speakText(result.speech);

    } catch (error: any) {
      console.error(error);
      const errMsg: Message = {
        sender: 'pilot',
        text: "I couldn't process that command. There might be an issue with your Gemini connection.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errMsg]);
      speakText(errMsg.text);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(inputText);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl mx-auto h-[calc(100vh-12rem)] min-h-[500px]">
      
      {/* Voice Chat Console */}
      <div className="lg:col-span-2 glass-panel rounded-2xl flex flex-col overflow-hidden h-full">
        {/* Console Header */}
        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-gray-900/40">
          <div className="flex items-center space-x-2">
            <BrainCircuit className="w-5 h-5 text-indigo-400 animate-pulse" />
            <span className="font-display font-bold text-sm">Copilot Communications Link</span>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border border-white/5 transition-all ${
              soundEnabled ? 'text-indigo-400 bg-indigo-500/10' : 'text-gray-400'
            }`}
            title={soundEnabled ? 'Mute AI' : 'Unmute AI'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        {/* Message Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((msg, index) => {
            const isPilot = msg.sender === 'pilot';
            return (
              <div
                key={index}
                className={`flex ${isPilot ? 'justify-start' : 'justify-end'} animate-in fade-in slide-in-from-bottom-2 duration-200`}
              >
                <div className={`max-w-[80%] p-4 rounded-2xl flex flex-col space-y-2 ${
                  isPilot 
                    ? 'bg-gray-900/60 border border-white/15 rounded-tl-none text-gray-200' 
                    : 'bg-indigo-600 text-white rounded-tr-none'
                }`}>
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                  
                  {msg.actionExecuted && (
                    <div className="flex items-center space-x-1.5 text-[10px] py-1 px-2 rounded-md bg-white/5 border border-white/5 text-cyan-300">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span><strong>Triggered:</strong> {msg.actionExecuted}</span>
                    </div>
                  )}

                  <span className="text-[9px] text-gray-500 text-right self-end mt-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}
          {isProcessing && (
            <div className="flex justify-start">
              <div className="bg-gray-900/60 border border-white/10 rounded-2xl rounded-tl-none p-4 space-y-2 text-gray-400 text-xs flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
                <span>Copilot is writing...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-white/5 bg-gray-900/40">
          <form onSubmit={handleInputSubmit} className="flex gap-2 relative items-center">
            
            {/* Pulsing Mic Button */}
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`p-3.5 rounded-xl border relative shrink-0 transition-all ${
                isListening 
                  ? 'bg-red-500/20 border-red-500 text-red-400' 
                  : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20'
              } cursor-pointer`}
            >
              {isListening && (
                <div className="absolute inset-0 w-full h-full rounded-xl bg-red-500/30 wave-ring"></div>
              )}
              {isListening ? <MicOff className="w-5 h-5 animate-pulse" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              placeholder={isListening ? "Listening..." : "Ask your copilot to do something..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isListening}
              className="glass-input flex-1 disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isListening}
              className="p-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white shrink-0 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Guide Panel */}
      <div className="glass-panel p-6 rounded-2xl h-full flex flex-col justify-between space-y-4 overflow-y-auto">
        <div className="space-y-4">
          <h3 className="font-display font-bold text-lg flex items-center space-x-2 text-indigo-300">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            <span>Spoken Command Manual</span>
          </h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            DeadlinePilot AI can perform action workflows in response to your natural voice statements. Click the mic and try saying:
          </p>

          <div className="space-y-3 pt-2">
            <div className="p-3 rounded-xl bg-gray-900/40 border border-white/5 text-xs space-y-1">
              <span className="text-indigo-300 font-semibold block">Create a Task:</span>
              <p className="italic text-gray-400">"Add prepare slides task due tomorrow at 5 PM"</p>
              <div className="flex items-center space-x-1 text-[9px] text-cyan-400 mt-1 font-semibold">
                <PlusCircle className="w-3 h-3" />
                <span>Extracts due date and creates task</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-900/40 border border-white/5 text-xs space-y-1">
              <span className="text-indigo-300 font-semibold block">Plan Schedule:</span>
              <p className="italic text-gray-400">"Create my daily schedule"</p>
              <div className="flex items-center space-x-1 text-[9px] text-cyan-400 mt-1 font-semibold">
                <BrainCircuit className="w-3 h-3" />
                <span>Triggers AI schedule calculation</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-900/40 border border-white/5 text-xs space-y-1">
              <span className="text-indigo-300 font-semibold block">Start Focus Block:</span>
              <p className="italic text-gray-400">"Focus mode for writing report"</p>
              <div className="flex items-center space-x-1 text-[9px] text-cyan-400 mt-1 font-semibold">
                <Play className="w-3 h-3" />
                <span>Redirects to Pomodoro focus mode</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-900/40 border border-white/5 text-xs space-y-1">
              <span className="text-indigo-300 font-semibold block">Complete Task:</span>
              <p className="italic text-gray-400">"Mark report task as done"</p>
              <div className="flex items-center space-x-1 text-[9px] text-cyan-400 mt-1 font-semibold">
                <CheckCircle className="w-3 h-3" />
                <span>Marks matching item completed</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/10 text-[10px] text-indigo-300 leading-relaxed">
          <strong>Visual Indicator:</strong> While the microphone is active, you will see a red glowing border with sonar wave rings. Speak clearly at your default volume.
        </div>
      </div>
    </div>
  );
}
