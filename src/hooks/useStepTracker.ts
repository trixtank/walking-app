import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { Pedometer } from "expo-sensors";

import type { DailyWalk, SensorState, WalkLog } from "../types";
import { loadWalkLog, saveWalkLog } from "../storage/walkLog";
import { getDayBounds, todayKey } from "../utils/date";
import { stepsToMiles } from "../utils/walk";

const buildWalkRecord = (dateKey: string, steps: number): DailyWalk => ({
  dateKey,
  steps: Math.max(0, Math.round(steps)),
  miles: stepsToMiles(steps),
  updatedAt: new Date().toISOString()
});

const initialSensorState: SensorState = {
  available: null,
  permission: "checking",
  message: "Checking motion access"
};

export const useStepTracker = () => {
  const [walkLog, setWalkLog] = useState<WalkLog>({});
  const [loaded, setLoaded] = useState(false);
  const [sensorState, setSensorState] =
    useState<SensorState>(initialSensorState);
  const baselineStepsRef = useRef(0);

  useEffect(() => {
    loadWalkLog()
      .then(setWalkLog)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) {
      saveWalkLog(walkLog).catch(() => undefined);
    }
  }, [loaded, walkLog]);

  const updateToday = useCallback((steps: number) => {
    const dateKey = todayKey();
    const record = buildWalkRecord(dateKey, steps);

    setWalkLog((current) => ({
      ...current,
      [dateKey]: {
        ...current[dateKey],
        ...record,
        steps: Math.max(current[dateKey]?.steps ?? 0, record.steps),
        miles: stepsToMiles(Math.max(current[dateKey]?.steps ?? 0, record.steps))
      }
    }));
  }, []);

  useEffect(() => {
    baselineStepsRef.current = walkLog[todayKey()]?.steps ?? 0;
  }, [walkLog]);

  const refreshToday = useCallback(async () => {
    try {
      const available = await Pedometer.isAvailableAsync();

      if (!available) {
        setSensorState({
          available: false,
          permission: "unavailable",
          message: "Step counting is not available on this device"
        });
        return undefined;
      }

      const currentPermission = await Pedometer.getPermissionsAsync();
      const permission =
        currentPermission.granted || currentPermission.status === "granted"
          ? currentPermission
          : await Pedometer.requestPermissionsAsync();

      if (!permission.granted && permission.status !== "granted") {
        setSensorState({
          available: true,
          permission: "denied",
          message: "Motion permission is needed to count steps"
        });
        return undefined;
      }

      const { start, end } = getDayBounds(new Date());
      const result = await Pedometer.getStepCountAsync(start, end);

      setSensorState({
        available: true,
        permission: "granted",
        message: "Step counter is active"
      });
      updateToday(result.steps);
      return result.steps;
    } catch {
      setSensorState({
        available: true,
        permission: "granted",
        message: "Live steps will update while the app is open"
      });
      return undefined;
    }
  }, [updateToday]);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;
    let cancelled = false;
    let sessionBaseline = baselineStepsRef.current;

    const start = async () => {
      const syncedSteps = await refreshToday();
      sessionBaseline =
        typeof syncedSteps === "number"
          ? Math.max(baselineStepsRef.current, syncedSteps)
          : baselineStepsRef.current;

      try {
        subscription = Pedometer.watchStepCount((result) => {
          if (!cancelled) {
            updateToday(sessionBaseline + result.steps);
          }
        });
      } catch {
        setSensorState((current) => ({
          ...current,
          message: "Step history is saved when the device reports steps"
        }));
      }
    };

    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshToday().catch(() => undefined);
      }
    });

    start().catch(() => undefined);

    return () => {
      cancelled = true;
      subscription?.remove();
      appStateSubscription.remove();
    };
  }, [refreshToday, updateToday]);

  const today = useMemo(() => {
    const dateKey = todayKey();
    return walkLog[dateKey] ?? buildWalkRecord(dateKey, 0);
  }, [walkLog]);

  const history = useMemo(
    () =>
      Object.values(walkLog).sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [walkLog]
  );

  return {
    history,
    loaded,
    refreshToday,
    sensorState,
    today,
    walkLog
  };
};
