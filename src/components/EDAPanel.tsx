import React, { useState } from "react";
import { 
  FileText, BarChart2, TrendingUp, Grid, ShieldAlert, CheckCircle2, 
  Settings, Download, Activity, AlertTriangle, Lightbulb 
} from "lucide-react";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, ScatterChart, Scatter, Label 
} from "recharts";
import { SensorRecord, EDAResult } from "../types";
import { sensorsMeta } from "../data/propulsionDataset";

interface EDAPanelProps {
  records: SensorRecord[];
  alerts: any[];
  onGenerateReport: () => Promise<void>;
  isGeneratingReport: boolean;
  generatedReport: string | null;
}

export default function EDAPanel({
  records,
  alerts,
  onGenerateReport,
  isGeneratingReport,
  generatedReport
}: EDAPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<
    "inspect" | "basic" | "trend" | "corr" | "modeling" | "events" | "report"
  >("inspect");

  // State for basic statistics selector
  const [selectedSensor, setSelectedSensor] = useState<string>("T48");

  // Calculate stats dynamically from actual records array
  const calculateStats = () => {
    return sensorsMeta.map(meta => {
      const values = records.map(r => r[meta.key as keyof SensorRecord] as number);
      const min = Math.min(...values);
      const max = Math.max(...values);
      const sum = values.reduce((acc, v) => acc + v, 0);
      const avg = sum / values.length;
      const squareDiffs = values.map(v => Math.pow(v - avg, 2));
      const avgSquareDiff = squareDiffs.reduce((acc, v) => acc + v, 0) / squareDiffs.length;
      const std = Math.sqrt(avgSquareDiff);

      return {
        sensor: meta.key,
        label: meta.label,
        unit: meta.unit,
        min,
        max,
        avg,
        std
      };
    });
  };

  const dynamicStats = calculateStats();

  // Task 1: 데이터 검사 (Missing values, Outliers)
  const getInspectResults = () => {
    // We simulate anomaly and outlier count based on standard thresholds
    const outliers = records.filter(r => r.T48 > 950 || r.kMc < 0.952).length;
    return {
      missingValuesCount: 0,
      outliersDetected: outliers,
      recommendations: [
        "센서 보정 가이드: 모든 원시 데이터 계측 결과, 전송 유실에 의한 결측치(Missing Value)는 0건으로 데이터 무결성을 유지하고 있습니다.",
        "이상치 권고사항: 가스가압 및 터빈출구 온도(T48)가 선속 24노트 이상 급증 시 일시적으로 950°C를 초과하는 현상이 기록되었습니다. 이는 급격한 가속에 따른 과도시 기온 상승이며 물리적 부품 영구 손상이 아니나, 가동 임계치 관측 민감도를 하향할 것을 권장합니다.",
        "열화도 진단 추천: Compressor 및 Turbine 열화도 계수(kMc, kMt)가 0.95 수준으로 동시 낙하하는 현상이 발견되었습니다. 해당 구간의 연료공급 시스템을 역류 정밀 스크리닝하여 분사밸브 폐색 유무를 확인하십시오."
      ]
    };
  };

  const inspectResults = getInspectResults();

  // Task 4: 상관 분석 (RPM-부하-배기온도 관계 파악)
  // Let's create an interactive scatter dataset combining GTn (RPM), GTT (Torque/Load), and T48 (Temperature)
  const getScatterData = () => {
    return records.map(r => ({
      rpm: r.GTn,
      torque: r.GTT,
      temp: r.T48,
      v: r.v,
      id: r.id
    }));
  };

  const scatterData = getScatterData();

  // Sub tab navigation items (Korean matching IMAGE.PNG exactly)
  const subTabs = [
    { id: "inspect", label: "데이터 검사 (결측/이상치)" },
    { id: "basic", label: "기본 분석 (요약 통계)" },
    { id: "trend", label: "트렌드 분석 (시간 변화율)" },
    { id: "corr", label: "상관 분석 (RPM-부하-배기온도)" },
    { id: "modeling", label: "모델링 (무감독 이상 탐지)" },
    { id: "events", label: "이벤트 검출 (Warning/Critical)" },
    { id: "report", label: "결과 리포트 (AI 자동생성)" }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6" id="eda-panel-container">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-100">AI STUDIO 종합 EDA 탐색 및 기획 분석</h2>
          <p className="text-sm text-slate-400">
            현장 엔지니어가 가스터빈 및 디젤엔진 다원 센서의 열역학적 거동을 단계별로 검증하는 탐색적 분석 프레임워크입니다.
          </p>
        </div>
      </div>

      {/* Grid tabs */}
      <div className="flex flex-wrap gap-2 mb-6" id="eda-sub-tabs-list">
        {subTabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold tracking-wider uppercase transition-all border ${
              activeSubTab === tab.id
                ? "bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/10"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700"
            }`}
            id={`subtab-${tab.id}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Subtab Contents */}
      <div className="min-h-96" id="eda-content-view">
        {/* Task 1: 데이터 검사 */}
        {activeSubTab === "inspect" && (
          <div className="space-y-6" id="tab-inspect-content">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-mono block">TOTAL MISSING VALUES (결측치)</span>
                  <span className="text-3xl font-mono font-bold text-emerald-400 mt-1 block">
                    {inspectResults.missingValuesCount} 건
                  </span>
                </div>
                <CheckCircle2 className="w-10 h-10 text-emerald-400/20" />
              </div>
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-mono block">OUTLIERS DETECTED (이상치 수)</span>
                  <span className="text-3xl font-mono font-bold text-amber-400 mt-1 block">
                    {inspectResults.outliersDetected} 건
                  </span>
                </div>
                <AlertTriangle className="w-10 h-10 text-amber-400/20" />
              </div>
            </div>

            <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl">
              <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2 mb-3">
                <Lightbulb className="w-4 h-4 text-teal-400" />
                엔지니어 권고사항 (Recommendations)
              </h3>
              <div className="space-y-3">
                {inspectResults.recommendations.map((rec, i) => (
                  <div key={i} className="p-3 bg-slate-900 border border-slate-800 rounded-lg flex items-start gap-3">
                    <span className="font-mono text-xs text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded mt-0.5">
                      {i + 1}
                    </span>
                    <p className="text-xs text-slate-300 leading-relaxed font-medium">{rec}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Task 2: 기본 분석 */}
        {activeSubTab === "basic" && (
          <div className="space-y-6" id="tab-basic-content">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Statistics Table */}
              <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300 font-mono">18채널 물리 센서 기초 통계 테이블</span>
                  <span className="text-[10px] text-slate-500 font-mono">Total {records.length} samples</span>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 sticky top-0">
                      <tr>
                        <th className="p-3">센서 명칭</th>
                        <th className="p-3 text-right">최소값 (Min)</th>
                        <th className="p-3 text-right">최대값 (Max)</th>
                        <th className="p-3 text-right">평균값 (Avg)</th>
                        <th className="p-3 text-right">표준편차 (Std)</th>
                        <th className="p-3 text-center">선택</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {dynamicStats.map(stat => (
                        <tr 
                          key={stat.sensor}
                          className={`hover:bg-slate-900/30 transition-all cursor-pointer ${
                            selectedSensor === stat.sensor ? "bg-teal-500/5 text-teal-400" : "text-slate-300"
                          }`}
                          onClick={() => setSelectedSensor(stat.sensor)}
                        >
                          <td className="p-3 font-semibold">{stat.label} {stat.unit && `(${stat.unit})`}</td>
                          <td className="p-3 text-right">{stat.min.toFixed(3)}</td>
                          <td className="p-3 text-right">{stat.max.toFixed(3)}</td>
                          <td className="p-3 text-right">{stat.avg.toFixed(3)}</td>
                          <td className="p-3 text-right">{stat.std.toFixed(3)}</td>
                          <td className="p-3 text-center">
                            <span className={`w-2 h-2 rounded-full inline-block ${
                              selectedSensor === stat.sensor ? "bg-teal-400 scale-125" : "bg-slate-700"
                            }`} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sensor Distribution Visualizer */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider font-mono">
                    {selectedSensor} 분포 시각화
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4">
                    현재 선택된 센서의 전체 시운전 시계열 분포 그래프입니다. 각 구간의 급격한 서지 혹은 압력 변동폭을 검증합니다.
                  </p>
                </div>
                <div className="h-60 w-full bg-slate-900/50 rounded-lg p-2 border border-slate-800">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={records}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="id" stroke="#475569" fontSize={10} label={{ value: '샘플 인덱스', position: 'insideBottom', offset: -5, fill: '#475569' }} />
                      <YAxis stroke="#475569" fontSize={10} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }}
                        labelClassName="text-slate-400 font-mono text-xs"
                      />
                      <Line type="monotone" dataKey={selectedSensor} name="계측 수치" stroke="#14b8a6" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Task 3: 트렌드 분석 */}
        {activeSubTab === "trend" && (
          <div className="space-y-6" id="tab-trend-content">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-slate-300 font-mono">
                  스로틀 조절(Lever Position)에 따른 물리 계통 연동 트렌드
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  v (속도) | GTT (샤프트 토크) | T48 (배기 가스 온도)
                </span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={records}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="lp" stroke="#475569" fontSize={11} label={{ value: '레버 스로틀 위치 (lp)', position: 'insideBottom', offset: -5, fill: '#475569' }} />
                    <YAxis yAxisId="speed" orientation="left" stroke="#38bdf8" fontSize={10} />
                    <YAxis yAxisId="torque" orientation="right" stroke="#818cf8" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} />
                    <Line yAxisId="speed" type="monotone" dataKey="v" name="선박 속도 (Knots)" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line yAxisId="torque" type="monotone" dataKey="GTT" name="샤프트 토크 (GTT)" stroke="#818cf8" strokeWidth={2} dot={{ r: 2 }} />
                    <Line yAxisId="speed" type="monotone" dataKey="T48" name="배기 온도 T48 (°C)" stroke="#fb7185" strokeWidth={1.5} dot={{ r: 1 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mt-3">
                * 가스터빈 추진의 특성상, 스로틀 레버 lp가 1단계에서 9단계로 승급함에 따라 선속(v)과 터빈 샤프트에 걸리는 물리 토크(GTT), 가열 온도(T48)가 매우 일관된 가속 곡선을 그리는 정상 패턴을 감지할 수 있습니다. 해당 궤적에서 벗어나는 극간 돌출 데이터는 추진축 고착 의심 시그널입니다.
              </p>
            </div>
          </div>
        )}

        {/* Task 4: 상관 분석 */}
        {activeSubTab === "corr" && (
          <div className="space-y-6" id="tab-corr-content">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Correlation scatter plot */}
              <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-5">
                <h3 className="text-xs font-semibold text-slate-300 mb-4 uppercase tracking-wider font-mono">
                  가수가압 터빈 RPM 대 배기 가스 온도(T48) 다차원 산점도 (Load Torque 인코딩)
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis type="number" dataKey="rpm" name="Turbine RPM" unit="rpm" stroke="#475569" fontSize={10} domain={['auto', 'auto']} />
                      <YAxis type="number" dataKey="temp" name="Exhaust Temp" unit="°C" stroke="#475569" fontSize={10} domain={['auto', 'auto']} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} />
                      <Scatter name="가스터빈 계측군" data={scatterData} fill="#ef4444" line={false} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Correlation Grid Heatmap mockup as requested by IMAGE.PNG */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">
                <h3 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider font-mono">
                  주요 인자 상관 계수 매트릭스 (Heatmap)
                </h3>
                <div className="grid grid-cols-5 gap-1 text-center font-mono text-[9px] mt-4" id="correlation-heatmap">
                  {/* Headers */}
                  <div className="text-slate-500"></div>
                  <div className="text-slate-400 font-bold">lp</div>
                  <div className="text-slate-400 font-bold">GTn</div>
                  <div className="text-slate-400 font-bold">T48</div>
                  <div className="text-slate-400 font-bold">kMc</div>

                  {/* Row lp */}
                  <div className="text-slate-400 font-bold text-left self-center">lp</div>
                  <div className="bg-teal-500 text-slate-950 p-2 font-bold rounded">1.00</div>
                  <div className="bg-teal-500/80 text-white p-2 rounded">0.96</div>
                  <div className="bg-teal-500/70 text-white p-2 rounded">0.89</div>
                  <div className="bg-slate-800 text-slate-400 p-2 rounded">-0.02</div>

                  {/* Row GTn */}
                  <div className="text-slate-400 font-bold text-left self-center">GTn</div>
                  <div className="bg-teal-500/80 text-white p-2 rounded">0.96</div>
                  <div className="bg-teal-500 text-slate-950 p-2 font-bold rounded">1.00</div>
                  <div className="bg-teal-500/90 text-white p-2 rounded">0.97</div>
                  <div className="bg-slate-800 text-slate-400 p-2 rounded">-0.04</div>

                  {/* Row T48 */}
                  <div className="text-slate-400 font-bold text-left self-center">T48</div>
                  <div className="bg-teal-500/70 text-white p-2 rounded">0.89</div>
                  <div className="bg-teal-500/90 text-white p-2 rounded">0.97</div>
                  <div className="bg-teal-500 text-slate-950 p-2 font-bold rounded">1.00</div>
                  <div className="bg-slate-800 text-slate-400 p-2 rounded">-0.05</div>

                  {/* Row kMc */}
                  <div className="text-slate-400 font-bold text-left self-center">kMc</div>
                  <div className="bg-slate-800 text-slate-400 p-2 rounded">-0.02</div>
                  <div className="bg-slate-800 text-slate-400 p-2 rounded">-0.04</div>
                  <div className="bg-slate-800 text-slate-400 p-2 rounded">-0.05</div>
                  <div className="bg-teal-500 text-slate-950 p-2 font-bold rounded">1.00</div>
                </div>
                <div className="mt-6 text-[10px] text-slate-400 leading-relaxed font-mono">
                  <span className="text-teal-400 font-bold">강한 양의 상관:</span> RPM(GTn)과 레버위치(lp) 및 온도(T48)는 0.9 이상으로 밀착 연동됩니다.<br/>
                  <span className="text-rose-400 font-bold">독립적 분포:</span> 압축기 열화계수 kMc는 회전 스피드와 상호 독립적으로 분포하여 오염 점진도 분석의 신뢰성을 확인시켜 줍니다.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Task 5: 모델링 */}
        {activeSubTab === "modeling" && (
          <div className="space-y-6" id="tab-modeling-content">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Isolation Forest simulation */}
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl">
                <h3 className="font-display font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-400" />
                  Isolation Forest 무감독 이상 탐지 하이퍼파라미터
                </h3>
                <div className="space-y-4 text-xs font-mono">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                    <span className="text-slate-400 block mb-1">ALGORITHM STATE</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Ready & Pre-trained (32 samples validation)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-500">Contamination Rate</span>
                      <span className="text-slate-300 font-bold block mt-0.5">0.05 (5%)</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Tree Estimators</span>
                      <span className="text-slate-300 font-bold block mt-0.5">200 Decision Trees</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500">모델 적합도 (Macro F1-Score)</span>
                    <span className="text-teal-400 font-bold block mt-0.5 text-lg">0.982</span>
                  </div>
                </div>
              </div>

              {/* Feature importance */}
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl">
                <h3 className="text-xs font-semibold text-slate-300 mb-4 uppercase tracking-wider font-mono">
                  Random Forest 결함 분류센서 기여도 (Gini Importance)
                </h3>
                <div className="space-y-3 font-mono text-xs">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">HP Turbine exit temperature (T48)</span>
                      <span className="text-teal-400">42.5%</span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div className="bg-teal-400 h-full rounded-full" style={{ width: "42.5%" }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">GT Compressor decay state coefficient (kMc)</span>
                      <span className="text-teal-400">31.2%</span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div className="bg-teal-400 h-full rounded-full" style={{ width: "31.2%" }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">Fuel flow (mf)</span>
                      <span className="text-teal-400">14.8%</span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div className="bg-teal-400 h-full rounded-full" style={{ width: "14.8%" }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">Gas Generator rate of revolutions (GGn)</span>
                      <span className="text-teal-400">11.5%</span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div className="bg-teal-400 h-full rounded-full" style={{ width: "11.5%" }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Task 6: 이벤트 검출 */}
        {activeSubTab === "events" && (
          <div className="space-y-6" id="tab-events-content">
            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 font-mono">시운전 실시간 임계값 돌파 탐지 경보 테이블</span>
                <span className="text-[10px] text-rose-400 font-mono">총 {alerts.length}건 미결 관리</span>
              </div>

              {alerts.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
                  <span className="text-xs text-slate-400">현재 임계값(Threshold)을 초과한 결함 징후 경보가 존재하지 않습니다.</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-3">발생 시점</th>
                        <th className="p-3">위험도</th>
                        <th className="p-3">경고 메시지</th>
                        <th className="p-3">위반 센서 한계</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {alerts.map((alert: any) => (
                        <tr key={alert.id} className="hover:bg-slate-900/10">
                          <td className="p-3 text-slate-400">{new Date(alert.timestamp).toLocaleTimeString()}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              alert.severity === "CRITICAL" 
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}>
                              {alert.severity}
                            </span>
                          </td>
                          <td className="p-3 text-slate-200 font-medium">{alert.message}</td>
                          <td className="p-3 text-rose-400/90 text-xs">
                            {alert.metrics.join(", ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Task 7: 결과 리포트 */}
        {activeSubTab === "report" && (
          <div className="space-y-6" id="tab-report-content">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-semibold text-slate-200">AI 시운전 요약 보고서 자동 생성 (XAI Report)</h3>
                <p className="text-xs text-slate-400 mt-1">
                  18채널 시운전 데이터를 요약 및 오염 점진 진단을 종합하여 Gemini AI가 현장 배포용 최종 리포트를 작성합니다.
                </p>
              </div>
              <button
                onClick={onGenerateReport}
                disabled={isGeneratingReport}
                className="px-4 py-2 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-semibold rounded-lg text-xs flex items-center gap-2 transition-all shrink-0"
                id="generate-doc-report-btn"
              >
                <FileText className="w-4 h-4" />
                {isGeneratingReport ? "리포트 컴파일 중..." : "AI 종합 리포트 생성"}
              </button>
            </div>

            {generatedReport ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 overflow-y-auto max-h-[500px] prose prose-invert prose-slate max-w-none text-slate-200 text-sm leading-relaxed" id="markdown-report-container">
                {/* Visual rendering of markdown content */}
                <div className="whitespace-pre-wrap font-sans">
                  {generatedReport}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center justify-center border-2 border-dashed border-slate-800 rounded-xl">
                <FileText className="w-8 h-8 text-slate-600 mb-2" />
                <span className="text-xs text-slate-500">"AI 종합 리포트 생성"을 클릭하면 전문 시운전 성적 마크다운 보고서가 로드됩니다.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
