const DEFAULT_STRIDE_MILES = 2.2 / 5280;

export const DAILY_STEP_GOAL = 10000;

export const stepsToMiles = (steps: number) =>
  Number((Math.max(0, steps) * DEFAULT_STRIDE_MILES).toFixed(2));

export const formatNumber = (value: number) =>
  new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0
  }).format(value);

export const formatMiles = (value: number) =>
  new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);

export const getGoalProgress = (steps: number) =>
  Math.min(1, Math.max(0, steps / DAILY_STEP_GOAL));
