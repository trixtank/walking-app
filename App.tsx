import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";

import { useStepTracker } from "./src/hooks/useStepTracker";
import type { DailyWalk, TabKey } from "./src/types";
import {
  formatDisplayDate,
  formatFullDate,
  formatMonthTitle,
  getCalendarDays,
  todayKey
} from "./src/utils/date";
import {
  DAILY_STEP_GOAL,
  formatMiles,
  formatNumber,
  getGoalProgress,
  stepsToMiles
} from "./src/utils/walk";

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: "today", label: "Today" },
  { key: "history", label: "History" },
  { key: "calendar", label: "Calendar" }
];

const weekDays = ["S", "M", "T", "W", "T", "F", "S"];

export default function App() {
  const { history, refreshToday, sensorState, today, walkLog } =
    useStepTracker();
  const [activeTab, setActiveTab] = useState<TabKey>("today");
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [visibleMonth, setVisibleMonth] = useState(new Date());

  const selectedWalk = walkLog[selectedDate] ?? {
    dateKey: selectedDate,
    steps: 0,
    miles: 0,
    updatedAt: ""
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.appShell}>
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>Walking App</Text>
            <Text style={styles.appSubtitle}>Daily steps and miles</Text>
          </View>
          <Pressable style={styles.refreshButton} onPress={refreshToday}>
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        <View style={styles.tabs}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[
                styles.tabButton,
                activeTab === tab.key && styles.tabButtonActive
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.key && styles.tabTextActive
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {activeTab === "today" && (
          <TodayScreen sensorMessage={sensorState.message} today={today} />
        )}

        {activeTab === "history" && <HistoryScreen history={history} />}

        {activeTab === "calendar" && (
          <CalendarScreen
            selectedDate={selectedDate}
            selectedWalk={selectedWalk}
            setSelectedDate={setSelectedDate}
            setVisibleMonth={setVisibleMonth}
            visibleMonth={visibleMonth}
            walkLog={walkLog}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function TodayScreen({
  sensorMessage,
  today
}: {
  sensorMessage: string;
  today: DailyWalk;
}) {
  const progress = getGoalProgress(today.steps);

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={styles.heroPanel}>
        <Text style={styles.kicker}>{formatFullDate(today.dateKey)}</Text>
        <Text style={styles.stepsValue}>{formatNumber(today.steps)}</Text>
        <Text style={styles.stepsLabel}>steps</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.goalRow}>
          <Text style={styles.goalText}>
            {formatNumber(Math.round(progress * 100))}% of daily goal
          </Text>
          <Text style={styles.goalText}>{formatNumber(DAILY_STEP_GOAL)}</Text>
        </View>
      </View>

      <View style={styles.statGrid}>
        <StatBlock label="Miles" value={formatMiles(today.miles)} />
        <StatBlock label="Goal Left" value={formatNumber(Math.max(0, DAILY_STEP_GOAL - today.steps))} />
      </View>

      <View style={styles.statusPanel}>
        <Text style={styles.statusTitle}>Step Sensor</Text>
        <Text style={styles.statusText}>{sensorMessage}</Text>
      </View>
    </ScrollView>
  );
}

function HistoryScreen({ history }: { history: DailyWalk[] }) {
  const summary = useMemo(() => {
    const recent = history.slice(0, 7);
    const steps = recent.reduce((total, item) => total + item.steps, 0);
    return {
      steps,
      miles: stepsToMiles(steps)
    };
  }, [history]);

  return (
    <View style={styles.screen}>
      <View style={styles.summaryPanel}>
        <Text style={styles.sectionTitle}>Last 7 Days</Text>
        <View style={styles.summaryNumbers}>
          <StatBlock label="Steps" value={formatNumber(summary.steps)} compact />
          <StatBlock label="Miles" value={formatMiles(summary.miles)} compact />
        </View>
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => item.dateKey}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No walking history yet.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.historyRow}>
            <View>
              <Text style={styles.historyDate}>
                {formatDisplayDate(item.dateKey)}
              </Text>
              <Text style={styles.historyMiles}>
                {formatMiles(item.miles)} miles
              </Text>
            </View>
            <Text style={styles.historySteps}>{formatNumber(item.steps)}</Text>
          </View>
        )}
        contentContainerStyle={styles.historyList}
      />
    </View>
  );
}

