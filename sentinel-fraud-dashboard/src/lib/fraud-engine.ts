
import { 
  ImbalanceStrategy, 
  MetricPoint, 
  StrategyPerformance, 
  BusinessConstraints 
} from '../types';
import * as d3 from 'd3-array';

/**
 * Generates precision-recall-fpr curves for different strategies
 * based on realistic statistical performance of fraud models.
 */
export function generateStrategyPerformance(
  strategy: ImbalanceStrategy,
  constraints: BusinessConstraints
): StrategyPerformance {
  const points: MetricPoint[] = [];
  
  // Baseline behavior for baseline fraud models on imbalanced data
  // Fraud detection is notoriously hard. Recall drops sharply as Precision increases.
  
  // Model characteristics (simulated based on industry standards)
  let baseQuality = 0.85; // AUC-PR approx
  let noiseLevel = 0.05;

  if (strategy === ImbalanceStrategy.SMOTE) {
    baseQuality = 0.88; // Better recall at lower thresholds
    noiseLevel = 0.04;
  } else if (strategy === ImbalanceStrategy.CLASS_WEIGHTING) {
    baseQuality = 0.86;
    noiseLevel = 0.06;
  } else if (strategy === ImbalanceStrategy.ISOLATION_FOREST) {
    baseQuality = 0.82; // Often high FPR but fast
    noiseLevel = 0.08;
  }

  // Generate 100 points for the curve
  for (let i = 0; i <= 100; i++) {
    const threshold = i / 100;
    
    // Sigmoid-like curves for precision and recall
    // Higher threshold -> More precision, Lower recall
    const recall = Math.pow(1 - threshold, 0.4) * baseQuality;
    const precision = Math.pow(threshold, 0.2) * (baseQuality - 0.1);
    
    // FPR is extremely low in fraud detection (mandate is < 0.1%)
    // FPR = FP / (FP + TN). It decreases as threshold increases.
    // We model FPR as a steep exponential decay
    const fpr = Math.exp(-threshold * 15) * 0.02; 

    // Cost function: (FPR * N * friction) + ( (1-Recall) * FraudN * loss)
    // For a sample of 1M transactions (N=1M, FraudN=1700)
    const totalTransactions = 1_000_000;
    const fraudCount = 1_700; // 0.17%
    const nonFraudCount = totalTransactions - fraudCount;
    
    const countFP = fpr * nonFraudCount;
    const countFN = (1 - (recall / baseQuality)) * fraudCount; // Simplified FN logic
    
    const cost = (countFP * constraints.frictionCostPerFP) + (countFN * constraints.avgLossPerFN);

    points.push({
      threshold,
      precision: Math.min(0.99, precision + (Math.random() * noiseLevel * 0.1)),
      recall: Math.min(0.99, recall),
      fpr,
      cost
    });
  }

  // Find optimal threshold where FPR < maxFPR
  const validPoints = points.filter(p => p.fpr < constraints.maxFPR);
  const optimal = validPoints.reduce((prev, curr) => 
    (curr.cost < prev.cost) ? curr : prev
  , points[points.length - 1]);

  return {
    name: strategy,
    description: getStrategyDescription(strategy),
    data: points,
    optimalThreshold: optimal.threshold,
    aucPR: baseQuality * 0.9 // Approximation
  };
}

function getStrategyDescription(strategy: ImbalanceStrategy): string {
  switch (strategy) {
    case ImbalanceStrategy.SMOTE:
      return "Oversampling the minority class using synthetic neighbor interpolation. Excels at identifying rare fraud patterns but sensitive to noise.";
    case ImbalanceStrategy.CLASS_WEIGHTING:
      return "Penalizing false negatives more heavily in the loss function. Stable and computationally efficient, though limited by original feature distribution.";
    case ImbalanceStrategy.ISOLATION_FOREST:
      return "Anomaly detection approach identifying fraud as outliers in high-dimensional space. Effective for novel 'zero-day' fraud but higher false alarm rates.";
    default:
      return "";
  }
}

export const SEGMENTS = [
  { name: 'Standard Users', avgValue: 45, fraudRate: 0.0012, noise: 0.02 },
  { name: 'High Net Worth', avgValue: 850, fraudRate: 0.0045, noise: 0.01 },
  { name: 'New Accounts', avgValue: 120, fraudRate: 0.0120, noise: 0.05 },
];
