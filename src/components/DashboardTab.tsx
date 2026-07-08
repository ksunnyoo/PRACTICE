import React, { useState, useEffect, useRef } from "react";
import { 
  Play, Pause, AlertTriangle, CheckCircle2, Cpu, Flame, 
  Gauge, TrendingUp, HelpCircle, Activity, Sparkles, AlertOctagon 
} from "lucide-react";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell 
} from "recharts";
import { SensorRecord, AnomalyAlert } from "../types";
import { sensorsMeta } from "../data/propulsionDataset";

interface DashboardTabProps {
  records: SensorRecord[];
  activeRecordIndex: number;
  setActiveRecordIndex: React.Dispatch<React.SetStateAction<number>>;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  samplingRate: number; // 10 or 100 Hz
  thresholdSensitivity: number; // 0 to 100
  alerts: AnomalyAlert[];
  addAlert: (alert: AnomalyAlert) => void;
  onAnalyzeRecord: (record: SensorRecord) => Promise<void>;
  isAnalyzing: boolean;
  activeAnalysis: any;
}

export default function DashboardTab({
  records,
  activeRecordIndex,
  setActiveRecordIndex,
  isPlaying,
  setIsPlaying,
  samplingRate,
  thresholdSensitivity,
  alerts,
  addAlert,
  onAnalyzeRecord,
  isAnalyzing,
  activeAnalysis,
}: DashboardTabProps) {
  const currentRecord = records[activeRecordIndex];
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-play telemetry stream simulation
  useEffect(() => {
    if (isPlaying) {
      const intervalMs = samplingRate === 100 ? 200 : 800; // Fast vs standard stream
      timerRef.current = setInterval(() => {
        setActiveRecordIndex((prev) => (prev + 1) % records.length);
      }, intervalMs);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, samplingRate, records.length, setActiveRecordIndex]);

  // Monitor active record for threshold breaches to trigger live alerts within 3 seconds
  useEffect(() => {
    if (!currentRecord) return;

    // Custom threshold breaches based on user settings
    // Base limits adjusted by sensitivity (sensitivity lowers the limit)
    const sensMultiplier = 1 + (100 - thresholdSensitivity) / 200; // ranges from 1 to 1.5
    const t48Limit = 850 * sensMultiplier; // ~850 to ~1275 °C
    const kmcLimit = 0.95 + (thresholdSensitivity / 2000); // 0.95 to 1.0 (ranges from 0.95 to 0.98)

    const violatingMetrics: string[] = [];
    let severity: "WARNING" | "CRITICAL" = "WARNING";
    let message = "";
    let cause = "";
    let sensorImpacts = [];

    if (currentRecord.T48 > t48Limit) {
      severity = "CRITICAL";
      violatingMetrics.push(`T48 (HP Turbine Exit Temp): ${currentRecord.T48.toFixed(1)}°C (Limit: ${t48Limit.toFixed(1)}°C)`);
      message = "배기 가스 온도(T48) 극초과 임계치 감지";
      cause = "터빈 출구 온도가 설계 한계치를 초과하여 블레이드 열화 위협이 가속화되고 있습니다.";
      sensorImpacts.push({ sensor: "T48", contribution: 65 });
    }

    if (currentRecord.kMc < kmcLimit) {
      severity = currentRecord.kMc < 0.952 ? "CRITICAL" : "WARNING";
      violatingMetrics.push(`kMc (Compressor Decay): ${currentRecord.kMc.toFixed(3)} (Limit: ${kmcLimit.toFixed(3)})`);
      message = `압축기(Compressor) 성능 열화 감지 [${severity}]`;
      cause = "압축기 블레이드의 스케일 축적 또는 물리적 변형으로 인한 공기 유량 감소가 의심됩니다.";
      sensorImpacts.push({ sensor: "kMc", contribution: 55 });
    }

    if (violatingMetrics.length > 0) {
      // Avoid duplication
      const alertExists = alerts.some(
        (a) => a.metrics.some((m) => violatingMetrics.includes(m)) && 
        Math.abs(new Date(a.timestamp).getTime() - new Date().getTime()) < 10000
      );

      if (!alertExists) {
        addAlert({
          id: `alert-${Date.now()}-${currentRecord.id}`,
          timestamp: new Date().toISOString(),
          severity,
          message,
          metrics: violatingMetrics,
          cause,
          sensorImpacts: sensorImpacts.length > 0 ? sensorImpacts : [{ sensor: "T48", contribution: 40 }],
        });
      }
    }
  }, [currentRecord, thresholdSensitivity, addAlert, alerts]);

  if (!currentRecord) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="animate-spin text-teal-400 mr-2" />
        <span>센서 원격 수집 스트림 대기 중...</span>
      </div>
    );
  }

  // Determine current system severity display
  const getStatusDisplay = () => {
    if (currentRecord.kMc < 0.952 || currentRecord.T48 > 950) {
      return {
        label: "CRITICAL",
        color: "text-rose-400 bg-rose-500/10 border-rose-500/30",
        icon: <AlertOctagon className="w-5 h-5 text-rose-400" />
      };
    } else if (currentRecord.kMc < 0.98 || currentRecord.T48 > 750) {
      return {
        label: "WARNING",
        color: "text-amber-400 bg-amber-500/10 border-amber-500/30",
        icon: <AlertTriangle className="w-5 h-5 text-amber-400" />
      };
    } else {
      return {
        label: "GOOD",
        color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" />
      };
    }
  };

  const status = getStatusDisplay();

  // Create rolling history for charts (last 10 records up to active index)
  const getRollingHistory = () => {
    const history = [];
    const size = 12;
    for (let i = size - 1; i >= 0; i--) {
      const idx = (activeRecordIndex - i + records.length) % records.length;
      history.push({
        ...records[idx],
        time: `-${i}s`
      });
    }
    return history;
  };

  const rollingData = getRollingHistory();

  return (
    <div className="space-y-6" id="dashboard-tab-container">
      {/* Real-time Status Card & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4" id="dashboard-status-grid">
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-display font-semibold text-lg text-slate-200">원격 시운전 계측 제어기 (DAQ Simulator)</span>
              <span className="px-2 py-0.5 rounded text-xs bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono">ST40M Marine Turbine</span>
            </div>
            <p className="text-sm text-slate-400">
              실시간 18채널 다원 물리 센서 피드가 감지 및 시각화되는 메인 콘솔입니다. 슬라이더로 데이터 수집 스트림을 직접 조절 가능합니다.
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 self-end md:self-auto">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                isPlaying 
                  ? "bg-amber-600 hover:bg-amber-700 text-white" 
                  : "bg-teal-500 hover:bg-teal-600 text-slate-950"
              }`}
              id="telemetry-toggle-btn"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? "스트리밍 일시정지" : "실시간 스트리밍"}
            </button>
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 font-mono">ACTIVE RECORD</span>
              <span className="text-sm font-semibold text-slate-200 font-mono">#{currentRecord.id} / {records.length}</span>
            </div>
          </div>
        </div>

        {/* Current State Classification */}
        <div className={`border rounded-xl p-5 flex flex-col justify-between ${status.color}`} id="current-state-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-mono tracking-wider opacity-75">엔진 종합 상태 계통</span>
            {status.icon}
          </div>
          <div>
            <div className="text-3xl font-display font-bold leading-tight tracking-wider">{status.label}</div>
            <p className="text-xs mt-1 opacity-80 font-mono">
              kMc: {currentRecord.kMc.toFixed(4)} | kMt: {currentRecord.kMt.toFixed(4)}
            </p>
          </div>
        </div>
      </div>

      {/* Main Sensor Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4" id="main-sensors-grid">
        {/* RPM */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-teal-400" />
            GT 회전수 (GTn)
          </span>
          <div className="mt-2">
            <div className="text-2xl font-mono font-bold text-teal-400">
              {currentRecord.GTn.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <span className="text-xs text-slate-500 font-mono">RPM</span>
          </div>
        </div>

        {/* Speed */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
            선박 속도 (v)
          </span>
          <div className="mt-2">
            <div className="text-2xl font-mono font-bold text-sky-400">{currentRecord.v.toFixed(1)}</div>
            <span className="text-xs text-slate-500 font-mono">KNOTS</span>
          </div>
        </div>

        {/* T48 Temp */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            배기 온도 (T48)
          </span>
          <div className="mt-2">
            <div className={`text-2xl font-mono font-bold ${currentRecord.T48 > 900 ? "text-rose-400" : "text-amber-400"}`}>
              {currentRecord.T48.toFixed(1)}
            </div>
            <span className="text-xs text-slate-500 font-mono">°C (Safe: &lt;900)</span>
          </div>
        </div>

        {/* Compressor pressure P2 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            출구 압력 (P2)
          </span>
          <div className="mt-2">
            <div className="text-2xl font-mono font-bold text-emerald-400">{currentRecord.P2.toFixed(3)}</div>
            <span className="text-xs text-slate-500 font-mono">BAR</span>
          </div>
        </div>

        {/* Fuel flow mf */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            연료 소모율 (mf)
          </span>
          <div className="mt-2">
            <div className="text-2xl font-mono font-bold text-purple-400">{currentRecord.mf.toFixed(3)}</div>
            <span className="text-xs text-slate-500 font-mono">KG/S</span>
          </div>
        </div>

        {/* GT Shaft Torque */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-indigo-400" />
            샤프트 토크 (GTT)
          </span>
          <div className="mt-2">
            <div className="text-2xl font-mono font-bold text-indigo-400">
              {currentRecord.GTT.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <span className="text-xs text-slate-500 font-mono">KN M</span>
          </div>
        </div>
      </div>

      {/* Real-time Tracking Chart & AI XAI Diagnosis Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="telemetry-diagnostics-layout">
        {/* Real-time Graph */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5" id="realtime-telemetry-chart">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-400" />
              배기 가스 온도(T48) 및 가스터빈 RPM(GTn) 롤링 트렌드
            </h3>
            <span className="text-xs text-slate-500 font-mono">최근 12초 롤링 스트림</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rollingData}>
                <defs>
                  <linearGradient id="colorT48" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorGTn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#475569" fontSize={11} fontClassName="font-mono" />
                <YAxis yAxisId="left" orientation="left" stroke="#ef4444" domain={[400, 1200]} fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#14b8a6" domain={[1000, 4000]} fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }}
                  labelClassName="text-slate-400 text-xs font-mono"
                />
                <Area yAxisId="left" type="monotone" dataKey="T48" name="배기 가스 온도 (°C)" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorT48)" />
                <Area yAxisId="right" type="monotone" dataKey="GTn" name="터빈 RPM (rpm)" stroke="#14b8a6" strokeWidth={2} fillOpacity={1} fill="url(#colorGTn)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Explainable AI Diagnosis */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between" id="xai-diagnostic-widget">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Explainable AI (XAI) 정밀진단
              </h3>
              <button
                onClick={() => onAnalyzeRecord(currentRecord)}
                disabled={isAnalyzing}
                className="text-xs px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 disabled:text-slate-600 text-white font-medium flex items-center gap-1.5 transition-all"
                id="run-gemini-analysis-btn"
              >
                <Cpu className="w-3.5 h-3.5" />
                {isAnalyzing ? "AI 분석중..." : "AI 정밀분석 실행"}
              </button>
            </div>

            {activeAnalysis ? (
              <div className="space-y-4" id="xai-results-content">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${
                      activeAnalysis.severity === "CRITICAL" ? "bg-rose-500" : activeAnalysis.severity === "WARNING" ? "bg-amber-500" : "bg-emerald-500"
                    }`} />
                    <span className="font-mono text-xs font-bold text-slate-300">진단결과: {activeAnalysis.severity}</span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed font-medium">{activeAnalysis.message}</p>
                </div>

                <div>
                  <span className="text-xs text-slate-400 font-mono">AI 기여도 분석 (XAI Attribution)</span>
                  <div className="mt-2 space-y-2">
                    {activeAnalysis.sensorImpacts.map((impact: any, idx: number) => {
                      const sensorMeta = sensorsMeta.find(s => s.key === impact.sensor);
                      const label = sensorMeta ? sensorMeta.label : impact.sensor;
                      return (
                        <div key={idx}>
                          <div className="flex items-center justify-between text-xs mb-1 font-mono">
                            <span className="text-slate-300">{label}</span>
                            <span className="text-indigo-400 font-semibold">+{impact.contribution}%</span>
                          </div>
                          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-indigo-500 h-full rounded-full transition-all duration-1000" 
                              style={{ width: `${Math.min(100, Math.max(5, impact.contribution))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-lg">
                  <span className="text-xs text-indigo-400 font-semibold block mb-1 font-mono">원인 및 현장 가이드</span>
                  <p className="text-xs text-slate-300 leading-relaxed">{activeAnalysis.cause}</p>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-800 rounded-xl h-64">
                <HelpCircle className="w-8 h-8 text-slate-600 mb-2" />
                <span className="text-sm font-medium text-slate-400">데이터 미분석 상태</span>
                <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                  "AI 정밀분석 실행" 버튼을 누르시면, Gemini 모델이 18채널 데이터를 물리적 규칙과 비교 검증하여 설명 가능한 진단 결과를 로드합니다.
                </p>
              </div>
            )}
          </div>

          {activeAnalysis && (
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 font-mono text-center">
              Gemini 3.5 Flash 실시간 추론 연동 완료
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
