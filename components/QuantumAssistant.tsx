import React, { useState, useRef, useEffect } from 'react';
import { askQuantumAssistant } from '../services/geminiService';

const QuantumAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [chat, setChat] = useState<{role: 'user' | 'bot', text: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat]);

  const handleSend = async () => {
    if (!query.trim()) return;
    const userMsg = query;
    setQuery('');
    setChat(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const response = await askQuantumAssistant(userMsg);
      setChat(prev => [...prev, { role: 'bot', text: response || 'No response' }]);
    } catch {
      setChat(prev => [...prev, { role: 'bot', text: 'Quantum telemetry link busy. Please retry.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-[1050]">
      {isOpen ? (
        <div 
          className="w-80 md:w-96 rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 duration-300"
          style={{
            background: 'var(--surface-panel)',
            border: '1px solid var(--surface-border)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.25)',
          }}
        >
          <div 
            className="p-5 flex justify-between items-center"
            style={{
              background: 'var(--surface-base)',
              borderBottom: '1px solid var(--surface-border)',
            }}
          >
            <div className="flex items-center space-x-3">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <h3 className="font-bold text-xs uppercase tracking-widest font-display" style={{ color: 'var(--content-main)' }}>
                Quantum Consultant
              </h3>
            </div>
            <button 
              onClick={() => setIsOpen(false)} 
              className="transition-colors interactive cursor-pointer"
              style={{ color: 'var(--content-dim)' }}
            >
              <iconify-icon icon="solar:close-circle-linear" width="20"></iconify-icon>
            </button>
          </div>
          
          <div ref={scrollRef} className="h-80 overflow-y-auto p-5 space-y-4 bg-transparent custom-scrollbar">
            {chat.length === 0 && (
              <div className="text-xs text-center py-10 font-mono uppercase tracking-tight" style={{ color: 'var(--content-sub)' }}>
                IDENTIFICATION REQUIRED. <br/> ASK A QUANTUM INQUIRY.
              </div>
            )}
            {chat.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div 
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs font-mono leading-relaxed ${
                    msg.role === 'user' 
                    ? 'bg-quantum-500/15 border border-quantum-500/30' 
                    : 'bg-surface-base/80 border border-surface-border'
                  }`}
                  style={{
                    color: msg.role === 'user' ? 'var(--quantum-500)' : 'var(--content-main)',
                  }}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div 
                  className="rounded-2xl px-4 py-3 text-xs border font-mono animate-pulse uppercase tracking-tight"
                  style={{
                    background: 'var(--surface-base)',
                    borderColor: 'var(--surface-border)',
                    color: 'var(--content-sub)',
                  }}
                >
                  SYNTHESIZING...
                </div>
              </div>
            )}
          </div>

          <div 
            className="p-4 flex space-x-2"
            style={{
              borderTop: '1px solid var(--surface-border)',
              background: 'var(--surface-base)',
            }}
          >
            <input 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Query protocol..."
              className="flex-1 rounded-full px-4 py-2 text-xs focus:outline-none transition-colors interactive font-mono"
              style={{
                background: 'var(--surface-panel)',
                border: '1px solid var(--surface-border)',
                color: 'var(--content-main)',
              }}
            />
            <button 
              onClick={handleSend}
              disabled={loading}
              className="px-4 py-2 rounded-full disabled:opacity-50 transition-colors interactive cursor-pointer font-bold text-xs"
              style={{
                background: 'var(--accent)',
                color: 'var(--surface-base)',
              }}
            >
              <iconify-icon icon="solar:arrow-right-linear" width="18"></iconify-icon>
            </button>
          </div>
        </div>
      ) : (
        <button 
          onClick={() => setIsOpen(true)}
          className="p-4 rounded-full shadow-2xl hover:scale-110 transition-all group interactive cursor-pointer flex items-center justify-center"
          style={{
            background: 'var(--accent)',
            color: 'var(--surface-base)',
            boxShadow: '0 10px 30px rgba(var(--accent-rgb), 0.4)',
          }}
        >
          <iconify-icon icon="solar:chat-round-dots-linear" width="24" className="group-hover:rotate-12 transition-transform"></iconify-icon>
        </button>
      )}
    </div>
  );
};

export default QuantumAssistant;
