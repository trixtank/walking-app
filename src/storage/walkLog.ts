import AsyncStorage from "@react-native-async-storage/async-storage";

import type { WalkLog } from "../types";

const WALK_LOG_KEY = "walking-app.walk-log.v1";

export const loadWalkLog = async (): Promise<WalkLog> => {
  const raw = await AsyncStorage.getItem(WALK_LOG_KEY);

  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw) as WalkLog;
  } catch {
    return {};
  }
};

export const saveWalkLog = async (walkLog: WalkLog) => {
  await AsyncStorage.setItem(WALK_LOG_KEY, JSON.stringify(walkLog));
};
