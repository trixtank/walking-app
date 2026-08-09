export type DailyWalk = {
  dateKey: string;
  steps: number;
  miles: number;
  updatedAt: string;
};

export type WalkLog = Record<string, DailyWalk>;

export type SensorState = {
  available: boolean | null;
  permission: "checking" | "granted" | "denied" | "unavailable";
  message: string;
};

export type TabKey = "today" | "history" | "calendar";
