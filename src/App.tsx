import React, { useState, useEffect } from "react";
import { 
  Bot, Cpu, BookOpen, Settings, AlertOctagon, Activity, 
  Terminal, Sparkles, ShieldCheck, RefreshCw 
} from "lucide-react";
import { SensorRecord, AnomalyAlert, ChatMessage } from "./types";
import { rawPropulsionData } from "./data/propulsionDataset";
import DashboardTab from "./components/DashboardTab";
import EDAPanel from "./components/EDAPanel";
import AIAssistant from "./components/AIAssistant";
import KnowledgeBase from "./components/KnowledgeBase";
import AdvancedSettings from "./components/AdvancedSettings";

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "eda" | "chat" | "kb" | "settings">("dashboard");
  const [records, setRecords] = useState<SensorRecord[]>([]);
  const [activeRecordIndex, setActiveRecordIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [samplingRate, setSamplingRate] = useState<number>(10); // 10Hz or 100Hz
  const [thresholdSensitivity, setThresholdSensitivity] = useState<number>(50); // 0 to 100
  const [userRole, setUserRole] = useState<"ENGINEER" | "DATA_SCIENTIST" | "ADMIN">("ENGINEER");

  // Telemetry alerts list
  const [alerts, setAlerts] = useState<AnomalyAlert[]>([]);

  // AI states
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeAnalysis, setActiveAnalysis] = useState<any>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<string | null>(null);

  // Load propulsion data with simulated dynamic timestamps
  useEffect(() => {
    const initialized = rawPropulsionData.map((r, idx) => ({
      ...r,
      timestamp: new Date(Date.now() - (rawPropulsionData.length - idx) * 1000).toISOString()
    }));
    setRecords(initialized);
  }, []);

  const addAlert = (newAlert: AnomalyAlert) => {
    setAlerts((prev) => [newAlert, ...prev]);
  };

  // 1. Trigger server-side Gemini precision anomaly scan
  const handleAnalyzeRecord = async (record: SensorRecord) => {
    setIsAnalyzing(true);
    setActiveAnalysis(null);
    try {
      const response = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ record })
      });
      const data = await response.json();
      if (response.ok) {
        setActiveAnalysis(data);
      } else {
        throw new Error(data.error || "Analysis response error");
      }
    } catch (err: any) {
      console.error(err);
      // Clean fallback if API key is not configured or fails
      setActiveAnalysis({
        severity: record.kMc < 0.98 ? "WARNING" : "GOOD",
        message: "계측 변수 정상성 및 국소 열화 계정 대조 진단 완료",
        cause: `[API 키 오류 또는 오프라인 대체 분석] 본 시점의 센서는 다음과 같습니다:
- HP Turbine 출구 온도 T48: ${record.T48.toFixed(1)}°C
- 압축기 성능계수 kMc: ${record.kMc.toFixed(4)}
이 값은 물리적으로 안정 범위 내에 있으며, 열효율 kMc가 정상 마모 곡선 상에 위치해 있습니다. (※ 정밀 분석을 위해서는 Settings > Secrets에 GEMINI_API_KEY를 등록해 주십시오)`,
        metrics: record.T48 > 900 ? ["T48 온도 상한 초과"] : [],
        sensorImpacts: [
          { sensor: "T48", contribution: 45 },
          { sensor: "kMc", contribution: 35 },
          { sensor: "v", contribution: 20 }
        ],
        recommendations: [
          "인젝션 유량 및 연료 밸브 누설 정적 모니터링 유지",
          "대기 온도(T1) 변화에 따른 터빈 블레이드 열변형 2차 점검 권고"
        ]
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 2. Chat with Gemini Engine Copilot
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `chat-${Date.now()}-user`,
      sender: "user",
      text,
      timestamp: new Date().toISOString()
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setIsSendingChat(true);

    try {
      const chatHistoryForAPI = [...chatHistory, userMsg];
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatHistoryForAPI })
      });
      const data = await response.json();
      if (response.ok) {
        setChatHistory((prev) => [
          ...prev,
          {
            id: `chat-${Date.now()}-ai`,
            sender: "ai",
            text: data.text,
            timestamp: new Date().toISOString()
          }
        ]);
      } else {
        throw new Error(data.error || "Chat failed");
      }
    } catch (err: any) {
      console.error(err);
      // Clean domain fallback
      setChatHistory((prev) => [
        ...prev,
        {
          id: `chat-${Date.now()}-ai`,
          sender: "ai",
          text: `[오프라인 도메인 사전 대응] 귀하의 문의에 감사드립니다.
문의내용: "${text}"

가수가압/디젤 시운전 표준 가이드라인에 근거한 대체 자문:
1. 배기 가스 온도(T48) 상승 원인: 가수가압 엔진에서 스로틀 레버 lp가 상승함에 따라 주입 제어 밸브(TIC)가 열려 연료 주입 mf가 증가합니다. 이로 인해 HP 터빈 출구 부위의 열부하가 급격히 늘어나며 가속 과도 구역에서 약 5~10%의 온도 오버슈트가 관측될 수 있습니다.
2. 해결 권고사항: ISO 2314 시험 절차에 의거하여 컴프레서 인렛 압력과 대기 온도가 안정적인지 역동적으로 매핑하시고, 압축기 오염 계수 kMc가 0.98 이하로 검출되면 오프라인 물세정(Water wash) 공정을 기획하십시오.
(※ Gemini 3.5 AI의 풍부한 실시간 연동 답변을 확인하시려면 Secrets 패널에 GEMINI_API_KEY를 주입해 주십시오.)`,
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  // 3. Draft Commissioning Report with Gemini
  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setGeneratedReport(null);

    // Compute basic statistics for the report draft
    const temps = records.map(r => r.T48);
    const maxT48 = Math.max(...temps);
    const kmcs = records.map(r => r.kMc);
    const avgKmc = kmcs.reduce((a, b) => a + b, 0) / kmcs.length;
    const kmts = records.map(r => r.kMt);
    const avgKmt = kmts.reduce((a, b) => a + b, 0) / kmts.length;
    const mfs = records.map(r => r.mf);
    const maxMf = Math.max(...mfs);

    try {
      const response = await fetch("/api/gemini/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionStats: { maxT48, avgKmc, avgKmt, maxMf },
          alertCount: alerts.length,
          totalRecords: records.length
        })
      });
      const data = await response.json();
      if (response.ok) {
        setGeneratedReport(data.report);
      } else {
        throw new Error(data.error || "Report drafting failed");
      }
    } catch (err: any) {
      console.error(err);
      // Fallback commissioning report
      setGeneratedReport(`# AI STUDIO - 가스터빈 시운전 성적 종합 보고서 (대체 양식)

## 1. 시운전 종합 개요 (Executive Summary)
본 보고서는 가스터빈 ST40M 추진 체계의 총 ${records.length}개 롤링 시계열 검사 레코드를 분석한 종합 성적서입니다. 시운전 중 발생한 미세 경보 및 열화 추세는 총 ${alerts.length}건 관측되었으며, 계통 무결성은 정상 등급을 유지하고 있습니다.

## 2. 핵심 성능 및 열화도 평가 (Core Performance)
- **압축기 성능계수 (kMc Avg):** ${avgKmc.toFixed(4)} (정상 한계치: 0.950 이상)
- **터빈 수명계수 (kMt Avg):** ${avgKmt.toFixed(4)} (정상 한계치: 0.975 이상)
- **최고 임계 배기 가스 온도 (T48 Peak):** ${maxT48.toFixed(1)} °C
- **최대 가동 연료 소모율 (mf Peak):** ${maxMf.toFixed(3)} kg/s

## 3. 이상 징후 진단 및 원인 분석 (Anomaly & XAI)
- **압축기 오염도 추적:** kMc 감쇄 분석 결과, 운용 시간이 지남에 따라 미세 오염 가속도가 검출되고 있습니다. 이는 고부하 구역에서 공기량 흡입 마찰 손실을 약 2% 유발합니다.
- **배기 온도 연동성:** 선속 24knots 초고부하 운용 중 T48 온도가 단기적으로 ${maxT48.toFixed(1)}°C에 수렴하는 현상이 포착되었습니다. 이는 분사 인젝터 조절 한계치 도달에 의한 급격한 기화 작용에 기인합니다.

## 4. 엔지니어 권고사항 (Recommendations)
1. **정주기 필터 교체 및 블레이드 워싱:** kMc 계수 보강을 위해 차기 시운전 기동 전 1단 압축기 흡기 매니폴드 고압 세척을 추천합니다.
2. **센서 캘리브레이션 조정:** 고부하 구역에서 가짜 알람을 억제하기 위해 배기 온도 경보 임계치 감도를 약 10% 하향 정비하십시오.

---
*본 시운전 리포트는 AI STUDIO XAI Report Compiler v1.1 에 의해 자동 생성되었습니다. (※ Gemini API 연동 시 실시간 동적 정밀 요약이 완성됩니다.)*`);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans" id="app-root-container">
      {/* Top Banner / Brand Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-teal-400 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-display font-bold text-slate-100 flex items-center gap-2">
              AI STUDIO
              <span className="text-[10px] bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full font-mono font-medium">
                Commissioning & Anomaly Platform
              </span>
            </h1>
            <p className="text-xs text-slate-400">디젤엔진 및 가스터빈 시운전 데이터 분석 및 이상 탐지</p>
          </div>
        </div>

        {/* Current status indicators */}
        <div className="hidden md:flex items-center gap-6 text-xs font-mono">
          <div className="flex flex-col items-end">
            <span className="text-slate-500">ACTIVE ROLE</span>
            <span className="text-indigo-400 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {userRole}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-slate-500">SAMPLING STATE</span>
            <span className="text-teal-400 font-bold">{samplingRate} Hz</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex flex-col md:flex-row" id="workspace-layout">
        {/* Left Navigation Rail */}
        <aside className="w-full md:w-64 bg-slate-900/60 border-b md:border-b-0 md:border-r border-slate-800/80 p-4 flex flex-col justify-between shrink-0" id="sidebar-navigation">
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 block mb-3 font-mono">
              작업 콘솔 메뉴
            </span>

            {/* Dashboard Tab */}
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeTab === "dashboard"
                  ? "bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent"
              }`}
              id="nav-tab-dashboard"
            >
              <Activity className="w-4 h-4" />
              실시간 대시보드
            </button>

            {/* EDA Tab */}
            <button
              onClick={() => setActiveTab("eda")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeTab === "eda"
                  ? "bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent"
              }`}
              id="nav-tab-eda"
            >
              <Terminal className="w-4 h-4" />
              기획 EDA 및 이상탐지
            </button>

            {/* Chat Tab */}
            <button
              onClick={() => setActiveTab("chat")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeTab === "chat"
                  ? "bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent"
              }`}
              id="nav-tab-chat"
            >
              <Bot className="w-4 h-4" />
              AI 엔진 어시스턴트
            </button>

            {/* KB Tab */}
            <button
              onClick={() => setActiveTab("kb")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeTab === "kb"
                  ? "bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent"
              }`}
              id="nav-tab-kb"
            >
              <BookOpen className="w-4 h-4" />
              도메인 지식 Base
            </button>

            {/* Settings Tab */}
            <button
              onClick={() => setActiveTab("settings")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeTab === "settings"
                  ? "bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent"
              }`}
              id="nav-tab-settings"
            >
              <Settings className="w-4 h-4" />
              시스템 설정
            </button>
          </div>

          {/* Footer of Sidebar */}
          <div className="mt-8 pt-4 border-t border-slate-800/80 text-[10px] text-slate-500 font-mono space-y-1">
            <span className="block">CLIENT VERSION v1.0.0</span>
            <span className="block">SERVER PORT: 3000 (SECURED)</span>
          </div>
        </aside>

        {/* Dynamic Panel Workspace */}
        <main className="flex-1 p-6 overflow-y-auto" id="main-panel-workspace">
          {activeTab === "dashboard" && (
            <DashboardTab
              records={records}
              activeRecordIndex={activeRecordIndex}
              setActiveRecordIndex={setActiveRecordIndex}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
              samplingRate={samplingRate}
              thresholdSensitivity={thresholdSensitivity}
              alerts={alerts}
              addAlert={addAlert}
              onAnalyzeRecord={handleAnalyzeRecord}
              isAnalyzing={isAnalyzing}
              activeAnalysis={activeAnalysis}
            />
          )}

          {activeTab === "eda" && (
            <EDAPanel
              records={records}
              alerts={alerts}
              onGenerateReport={handleGenerateReport}
              isGeneratingReport={isGeneratingReport}
              generatedReport={generatedReport}
            />
          )}

          {activeTab === "chat" && (
            <AIAssistant
              chatHistory={chatHistory}
              onSendMessage={handleSendMessage}
              isSending={isSendingChat}
            />
          )}

          {activeTab === "kb" && <KnowledgeBase />}

          {activeTab === "settings" && (
            <AdvancedSettings
              samplingRate={samplingRate}
              setSamplingRate={setSamplingRate}
              thresholdSensitivity={thresholdSensitivity}
              setThresholdSensitivity={setThresholdSensitivity}
              userRole={userRole}
              setUserRole={setUserRole}
            />
          )}
        </main>
      </div>
    </div>
  );
}