function CalendarScreen({
  selectedDate,
  selectedWalk,
  setSelectedDate,
  setVisibleMonth,
  visibleMonth,
  walkLog
}: {
  selectedDate: string;
  selectedWalk: DailyWalk;
  setSelectedDate: (dateKey: string) => void;
  setVisibleMonth: (date: Date) => void;
  visibleMonth: Date;
  walkLog: Record<string, DailyWalk>;
}) {
  const calendarDays = useMemo(
    () => getCalendarDays(visibleMonth),
    [visibleMonth]
  );

  const changeMonth = (amount: number) => {
    setVisibleMonth(
      new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + amount, 1)
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={styles.calendarHeader}>
        <Pressable style={styles.monthButton} onPress={() => changeMonth(-1)}>
          <Text style={styles.monthButtonText}>Prev</Text>
        </Pressable>
        <Text style={styles.monthTitle}>{formatMonthTitle(visibleMonth)}</Text>
        <Pressable style={styles.monthButton} onPress={() => changeMonth(1)}>
          <Text style={styles.monthButtonText}>Next</Text>
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {weekDays.map((day, index) => (
          <Text key={`${day}-${index}`} style={styles.weekDay}>
            {day}
          </Text>
        ))}
      </View>

      <View style={styles.calendarGrid}>
        {calendarDays.map((day) => {
          const hasWalk = Boolean(walkLog[day.dateKey]?.steps);
          const selected = selectedDate === day.dateKey;

          return (
            <Pressable
              key={day.dateKey}
              onPress={() => setSelectedDate(day.dateKey)}
              style={[
                styles.dayCell,
                !day.isCurrentMonth && styles.dayCellMuted,
                day.isToday && styles.dayCellToday,
                selected && styles.dayCellSelected
              ]}
            >
              <Text
                style={[
                  styles.dayText,
                  !day.isCurrentMonth && styles.dayTextMuted,
                  selected && styles.dayTextSelected
                ]}
              >
                {day.dayNumber}
              </Text>
              {hasWalk && <View style={styles.walkDot} />}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.selectedPanel}>
        <Text style={styles.sectionTitle}>{formatFullDate(selectedDate)}</Text>
        <View style={styles.summaryNumbers}>
          <StatBlock
            label="Steps"
            value={formatNumber(selectedWalk.steps)}
            compact
          />
          <StatBlock
            label="Miles"
            value={formatMiles(selectedWalk.miles)}
            compact
          />
        </View>
      </View>
    </ScrollView>
  );
}

function StatBlock({
  compact,
  label,
  value
}: {
  compact?: boolean;
  label: string;
  value: string;
}) {
  return (
    <View style={[styles.statBlock, compact && styles.statBlockCompact]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const colors = {
  background: "#F7FAF4",
  panel: "#FFFFFF",
  ink: "#17211A",
  muted: "#657062",
  line: "#DDE8D7",
  green: "#2F7D4F",
  greenDark: "#195B38",
  blue: "#295E89",
  yellow: "#F2C14E"
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  appShell: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 12
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18
  },
  appName: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 0
  },
  appSubtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 2
  },
  refreshButton: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: 8,
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 14
  },
  refreshText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700"
  },
  tabs: {
    backgroundColor: "#EAF1E5",
    borderRadius: 8,
    flexDirection: "row",
    gap: 4,
    marginBottom: 16,
    padding: 4
  },
  tabButton: {
    alignItems: "center",
    borderRadius: 6,
    flex: 1,
    height: 42,
    justifyContent: "center"
  },
  tabButtonActive: {
    backgroundColor: colors.panel
  },
  tabText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: "700"
  },
  tabTextActive: {
    color: colors.greenDark
  },
  screen: {
    flexGrow: 1,
    paddingBottom: 24
  },
  heroPanel: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: 22
  },
  kicker: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 18
  },
  stepsValue: {
    color: colors.ink,
    fontSize: 64,
    fontWeight: "900",
    letterSpacing: 0,
    lineHeight: 72
  },
  stepsLabel: {
    color: colors.muted,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 2
  },
  progressTrack: {
    backgroundColor: "#E4EBDC",
    borderRadius: 999,
    height: 12,
    marginTop: 22,
    overflow: "hidden"
  },
  progressFill: {
    backgroundColor: colors.green,
    borderRadius: 999,
    height: "100%"
  },
  goalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10
  },
  goalText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  statGrid: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12
  },
  statBlock: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    padding: 18
  },
  statBlockCompact: {
    minWidth: 130
  },
  statValue: {
    color: colors.ink,
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 0
  },
  statLabel: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4
  },
  statusPanel: {
    backgroundColor: "#EEF6EA",
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
    padding: 16
  },
  statusTitle: {
    color: colors.greenDark,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 4
  },
  statusText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20
  },
  summaryPanel: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: 18
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0,
    marginBottom: 12
  },
  summaryNumbers: {
    flexDirection: "row",
    gap: 12
  },
  historyList: {
    gap: 10,
    paddingTop: 12,
    paddingBottom: 24
  },
  historyRow: {
    alignItems: "center",
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16
  },
  historyDate: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800"
  },
  historyMiles: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 3
  },
  historySteps: {
    color: colors.greenDark,
    fontSize: 22,
    fontWeight: "900"
  },
  emptyText: {
    color: colors.muted,
    fontSize: 15,
    padding: 18,
    textAlign: "center"
  },
  calendarHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16
  },
  monthButton: {
    alignItems: "center",
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 68
  },
  monthButtonText: {
    color: colors.greenDark,
    fontSize: 13,
    fontWeight: "800"
  },
  monthTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 0
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: 6
  },
  weekDay: {
    color: colors.muted,
    flex: 1,
    fontSize: 12,
    fontWeight: "900",
    textAlign: "center"
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  dayCell: {
    alignItems: "center",
    aspectRatio: 1,
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    width: "13.45%"
  },
  dayCellMuted: {
    backgroundColor: "#F1F4EE"
  },
  dayCellToday: {
    borderColor: colors.yellow,
    borderWidth: 2
  },
  dayCellSelected: {
    backgroundColor: colors.green,
    borderColor: colors.green
  },
  dayText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800"
  },
  dayTextMuted: {
    color: "#A0A89B"
  },
  dayTextSelected: {
    color: "#FFFFFF"
  },
  walkDot: {
    backgroundColor: colors.yellow,
    borderRadius: 999,
    height: 5,
    marginTop: 4,
    width: 5
  },
  selectedPanel: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
    padding: 18
  }
});
