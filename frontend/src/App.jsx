import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { Sidebar, TopBar } from "./components/Nav.jsx";
import CommandPalette from "./components/CommandPalette.jsx";
import { useToast } from "./components/Toast.jsx";
import Dashboard from "./views/Dashboard.jsx";
import Habits from "./views/Habits.jsx";
import Tasks from "./views/Tasks.jsx";
import Goals from "./views/Goals.jsx";
import Schedule from "./views/Schedule.jsx";
import Calendar from "./views/Calendar.jsx";
import Focus from "./views/Focus.jsx";

export default function App() {
  const toast = useToast();
  const [view, setView] = useState("dashboard");
  const [focus, setFocus] = useState(false);
  const [err, setErr] = useState(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [calendarQuickAddSignal, setCalendarQuickAddSignal] = useState(0);

  const navigate = useCallback((next) => { setFocus(false); setView(next); }, []);

  // Global ⌘K / Ctrl+K toggles the command palette from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [summary, setSummary] = useState(null);
  const [habits, setHabits] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [scratch, setScratch] = useState([]);
  const [goals, setGoals] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [events, setEvents] = useState([]);

  const loadAll = useCallback(async () => {
    try {
      const [s, h, t, sc, g, b, e] = await Promise.all([
        api.summary(), api.habits(), api.tasks(), api.scratch(),
        api.goals(), api.blocks(), api.events(),
      ]);
      setSummary(s); setHabits(h); setTasks(t); setScratch(sc);
      setGoals(g); setBlocks(b); setEvents(e);
      setErr(null);
    } catch (ex) {
      setErr(ex.message);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const refreshSummary = useCallback(async () => {
    try { setSummary(await api.summary()); } catch { /* keep stale on transient error */ }
  }, []);

  const wrap = (fn) => async (...args) => {
    try {
      await fn(...args);
    } catch (ex) {
      setErr(ex.message);
      toast(ex.message, { tone: "error" });
    }
  };

  const onCheckin = wrap(async (id, body) => {
    await api.habitCheckin(id, body);
    setHabits(await api.habits());
    refreshSummary();
  });

  const onHabitCreate = wrap(async (body) => {
    await api.habitCreate(body);
    setHabits(await api.habits());
    refreshSummary();
  });

  const onHabitDelete = wrap(async (id) => {
    await api.habitDelete(id);
    setHabits(await api.habits());
    refreshSummary();
  });

  const onTaskToggle = wrap(async (id) => {
    await api.taskToggle(id);
    setTasks(await api.tasks());
    refreshSummary();
  });

  const onSubtaskToggle = wrap(async (id, done) => {
    await api.subtaskToggle(id, done);
    setTasks(await api.tasks());
    refreshSummary();
  });

  const onTaskCreate = wrap(async (body) => {
    await api.taskCreate(body);
    setTasks(await api.tasks());
    refreshSummary();
  });

  const onTaskDelete = wrap(async (id) => {
    await api.taskDelete(id);
    setTasks(await api.tasks());
    refreshSummary();
  });

  const onScratchToggle = wrap(async (id, done) => {
    await api.scratchToggle(id, done);
    setScratch(await api.scratch());
  });

  const onScratchCreate = wrap(async (text) => {
    await api.scratchCreate(text);
    setScratch(await api.scratch());
  });

  const onGoalCreate = wrap(async (body) => {
    await api.goalCreate(body);
    setGoals(await api.goals());
    refreshSummary();
  });

  const onGoalDelete = wrap(async (id) => {
    await api.goalDelete(id);
    setGoals(await api.goals());
    refreshSummary();
  });

  const onMilestoneToggle = wrap(async (id) => {
    await api.milestoneToggle(id);
    setGoals(await api.goals());
    refreshSummary();
  });

  const onBlockCreate = wrap(async (body) => {
    await api.blockCreate(body);
    setBlocks(await api.blocks());
    refreshSummary();
  });

  const onBlockConfirm = wrap(async (id, confirmed) => {
    await api.blockConfirm(id, confirmed);
    setBlocks(await api.blocks());
    refreshSummary();
  });

  const onBlockDelete = wrap(async (id) => {
    await api.blockDelete(id);
    setBlocks(await api.blocks());
    refreshSummary();
  });

  const onEventCreate = wrap(async (body) => {
    await api.eventCreate(body);
    setEvents(await api.events());
  });

  const onEventDelete = wrap(async (id) => {
    await api.eventDelete(id);
    setEvents(await api.events());
  });

  const overdue = summary?.overdue ?? 0;

  const openCalendarQuickAdd = () => {
    setFocus(false);
    setView("calendar");
    setCalendarQuickAddSignal((signal) => signal + 1);
  };

  let body;
  if (focus) {
    body = <Focus habits={habits} tasks={tasks} onCheckin={onCheckin} onToggle={onTaskToggle} />;
  } else if (view === "dashboard") {
    body = <Dashboard data={summary} habits={habits} onCheckin={onCheckin} onHabitCreate={onHabitCreate} />;
  } else if (view === "habits") {
    body = <Habits habits={habits} onCheckin={onCheckin} onHabitCreate={onHabitCreate} onHabitDelete={onHabitDelete} />;
  } else if (view === "tasks") {
    body = <Tasks tasks={tasks} scratch={scratch} onToggle={onTaskToggle} onSubtaskToggle={onSubtaskToggle}
      onTaskCreate={onTaskCreate} onTaskDelete={onTaskDelete}
      onScratchToggle={onScratchToggle} onScratchCreate={onScratchCreate} />;
  } else if (view === "goals") {
    body = <Goals goals={goals} onMilestoneToggle={onMilestoneToggle} onGoalCreate={onGoalCreate} onGoalDelete={onGoalDelete} />;
  } else if (view === "schedule") {
    body = <Schedule blocks={blocks} onConfirm={onBlockConfirm} onBlockCreate={onBlockCreate} onBlockDelete={onBlockDelete} />;
  } else if (view === "calendar") {
    body = <Calendar events={events} onEventCreate={onEventCreate} onEventDelete={onEventDelete} quickAddSignal={calendarQuickAddSignal} />;
  }

  return (
    <div id="app">
      <Sidebar view={view} setView={navigate} overdue={overdue} onQuickAdd={openCalendarQuickAdd} />
      <div id="main-col">
        <TopBar focus={focus} setFocus={setFocus} data={summary} habits={habits} onSearch={() => setPaletteOpen(true)} />
        <main id="content">
          {err && (
            <div className="card" style={{ padding: "12px 16px", marginBottom: 16, borderColor: "var(--clay)", color: "var(--clay)", fontSize: 13 }}>
              Couldn’t reach the API ({err}). Is the backend running on :8200?
            </div>
          )}
          {body}
        </main>
      </div>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        setView={navigate}
        setFocus={setFocus}
        focus={focus}
        habits={habits}
        tasks={tasks}
        goals={goals}
        onCheckin={onCheckin}
        onTaskToggle={onTaskToggle}
        onQuickAdd={openCalendarQuickAdd}
      />
    </div>
  );
}
