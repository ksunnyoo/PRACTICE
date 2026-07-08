import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Bot, User, Cpu, AlertTriangle } from "lucide-react";
import { ChatMessage } from "../types";

interface AIAssistantProps {
  chatHistory: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isSending: boolean;
}

const CONVERSATION_STARTERS = [
  {
    icon: "💡",
    text: "현재 진행 중인 시운전 데이터에서 이상 징후가 발견되었나요?",
    summary: "이상 징후 점검"
  },
  {
    icon: "📊",
    text: "이번 시운전 데이터 리포트를 요약해 주고, 가장 불안정했던 구간을 찾아줘.",
    summary: "안정성 요약"
  },
  {
    icon: "🔍",
    text: "특정 RPM 구간에서 배기 온도가 급증하는 원인이 무엇인지 AI 분석 결과 보여줘.",
    summary: "배기온도 분석"
  },
  {
    icon: "⚙️",
    text: "이번 시운전 장비의 센서 보정(Calibration) 상태에 문제가 없는지 확인해 줘.",
    summary: "센서 보정 체크"
  },
  {
    icon: "🚦",
    text: "엔진 상태를 GOOD/WARNING/CRITICAL로 구분할 수 있는 세부 기준을 알려줘.",
    summary: "상태 등급 기준"
  }
];

export default function AIAssistant({
  chatHistory,
  onSendMessage,
  isSending
}: AIAssistantProps) {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const handleStarterClick = (starterText: string) => {
    if (isSending) return;
    onSendMessage(starterText);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col h-[580px]" id="ai-assistant-container">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center">
            <Bot className="w-4 h-4 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-slate-100 flex items-center gap-1.5">
              Propulsion AI Copilot <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded font-mono font-bold">XAI Active</span>
            </h2>
            <p className="text-xs text-slate-400">가리가온 선박 터빈/디젤 시운전 도메인 지식기반 AI 비서</p>
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 mb-4 min-h-0" id="chat-messages-feed">
        {chatHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center p-6 h-full">
            <Sparkles className="w-8 h-8 text-indigo-500 mb-2 animate-bounce" />
            <span className="text-sm font-semibold text-slate-300">AI STUDIO 시운전 도메인 챗봇</span>
            <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed">
              시운전 엔지니어 가이드라인, 열화 속도(kMc/kMt), ISO 표준 등 어떠한 질문이든 물어보십시오. XAI 분석 모듈과 상시 연동되어 있습니다.
            </p>
          </div>
        ) : (
          chatHistory.map(msg => (
            <div 
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${
                msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center border ${
                msg.sender === "user" 
                  ? "bg-slate-800 border-slate-700 text-slate-300" 
                  : "bg-indigo-600/10 border-indigo-500/20 text-indigo-400"
              }`}>
                {msg.sender === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>
              <div className={`p-3.5 rounded-xl text-xs leading-relaxed ${
                msg.sender === "user"
                  ? "bg-indigo-600 text-white rounded-tr-none font-medium"
                  : "bg-slate-950 border border-slate-800 text-slate-200 rounded-tl-none font-medium whitespace-pre-wrap"
              }`}>
                {msg.text}
              </div>
            </div>
          ))
        )}

        {/* Streaming / Typing indicators */}
        {isSending && (
          <div className="flex gap-3 max-w-[85%] mr-auto">
            <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center border bg-indigo-600/10 border-indigo-500/20 text-indigo-400">
              <Bot className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div className="p-3.5 rounded-xl text-xs bg-slate-950 border border-slate-800 text-slate-400 rounded-tl-none font-mono">
              엔진 센서 상관관계 및 도메인 룰셋 대조 탐색 중...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Conversation Starters (Korean Starters as requested) */}
      {chatHistory.length === 0 && (
        <div className="shrink-0 mb-4" id="chat-starters-section">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono block mb-2 font-bold">
            💡 대화 시작하기 (Conversation Starters)
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {CONVERSATION_STARTERS.map((starter, idx) => (
              <button
                key={idx}
                onClick={() => handleStarterClick(starter.text)}
                disabled={isSending}
                className="p-2.5 bg-slate-950 border border-slate-800 hover:border-indigo-500/50 hover:bg-indigo-500/5 rounded-lg text-[11px] text-slate-300 text-left flex items-start gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <span>{starter.icon}</span>
                <div className="flex-1">
                  <span className="font-semibold text-indigo-400 block">{starter.summary}</span>
                  <span className="text-slate-400 block line-clamp-1 mt-0.5">{starter.text}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="shrink-0 flex gap-2" id="chat-input-form">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isSending}
          placeholder="가도가 감소할 때 연료량이 급증하는 원인은?..."
          className="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 focus:border-indigo-500/50 rounded-xl text-xs text-slate-200 placeholder-slate-600 outline-none transition-all"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl transition-all flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
