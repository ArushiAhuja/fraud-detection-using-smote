
/**
 * Core types for the Fraud Detection Dashboard
 */

export enum ImbalanceStrategy {
  SMOTE = 'SMOTE',
  CLASS_WEIGHTING = 'Class Weighting',
  ISOLATION_FOREST = 'Isolation Forest'
}

export interface MetricPoint {
  threshold: number;
  precision: number;
  recall: number;
  fpr: number; // False Positive Rate
  cost: number;
}

export interface StrategyPerformance {
  name: ImbalanceStrategy;
  description: string;
  data: MetricPoint[];
  optimalThreshold: number;
  aucPR: number;
}

export interface SegmentMetric {
  segment: string;
  avgValue: number;
  fraudRate: number;
  optimalThreshold: number;
  detectionRate: number;
}

export interface BusinessConstraints {
  maxFPR: number; // Target < 0.1%
  frictionCostPerFP: number; // e.g. $50 (customer service call + attrition risk)
  avgLossPerFN: number; // e.g. $250 (average unauthorized transaction amount)
}

export interface SyntheticTransaction {
  id: string;
  amount: number;
  merchantCategory: string;
  userTenureDays: number;
  velocity: number; // tx per hour
  deviceScore: number; // 0-1 (higher is riskier)
  isFraud: boolean;
  predictionScore?: number;
}
