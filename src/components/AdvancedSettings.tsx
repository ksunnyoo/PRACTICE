import React, { useState } from "react";
import { Settings, Shield, Sliders, RefreshCw, CheckCircle } from "lucide-react";

interface AdvancedSettingsProps {
  samplingRate: number;
  setSamplingRate: (rate: number) => void;
  thresholdSensitivity: number;
  setThresholdSensitivity: (sens: number) => void;
  userRole: "ENGINEER" | "DATA_SCIENTIST" | "ADMIN";
  setUserRole: (role: "ENGINEER" | "DATA_SCIENTIST" | "ADMIN") => void;
}

export default function AdvancedSettings({
  samplingRate,
  setSamplingRate,
  thresholdSensitivity,
  setThresholdSensitivity,
  userRole,
  setUserRole,
}: AdvancedSettingsProps) {
  const [retrainInterval, setRetrainInterval] = useState("500hours");
  const [schedulerStatus, setSchedulerStatus] = useState("정상 대기중");
  const [isRetraining, setIsRetraining] = useState(false);

  const handleRetrainNow = () => {
    setIsRetraining(true);
    setSchedulerStatus("AI 가중치 재계산 파인튜닝 시작...");
    setTimeout(() => {
      setIsRetraining(false);
      setSchedulerStatus("모델 파인튜닝 성공 (신규 520시간 데이터 융합 완료)");
    }, 2500);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6" id="settings-container">
      <div>
        <h2 className="text-xl font-display font-semibold text-slate-100 flex items-center gap-2">
          <Settings className="w-5 h-5 text-teal-400" />
          AI STUDIO 어드밴스드 추가 설정 (Advanced Settings)
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          데이터 샘플링 주파수 조율, 이상 탐지 알림 민감도 튜닝, RBAC 권한 스위처 및 딥러닝 스케줄러를 직접 통제합니다.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="settings-grid">
        {/* Left column: Sliders & Sensitivities */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-6">
          <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sliders className="w-4 h-4 text-teal-400" />
            계측 변수 및 감지 감도 커스텀
          </h3>

          {/* Sampling Rate */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">데이터 샘플링 레이트 (Sampling Rate)</span>
              <span className="text-teal-400 font-bold">{samplingRate} Hz</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSamplingRate(10)}
                className={`flex-1 py-2 text-xs rounded-lg border font-mono transition-all ${
                  samplingRate === 10
                    ? "bg-teal-500/10 text-teal-400 border-teal-500/40 font-bold"
                    : "bg-slate-900 text-slate-500 border-slate-800 hover:border-slate-700"
                }`}
              >
                10 Hz (일반)
              </button>
              <button
                onClick={() => setSamplingRate(100)}
                className={`flex-1 py-2 text-xs rounded-lg border font-mono transition-all ${
                  samplingRate === 100
                    ? "bg-teal-500/10 text-teal-400 border-teal-500/40 font-bold"
                    : "bg-slate-900 text-slate-500 border-slate-800 hover:border-slate-700"
                }`}
              >
                100 Hz (고속 분석)
              </button>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
              * 센서 수집 주기 가속에 따라 고속 통계 분석을 활성화하여 과도기 이상 현상을 더 조밀하게 포착합니다.
            </p>
          </div>

          {/* Sensitivity */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">이상 탐지 민감도 (Sensitivity Threshold)</span>
              <span className="text-indigo-400 font-bold">{thresholdSensitivity} %</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={thresholdSensitivity}
              onChange={(e) => setThresholdSensitivity(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>낮음 (보수적 감지)</span>
              <span>보통</span>
              <span>높음 (미세 변동 감지)</span>
            </div>
          </div>
        </div>

        {/* Right column: Scheduler & RBAC */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-6">
          <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-3">
            <Shield className="w-4 h-4 text-indigo-400" />
            보안 등급 권한(RBAC) 및 학습 스케줄러
          </h3>

          {/* RBAC switcher */}
          <div className="space-y-2">
            <span className="text-xs text-slate-400 font-mono block">사용자 역할 스위치 (RBAC)</span>
            <div className="grid grid-cols-3 gap-2">
              {["ENGINEER", "DATA_SCIENTIST", "ADMIN"].map((role) => (
                <button
                  key={role}
                  onClick={() => setUserRole(role as any)}
                  className={`py-2 text-[10px] font-bold rounded-lg border font-mono transition-all ${
                    userRole === role
                      ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/40"
                      : "bg-slate-900 text-slate-500 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
            <div className="p-3.5 bg-slate-900/50 rounded-lg text-[10px] text-slate-400 leading-relaxed font-mono border border-slate-800">
              {userRole === "ENGINEER" && "🛡️ ENGINEER 등급: 실시간 스트림 관측, 경보 마킹 및 피드백 전송 권한을 보유합니다."}
              {userRole === "DATA_SCIENTIST" && "🧪 DATA SCIENTIST 등급: 임계 경계선 변경, 학습 모델 튜닝 및 하이퍼파라미터 조율 권한을 획득합니다."}
              {userRole === "ADMIN" && "👑 ADMIN 등급: 시스템 자원 조절, 백엔드 로깅 접근 및 전체 스케줄러 오버라이드가 가능합니다."}
            </div>
          </div>

          {/* Scheduler batch settings */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">자동 재학습 스케줄러 (Retraining Scheduler)</span>
              <select
                value={retrainInterval}
                onChange={(e) => setRetrainInterval(e.target.value)}
                className="bg-slate-900 text-slate-300 border border-slate-800 rounded px-2 py-1 outline-none text-xs"
              >
                <option value="500hours">신규 데이터 500시간 누적시</option>
                <option value="monthly">매월 1일 주기 배치</option>
                <option value="manual">수동 실행 전용</option>
              </select>
            </div>

            <div className="p-3.5 bg-slate-900/50 rounded-lg flex items-center justify-between border border-slate-800">
              <div className="font-mono text-[10px]">
                <span className="text-slate-500 block">SCHEDULER STATUS</span>
                <span className="text-slate-300 font-bold mt-0.5 block">{schedulerStatus}</span>
              </div>
              <button
                onClick={handleRetrainNow}
                disabled={isRetraining}
                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold font-mono flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isRetraining ? "animate-spin" : ""}`} />
                즉시 재학습
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
