export interface SensorRecord {
  id: number;
  lp: number;      // Lever position
  v: number;       // Ship speed [knots]
  GTT: number;     // Gas Turbine shaft torque [kN m]
  GTn: number;     // Gas Turbine rate of revolutions [rpm]
  GGn: number;     // Gas Generator rate of revolutions [rpm]
  Ts: number;      // Starboard Propeller Torque [kN]
  Tp: number;      // Port Propeller Torque [kN]
  T48: number;     // HP Turbine exit temperature [C]
  T1: number;      // GT Compressor inlet air temperature [C]
  T2: number;      // GT Compressor outlet air temperature [C]
  P48: number;     // HP Turbine exit pressure [bar]
  P1: number;      // GT Compressor inlet air pressure [bar]
  P2: number;      // GT Compressor outlet air pressure [bar]
  Pexh: number;    // Gas Turbine exhaust gas pressure [bar]
  TIC: number;     // Turbine Injection Control [%]
  mf: number;      // Fuel flow [kg/s]
  kMc: number;     // GT Compressor decay state coefficient
  kMt: number;     // GT Turbine decay state coefficient
  timestamp: string; // Dynamic simulated ISO string
}

export interface AnomalyAlert {
  id: string;
  timestamp: string;
  severity: "WARNING" | "CRITICAL";
  message: string;
  metrics: string[]; // List of violating metrics (e.g. "T48: 635.4°C")
  cause: string;     // XAI Explanation
  sensorImpacts: { sensor: string; contribution: number }[]; // Feature importance for XAI
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

export interface EDAResult {
  missingValuesCount: number;
  outliersDetected: number;
  recommendations: string[];
  summaryStatistics: {
    sensor: string;
    label: string;
    unit: string;
    min: number;
    max: number;
    avg: number;
    std: number;
  }[];
}
