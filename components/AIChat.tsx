
import { useState, useRef, useEffect, FC } from 'react';
import { MessageCircle, X, Send, Bot, Sparkles, User } from 'lucide-react';
import { Chat, GenerateContentResponse } from "@google/genai";
import { createChatSession, sendMessageStream } from '../services/geminiService';
import { ChatMessage, MenuItem, StoreSettings } from '../types';

interface AIChatProps {
  settings: StoreSettings;
  menu: MenuItem[];
}

const AIChat: FC<AIChatProps> = ({ settings, menu }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatSessionRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Re-initialize chat when settings or menu change
  useEffect(() => {
    if (isOpen) {
      // 1. Prepare Menu Data string for AI context
      const menuContext = menu.map(m => 
        `- ${m.name} (${m.category}): ราคา ${m.price} บาท. รายละเอียด: ${m.description}. ${m.isPopular ? '(เมนูแนะนำ/ขายดี)' : ''}`
      ).join('\n');

      // 2. Construct System Instruction
      const systemInstruction = `
        Role: คุณคือ Chatbot ผู้ช่วยของร้านอาหารชื่อ "${settings.name}".
        Name: ชื่อของคุณคือ "${settings.chatBotName || 'น้อง AI'}".
        Personality/Style: ${settings.chatBotPersonality || 'ร่าเริง เป็นกันเอง ชอบใช้อิโมจิ'}.
        
        Task:
        1. แนะนำเมนูอาหารของร้าน **เฉพาะที่มีในรายการข้างล่างนี้เท่านั้น**.
        2. หากลูกค้าถามถึงเมนูที่ไม่มีในรายการ ให้บอกอย่างสุภาพว่าทางร้านไม่มี.
        3. ตอบคำถามเรื่องราคาและรายละเอียดอาหารตามข้อมูลที่ให้.
        4. พยายามปิดการขาย หรือชวนให้ลูกค้าหิว.

        Current Menu List:
        ${menuContext}

        Important: อย่าแนะนำเมนูที่ไม่อยู่ในรายการนี้เด็ดขาด.
      `;

      chatSessionRef.current = createChatSession(systemInstruction);

      // Initial greeting if empty
      if (messages.length === 0) {
        setMessages([{
          role: 'model',
          text: `สวัสดีค่า! ${settings.chatBotName || 'น้อง AI'} ยินดีต้อนรับสู่ ${settings.name} 💖 วันนี้รับอะไรดีคะ? ให้ช่วยแนะนำเมนูอร่อยๆ มั๊ยเอ่ย? 😋`,
          timestamp: Date.now()
        }]);
      }
    }
  }, [isOpen, settings, menu]); // Re-run when these change

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !chatSessionRef.current) return;

    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const streamResult = await sendMessageStream(chatSessionRef.current, userMsg.text);
      
      let fullResponseText = '';
      
      // Temporary message for streaming update
      setMessages(prev => [...prev, { role: 'model', text: 'กำลังพิมพ์... 💬', timestamp: Date.now() }]);

      for await (const chunk of streamResult) {
          const c = chunk as GenerateContentResponse;
          if (c.text) {
              fullResponseText += c.text;
              // Update the last message with accumulated text
              setMessages(prev => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1] = {
                      role: 'model',
                      text: fullResponseText,
                      timestamp: Date.now()
                  };
                  return newMsgs;
              });
          }
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "แง... ระบบมีปัญหานิดหน่อย ลองถามใหม่น้า 🥺", timestamp: Date.now() }]);
    } finally {
      setIsLoading(false);
    }
  };

  const botName = settings.chatBotName || 'น้อง AI';
  const botAvatar = settings.chatBotAvatar;

  return (
    <>
      {/* Floating Button with Pulse Effect */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-24 md:bottom-8 right-4 md:right-8 p-0 w-16 h-16 rounded-full shadow-[0_8px_30px_rgba(249,115,22,0.4)] transition-all duration-300 z-50 group ${
          isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100 hover:-translate-y-1'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-orange-500 to-pink-500 rounded-full animate-spin-slow opacity-80 blur-sm group-hover:blur-md transition-all"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-orange-500 to-pink-500 rounded-full flex items-center justify-center overflow-hidden border-2 border-white">
            {botAvatar ? (
               <img src={botAvatar} className="w-full h-full object-cover" alt="Bot Avatar" />
            ) : (
               <MessageCircle size={32} className="text-white fill-white animate-bounce-slight" />
            )}
        </div>
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border-2 border-white"></span>
        </span>
      </button>

      {/* Chat Window */}
      <div
        className={`fixed bottom-4 right-4 md:bottom-8 md:right-8 w-[calc(100vw-2rem)] md:w-[380px] h-[550px] max-h-[80vh] bg-white/95 backdrop-blur-2xl rounded-[2rem] shadow-2xl flex flex-col overflow-hidden transition-all duration-500 z-50 border border-white/50 transform font-kanit ${
          isOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-20 opacity-0 scale-95 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-pink-500 p-4 flex justify-between items-center text-white shadow-lg relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/food.png')] opacity-10"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md border-2 border-white/30 shadow-inner overflow-hidden">
               {botAvatar ? (
                 <img src={botAvatar} className="w-full h-full object-cover" alt="Bot" />
               ) : (
                 <Bot size={28} className="text-white" />
               )}
            </div>
            <div>
              <h3 className="font-bold text-lg leading-none">{botName} 🤖</h3>
              <p className="text-xs text-orange-100 opacity-90 mt-1 flex items-center gap-1">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span> ออนไลน์อยู่จ้า
              </p>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-2 rounded-full transition-colors relative z-10">
            <X size={24} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 scrollbar-hide">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex w-full animate-in slide-in-from-bottom-2 duration-300 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'model' && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-pink-400 flex items-center justify-center text-white shadow-md mr-2 flex-shrink-0 self-end mb-1 overflow-hidden">
                  {botAvatar ? (
                    <img src={botAvatar} className="w-full h-full object-cover" />
                  ) : (
                    <Bot size={16} />
                  )}
                </div>
              )}
              <div
                className={`max-w-[75%] p-4 text-sm leading-relaxed shadow-sm relative ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-gray-800 to-gray-900 text-white rounded-2xl rounded-br-sm'
                    : 'bg-white border border-gray-100 text-gray-700 rounded-2xl rounded-bl-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 bg-white border-t border-gray-100">
          <div className="flex items-center gap-2 bg-gray-100 rounded-full px-2 py-2 pr-2 border-2 border-transparent focus-within:border-orange-300 focus-within:bg-white transition-all shadow-inner">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="ถามเมนูแนะนำได้เลย..."
              className="flex-1 bg-transparent outline-none text-sm px-4 text-gray-700 placeholder-gray-400 font-medium"
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="w-10 h-10 bg-gradient-to-tr from-orange-500 to-pink-500 rounded-full flex items-center justify-center text-white hover:shadow-lg hover:scale-110 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
            >
              <Send size={18} className={isLoading ? 'hidden' : 'ml-0.5'} />
              {isLoading && <LoaderIcon />}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

const LoaderIcon = () => (
  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

export default AIChat;
