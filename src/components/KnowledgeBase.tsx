import React from "react";
import { BookOpen, ShieldAlert, FileText, Settings, Heart, AlertTriangle } from "lucide-react";

export default function KnowledgeBase() {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6" id="knowledge-base-container">
      <div>
        <h2 className="text-xl font-display font-semibold text-slate-100 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-teal-400" />
          가스터빈 및 디젤엔진 시운전 도메인 지식 베이스 (Knowledge Base)
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          정교한 열역학적 진단 모델 및 고장분류(FDIR) 예측 모델이 가동 중 실시간으로 참조하는 규범과 도메인 지식 데이터 베이스입니다.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="knowledge-sections-grid">
        {/* Section 1: Engine design specification */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">
          <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
            <FileText className="w-4 h-4 text-sky-400" />
            엔진 설계사양 및 임계 범위 가이드북
          </h3>
          <div className="space-y-3 text-xs leading-relaxed font-mono">
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-500">모델명 (Engine Model)</span>
              <span className="text-slate-300 font-semibold">ST40M Marine Gas Turbine (Pratt & Whitney Aero)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-500">최대 개발 출력 (Max Cruise Power)</span>
              <span className="text-slate-300 font-semibold">4,039 kW @ 14,600 rpm</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-500">압축기 압축비 (Compression Ratio πc)</span>
              <span className="text-slate-300 font-semibold">18 : 1</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-500">터빈 입구 온도 제한 (Peak Operating T3*)</span>
              <span className="text-rose-400 font-bold">1,477 °C (1750 K)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-500">HP Turbine 출구 안전 한계 (T48 Limit)</span>
              <span className="text-amber-400 font-semibold">900 °C (연속 운전 시 한계)</span>
            </div>
          </div>
        </div>

        {/* Section 2: Physical rulesets */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">
          <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
            도메인 룰셋 및 현장 노하우 물리 규칙
          </h3>
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-900/50 border border-slate-800 rounded-lg">
              <span className="font-semibold text-teal-400 block mb-1 font-mono">물리 부조화 규칙 (Physical Counter-Intuitive Rule)</span>
              <p className="text-slate-400 leading-relaxed font-mono">
                "엔진 RPM(GTn)이 급감하고 있는데 압축기 출구 압력(P2)이 비정상적으로 상승하는 것은 열역학적 쇄도로, 터보차저 축 고착 혹은 흡배기 블레이드 폐색(Surge) 가능성을 나타냅니다."
              </p>
            </div>
            <div className="p-3 bg-slate-900/50 border border-slate-800 rounded-lg">
              <span className="font-semibold text-rose-400 block mb-1 font-mono">열화 및 마모 진단 규칙 (Degradation Decay Ruleset)</span>
              <p className="text-slate-400 leading-relaxed font-mono">
                "압축기 계수 kMc가 0.95 영역으로 점진 낙하하고 연료 공급 mf가 급증함에도 속도 v가 정체 시, 연료분사 인젝터 폐쇄 혹은 저온압축기 고형염 적층 오염으로 진단합니다."
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: International ISO standards */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">
        <h3 className="font-display font-semibold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
          <FileText className="w-4 h-4 text-indigo-400" />
          국제 표준 및 선박 시운전 규격 (International Standards)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-lg">
            <span className="font-bold text-slate-300 block mb-1">ISO 3046</span>
            <span className="text-slate-500 block mb-2">왕복식 내연기관 성능 규격</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              선박 디젤엔진 시험 운전 시 표준 대기조건(T1=288K, P1=1bar) 보정 및 연료 소모량 측정 오차 보정 절차를 명기합니다.
            </p>
          </div>
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-lg">
            <span className="font-bold text-slate-300 block mb-1">ISO 2314</span>
            <span className="text-slate-500 block mb-2">가스터빈 성능 시험 절차</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              가스터빈 추진 장치의 열효율(Thermal Efficiency), 기계적 출력, 배기 가스 독성 및 배압 측정 방식을 규정합니다.
            </p>
          </div>
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-lg">
            <span className="font-bold text-slate-300 block mb-1">ISO 10816</span>
            <span className="text-slate-500 block mb-2">비회전식 축 지지 구조 진동 규격</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              시운전 구간 내 엔진 RPM 상승 시 베어링 및 지지 축에서 발생하는 반경 진동 속도(mm/s) 등급 경보 한계를 규정합니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
