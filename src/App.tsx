import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router";
import { supabase } from "./lib/supabaseClient";
import {
  saveTimerCheckpoint,
  loadTimerCheckpoint,
  clearTimerCheckpoint,
  loadFocusSessions,
  saveFocusSessions,
  type TimerCheckpoint,
} from "./lib/timerPersistence";
import type { Task, FocusSessionRecord } from "./types/pomo";
import { TIMER_CONFIGS } from "./types/pomo";
import {
  modalBackdropVariants,
  modalDialogVariants,
} from "./components/ui/FluidAnimations";
import Header from "./components/Header";
import TimerCard, { type TimerRuntimeSnapshot } from "./components/TimerCard";
import { formatDisplayTime } from "./components/timer/TimerDial";
import TaskListCard from "./components/TaskListCard";
import MusicPlayerCard from "./components/MusicPlayerCard";
import NewTaskModal from "./components/NewTaskModal";
import ProfileModal from "./components/ProfileModal";
import ResetPasswordPage from "./components/ResetPasswordPage";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { type ThemeColor, THEME_COLORS } from "./types/themeColors";

function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isDark, setIsDark] = useState<boolean>(false);
  const [colorTheme, setColorTheme] = useState<ThemeColor>("green");

  // Clear any legacy persisted theme/guest keys on mount
  useEffect(() => {
    localStorage.removeItem("pomo_theme_color");
    localStorage.removeItem("pomo_dark_mode");
    localStorage.removeItem("pomo_guest_tasks");
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  useEffect(() => {
    const theme = THEME_COLORS[colorTheme] || THEME_COLORS.green;
    const root = document.documentElement;
    root.style.setProperty("--theme-accent", theme.accent);
    root.style.setProperty("--theme-accent-dark", theme.accentDark);
    root.style.setProperty("--theme-deep", theme.deep);
    root.style.setProperty("--theme-bg-light", theme.bgLight);
    root.style.setProperty("--theme-bg-dark", theme.bgDark);
    root.style.setProperty("--theme-card-light", theme.cardLight);
    root.style.setProperty("--theme-card-dark", theme.cardDark);
    root.style.setProperty("--theme-subtle-light", theme.subtleLight);
    root.style.setProperty("--theme-subtle-dark", theme.subtleDark);
    root.style.setProperty("--theme-active-light", theme.activeLight);
    root.style.setProperty("--theme-active-dark", theme.activeDark);
    root.style.setProperty("--theme-hover-light", theme.subtleHoverLight);
  }, [colorTheme]);

  // AUTH STATE
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isGuestSession, setIsGuestSession] = useState<boolean>(false);
  const [userId, setUserId] = useState<string | null>("guest");
  const [_userName, setUserName] = useState<string>("Mindful Guest");
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    return (
      window.location.hash.includes("type=recovery") ||
      window.location.hash.includes("reset-password")
    );
  });

  // APP STATES
  const [totalSessions, setTotalSessions] = useState<number>(0);
  const [taskCompletedSessions, setTaskCompletedSessions] = useState<number>(0);
  const [targetSessions, setTargetSessions] = useState<number>(1);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSessionRecord[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [startTimerSignal, setStartTimerSignal] = useState<number>(0);
  const [stopTimerSignal, setStopTimerSignal] = useState<number>(0);
  const [resumeTimerSignal, setResumeTimerSignal] = useState<number>(0);
  const [stopMusicSignal, setStopMusicSignal] = useState<number>(0);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalInitialTitle, setModalInitialTitle] = useState<string>("");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [pendingSwitchTask, setPendingSwitchTask] = useState<Task | null>(null);

  // Crash / Shutdown Session Recovery State
  const [restoredCheckpoint, setRestoredCheckpoint] =
    useState<TimerCheckpoint | null>(null);
  const [recoveryNotice, setRecoveryNotice] = useState<TimerCheckpoint | null>(
    null
  );
  const hydratedUserIdRef = useRef<string | null>(null);
  const latestTimerSnapshotRef = useRef<TimerRuntimeSnapshot>({
    mode: "focus",
    timeLeft: TIMER_CONFIGS.focus.duration,
    sessionTotalDuration: TIMER_CONFIGS.focus.duration,
    customDuration: TIMER_CONFIGS.focus.duration,
    hasStarted: false,
    isRunning: false,
  });

  // Reset theme to default green and clear guest session/tasks when exiting /app
  useEffect(() => {
    if (location.pathname !== "/app") {
      setColorTheme("green");
      setIsDark(false);
      setIsGuestSession(false);
      if (!isAuthenticated || userId === "guest") {
        setTasks([]);
        setActiveTaskId(null);
        setTaskCompletedSessions(0);
        setTotalSessions(0);
      }
    }
  }, [location.pathname, isAuthenticated, userId]);

  // 1. SUPABASE SESSION LISTENER
  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      if (session) {
        setIsAuthenticated(true);
        setIsGuestSession(false);
        setUserId(session.user.id);
        const name = session.user.user_metadata?.username || "Mindful Sprout";
        setUserName(name);
        localStorage.setItem("pomo_user_name", name);
        localStorage.setItem("pomo_user_id", session.user.id);
      } else {
        setIsAuthenticated(false);
        setUserId("guest");
        setUserName("Mindful Guest");
        localStorage.removeItem("pomo_user_name");
        localStorage.removeItem("pomo_user_id");
      }
      setIsAuthChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsPasswordRecovery(true);
      }
      if (session) {
        setIsAuthenticated(true);
        setIsGuestSession(false);
        setUserId(session.user.id);
        const name = session.user.user_metadata?.username || "Mindful Sprout";
        setUserName(name);
        localStorage.setItem("pomo_user_name", name);
        localStorage.setItem("pomo_user_id", session.user.id);
      } else {
        setIsAuthenticated(false);
        setUserId("guest");
        setUserName("Mindful Guest");
        localStorage.removeItem("pomo_user_name");
        localStorage.removeItem("pomo_user_id");
        setTasks([]);
      }
      setIsAuthChecking(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 2. FETCH TASKS ON LOGIN / USER CHANGE
  const fetchTasks = useCallback(async (uid: string, guestMode: boolean) => {
    if (guestMode || !uid || uid === "guest") {
      setTasks([]);
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching tasks from Supabase:", error.message);
      return;
    }

    if (data) {
      const formattedTasks: Task[] = data.map((row: any) => ({
        id: row.id,
        title: row.title,
        category: row.category,
        sprouts: row.sprouts,
        priority: row.priority,
        subtasks: Array.isArray(row.subtasks) ? row.subtasks : [],
        completed: Boolean(row.completed),
        createdAt: row.created_at,
        deadline: row.deadline || undefined,
        reminderDate: row.reminder_date || undefined,
        reminderTime: row.reminder_time || undefined,
        notified: Boolean(row.notified),
      }));

      try {
        const savedOrderRaw = localStorage.getItem(`pomo_task_order_${uid}`);
        if (savedOrderRaw) {
          const savedOrder: string[] = JSON.parse(savedOrderRaw);
          const orderMap = new Map(savedOrder.map((id, index) => [id, index]));
          formattedTasks.sort((a, b) => {
            const indexA = orderMap.has(a.id) ? orderMap.get(a.id)! : -1;
            const indexB = orderMap.has(b.id) ? orderMap.get(b.id)! : -1;
            if (indexA === -1 && indexB === -1) return 0;
            if (indexA === -1) return -1;
            if (indexB === -1) return 1;
            return indexA - indexB;
          });
        }
      } catch {
        // Ignore malformed localStorage order
      }

      setTasks(formattedTasks);
    }
  }, []);

  useEffect(() => {
    fetchTasks(userId || "guest", isGuestSession || !isAuthenticated);
  }, [userId, isGuestSession, isAuthenticated, fetchTasks]);

  const handleLogin = (name: string, id: string) => {
    setUserName(name);
    setUserId(id);
    if (id === "guest") {
      localStorage.removeItem("pomo_user_name");
      localStorage.removeItem("pomo_user_id");
      setTasks([]);
      setIsAuthenticated(false);
      setIsGuestSession(true);
    } else {
      localStorage.setItem("pomo_user_name", name);
      localStorage.setItem("pomo_user_id", id);
      setIsAuthenticated(true);
      setIsGuestSession(false);
    }
  };

  const handleEnterGuest = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem("pomo_user_name");
    localStorage.removeItem("pomo_user_id");
    localStorage.removeItem("pomo_guest_tasks");
    setIsAuthenticated(false);
    setIsGuestSession(true);
    setUserId("guest");
    setUserName("Mindful Guest");
    setTasks([]);
    setFocusSessions([]);
    setActiveTaskId(null);
    setTaskCompletedSessions(0);
    setTotalSessions(0);
    setTargetSessions(1);
    navigate("/app");
  };

  const handleLogout = async () => {
    if (userId && userId !== "guest") {
      clearTimerCheckpoint(userId);
      await supabase.auth.signOut();
    }
    hydratedUserIdRef.current = null;
    setRestoredCheckpoint(null);
    setRecoveryNotice(null);
    localStorage.removeItem("pomo_is_logged_in");
    sessionStorage.removeItem("pomo_is_logged_in");
    localStorage.removeItem("pomo_user_id");
    localStorage.removeItem("pomo_user_name");
    localStorage.removeItem("pomo_guest_tasks");
    localStorage.removeItem("pomo_theme_color");
    localStorage.removeItem("pomo_dark_mode");
    setColorTheme("green");
    setIsDark(false);
    setIsAuthenticated(false);
    setIsGuestSession(false);
    setUserId("guest");
    setUserName("Mindful Guest");
    setTasks([]);
    setFocusSessions([]);
    setActiveTaskId(null);
    setTaskCompletedSessions(0);
    setTotalSessions(0);
    setIsProfileOpen(false);
    navigate("/login");
  };

  // 3. TASK HANDLERS WITH SUPABASE PERSISTENCE (Authenticated Users Only)
  const handleOpenTaskModal = (initialTitle: string = "") => {
    setEditingTask(null);
    setModalInitialTitle(initialTitle);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleCreateDetailedTask = async (newTask: Task) => {
    setTasks((prev) => [newTask, ...prev]);

    if (userId && userId !== "guest") {
      const { error } = await supabase.from("tasks").insert({
        id: newTask.id,
        user_id: userId,
        title: newTask.title,
        category: newTask.category,
        sprouts: newTask.sprouts,
        priority: newTask.priority,
        subtasks: newTask.subtasks,
        completed: newTask.completed,
        created_at: newTask.createdAt,
        reminder_date: newTask.reminderDate || null,
        reminder_time: newTask.reminderTime || null,
      });

      if (error) {
        console.error("SUPABASE TASK INSERT FAILED:", error.message);
      }
    }
  };

  const handleQuickAddTask = (title: string) => {
    const newTask: Task = {
      id: Date.now().toString(),
      title,
      category: "reading",
      sprouts: 1,
      priority: "flow",
      subtasks: [],
      completed: false,
      createdAt: new Date().toLocaleDateString("en-CA"),
    };
    handleCreateDetailedTask(newTask);
  };

  const handleUpdateTask = async (updatedTask: Task) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === updatedTask.id ? updatedTask : t))
    );
    if (activeTaskId === updatedTask.id) {
      setTargetSessions(updatedTask.sprouts || 1);
    }
    setEditingTask(null);

    if (userId && userId !== "guest") {
      const { error } = await supabase
        .from("tasks")
        .update({
          title: updatedTask.title,
          category: updatedTask.category,
          sprouts: updatedTask.sprouts,
          priority: updatedTask.priority,
          subtasks: updatedTask.subtasks,
          completed: updatedTask.completed,
          reminder_date: updatedTask.reminderDate || null,
          reminder_time: updatedTask.reminderTime || null,
        })
        .eq("id", updatedTask.id)
        .eq("user_id", userId);

      if (error) console.error("SUPABASE TASK UPDATE FAILED:", error.message);
    }
  };

  const activateTask = (task: Task) => {
    setActiveTaskId(task.id);
    setTargetSessions(task.sprouts || 1);
    setTaskCompletedSessions(0);
    setStartTimerSignal((prev) => prev + 1);
  };

  const handleStartTask = (task: Task) => {
    if (activeTaskId && activeTaskId !== task.id) {
      setPendingSwitchTask(task);
      return;
    }
    activateTask(task);
  };

  const handleConfirmSwitchTask = () => {
    if (!pendingSwitchTask) return;
    activateTask(pendingSwitchTask);
    setPendingSwitchTask(null);
  };

  const handleStopTask = (_task: Task) => {
    setActiveTaskId(null);
    setTaskCompletedSessions(0);
    setTargetSessions(1);
    setStopTimerSignal((prev) => prev + 1);
  };

  const handleToggleTask = async (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const newCompleted = !target.completed;

    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        return { ...t, completed: newCompleted };
      })
    );

    if (newCompleted && activeTaskId === taskId) {
      setActiveTaskId(null);
      setTaskCompletedSessions(0);
      setTargetSessions(1);
      setStopTimerSignal((prev) => prev + 1);
    }

    if (userId && userId !== "guest") {
      const { error } = await supabase
        .from("tasks")
        .update({ completed: newCompleted })
        .eq("id", taskId)
        .eq("user_id", userId);

      if (error) {
        console.error("SUPABASE TOGGLE COMPLETION FAILED:", error.message);
      }
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    let updatedSubtasks: any[] = [];

    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        updatedSubtasks = task.subtasks.map((sub) =>
          sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
        );
        return {
          ...task,
          subtasks: updatedSubtasks,
        };
      })
    );

    if (userId && userId !== "guest") {
      await supabase
        .from("tasks")
        .update({ subtasks: updatedSubtasks })
        .eq("id", taskId)
        .eq("user_id", userId);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    setTasks((prev) => {
      const next = prev.filter((t) => t.id !== taskId);
      if (userId && userId !== "guest") {
        localStorage.setItem(
          `pomo_task_order_${userId}`,
          JSON.stringify(next.map((t) => t.id))
        );
      }
      return next;
    });
    if (activeTaskId === taskId) {
      setActiveTaskId(null);
      setTaskCompletedSessions(0);
      setTargetSessions(1);
      setStopTimerSignal((prev) => prev + 1);
    }

    if (userId && userId !== "guest") {
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId)
        .eq("user_id", userId);

      if (error) console.error("SUPABASE TASK DELETE FAILED:", error.message);
    }
  };

  const handleReorderTasks = (reorderedTasks: Task[]) => {
    setTasks(reorderedTasks);
    if (userId && userId !== "guest") {
      localStorage.setItem(
        `pomo_task_order_${userId}`,
        JSON.stringify(reorderedTasks.map((t) => t.id))
      );
    }
  };

  const handleSessionComplete = (durationMinutes: number = 25) => {
    setTotalSessions((prev) => prev + 1);

    // If user ran the Pomodoro timer without selecting a task, record it as standalone focus progress
    if (!activeTaskId) {
      const safeMinutes = Math.max(1, Math.round(durationMinutes));
      const newRecord: FocusSessionRecord = {
        id: `solo-${Date.now()}`,
        title: `Solo Focus Session (${safeMinutes}m)`,
        durationMinutes: safeMinutes,
        completedAt: new Date().toLocaleDateString("en-CA"),
        timestamp: Date.now(),
      };
      setFocusSessions((prev) => {
        const next = [newRecord, ...prev];
        if (isAuthenticated && !isGuestSession && userId && userId !== "guest") {
          saveFocusSessions(userId, next);
        }
        return next;
      });
      return;
    }

    setTaskCompletedSessions((prev) => {
      const next = prev + 1;
      if (next >= targetSessions && activeTaskId) {
        handleToggleTask(activeTaskId);
        setActiveTaskId(null);
      }
      return next;
    });
  };

  const activeTask = tasks.find((t) => t.id === activeTaskId);

  // 4. CRASH / SHUTDOWN SESSION RECOVERY & STANDALONE FOCUS HISTORY (Authenticated Users Only)
  useEffect(() => {
    if (!isAuthenticated || isGuestSession || !userId || userId === "guest") {
      hydratedUserIdRef.current = null;
      return;
    }

    if (hydratedUserIdRef.current === userId) return;
    hydratedUserIdRef.current = userId;

    setFocusSessions(loadFocusSessions(userId));

    const saved = loadTimerCheckpoint(userId);
    if (saved) {
      setTotalSessions(saved.totalSessions);
      setTaskCompletedSessions(saved.taskCompletedSessions);
      setTargetSessions(saved.targetSessions);
      setActiveTaskId(saved.activeTaskId);
      latestTimerSnapshotRef.current = {
        mode: saved.mode,
        timeLeft: saved.timeLeft,
        sessionTotalDuration: saved.sessionTotalDuration,
        customDuration: saved.customDuration,
        hasStarted: saved.hasStarted,
        isRunning: false,
      };
      setRestoredCheckpoint(saved);
      setRecoveryNotice(saved);
    }
  }, [isAuthenticated, isGuestSession, userId]);

  const flushTimerCheckpoint = useCallback(
    (snapshotOverride?: TimerRuntimeSnapshot) => {
      if (
        !isAuthenticated ||
        isGuestSession ||
        !userId ||
        userId === "guest" ||
        hydratedUserIdRef.current !== userId
      ) {
        return;
      }

      const snap = snapshotOverride || latestTimerSnapshotRef.current;
      const hasProgress =
        totalSessions > 0 ||
        taskCompletedSessions > 0 ||
        snap.hasStarted ||
        Boolean(activeTaskId);

      if (!hasProgress) {
        clearTimerCheckpoint(userId);
        return;
      }

      const currentActiveTask = tasks.find((t) => t.id === activeTaskId);
      saveTimerCheckpoint({
        version: 1,
        userId,
        mode: snap.mode,
        timeLeft: snap.timeLeft,
        sessionTotalDuration: snap.sessionTotalDuration,
        customDuration: snap.customDuration,
        hasStarted: snap.hasStarted,
        wasRunning: snap.isRunning,
        totalSessions,
        taskCompletedSessions,
        targetSessions,
        activeTaskId,
        activeTaskTitle: currentActiveTask?.title || null,
        savedAt: Date.now(),
      });
    },
    [
      isAuthenticated,
      isGuestSession,
      userId,
      totalSessions,
      taskCompletedSessions,
      targetSessions,
      activeTaskId,
      tasks,
    ]
  );

  const handleTimerSnapshotChange = useCallback(
    (snapshot: TimerRuntimeSnapshot) => {
      latestTimerSnapshotRef.current = snapshot;
      flushTimerCheckpoint(snapshot);
    },
    [flushTimerCheckpoint]
  );

  // Sync checkpoint whenever session counters or active task change
  useEffect(() => {
    flushTimerCheckpoint();
  }, [flushTimerCheckpoint]);

  // Synchronous flush on OS shutdown / browser close / tab hide
  useEffect(() => {
    const handleEmergencyFlush = () => {
      flushTimerCheckpoint();
    };
    const handleVisibilityFlush = () => {
      if (document.visibilityState === "hidden") {
        flushTimerCheckpoint();
      }
    };

    window.addEventListener("beforeunload", handleEmergencyFlush);
    window.addEventListener("pagehide", handleEmergencyFlush);
    document.addEventListener("visibilitychange", handleVisibilityFlush);

    return () => {
      window.removeEventListener("beforeunload", handleEmergencyFlush);
      window.removeEventListener("pagehide", handleEmergencyFlush);
      document.removeEventListener("visibilitychange", handleVisibilityFlush);
    };
  }, [flushTimerCheckpoint]);

  const handleResumeRecoveredSession = () => {
    setRecoveryNotice(null);
    setResumeTimerSignal((prev) => prev + 1);
  };

  const handleDiscardRecoveredSession = () => {
    if (userId && userId !== "guest") {
      clearTimerCheckpoint(userId);
    }
    setRecoveryNotice(null);
    setRestoredCheckpoint(null);
    setActiveTaskId(null);
    setTaskCompletedSessions(0);
    setTargetSessions(1);
    setTotalSessions(0);
    setStopTimerSignal((prev) => prev + 1);
  };

  if (isPasswordRecovery) {
    return (
      <ResetPasswordPage
        isDark={isDark}
        setIsDark={setIsDark}
        onComplete={async () => {
          setIsPasswordRecovery(false);
          window.history.replaceState(null, "", window.location.pathname);
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session) {
            setIsAuthenticated(true);
            setUserId(session.user.id);
            setUserName(
              session.user.user_metadata?.username || "Mindful Sprout"
            );
          }
          navigate("/app");
        }}
        onLater={async () => {
          await supabase.auth.signOut();
          setIsPasswordRecovery(false);
          setIsAuthenticated(false);
          setUserId("guest");
          window.history.replaceState(null, "", window.location.pathname);
          navigate("/login");
        }}
      />
    );
  }

  const currentTheme = THEME_COLORS[colorTheme] || THEME_COLORS.green;
  const isGuestUser = !isAuthenticated || userId === "guest";

  const workspaceElement = (
    <div
      style={{
        backgroundColor: isDark ? currentTheme.bgDark : currentTheme.bgLight,
      }}
      className={`min-h-screen flex flex-col justify-between transition-colors duration-300 ${
        isDark ? "text-[#e8f3ec]" : "text-[#141e19]"
      }`}
    >
      {/* Top Navbar */}
      <Header
        isDark={isDark}
        setIsDark={setIsDark}
        currentColor={colorTheme}
        onSelectColor={setColorTheme}
        completedSessions={totalSessions}
        onOpenProfile={() => setIsProfileOpen(true)}
        isGuest={isGuestUser}
      />

      {/* Main Bento Grid */}
      <main className="w-full flex-1 max-w-[1280px] mx-auto px-4 sm:px-6 pt-18 pb-1.5 flex flex-col justify-center min-h-0">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch h-auto lg:h-[calc(100vh-120px)] lg:max-h-[540px] min-h-0">
          {/* Left Column: Pomodoro Timer */}
          <div className="w-full lg:w-[calc(55%-8px)] h-full flex flex-col min-h-0">
            <TimerCard
              isDark={isDark}
              completedSessions={taskCompletedSessions}
              targetSessions={targetSessions}
              activeTaskTitle={
                activeTask ? `🎯 ${activeTask.title}` : undefined
              }
              startTimerSignal={startTimerSignal}
              stopTimerSignal={stopTimerSignal}
              resumeTimerSignal={resumeTimerSignal}
              restoredCheckpoint={restoredCheckpoint}
              onTimerSnapshotChange={handleTimerSnapshotChange}
              onSessionComplete={handleSessionComplete}
              onTimerFinish={() => setStopMusicSignal((prev) => prev + 1)}
              onSelectSessions={(sessions) => {
                setTargetSessions(sessions);
                setTaskCompletedSessions(0);
              }}
            />
          </div>

          {/* Right Column: Tasks + Study Beats */}
          <div className="w-full lg:w-[calc(45%-8px)] h-full flex flex-col gap-3 min-h-0">
            <TaskListCard
              isDark={isDark}
              tasks={tasks}
              activeTaskId={activeTaskId}
              onQuickAddTask={handleQuickAddTask}
              onToggleTask={handleToggleTask}
              onToggleSubtask={handleToggleSubtask}
              onEditTask={handleEditTask}
              onStartTask={handleStartTask}
              onStopTask={handleStopTask}
              onDeleteTask={handleDeleteTask}
              onOpenDetailedModal={handleOpenTaskModal}
              onReorderTasks={handleReorderTasks}
            />

            <MusicPlayerCard
              isDark={isDark}
              stopMusicSignal={stopMusicSignal}
            />
          </div>
        </div>
      </main>

      {/* Detailed Task Creation / Edit Modal */}
      <NewTaskModal
        isDark={isDark}
        isOpen={isModalOpen}
        initialTitle={modalInitialTitle}
        editingTask={editingTask}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
        onCreateTask={handleCreateDetailedTask}
        onUpdateTask={handleUpdateTask}
      />

      {/* Profile & Focus Analytics Modal */}
      <ProfileModal
        isDark={isDark}
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        tasks={tasks}
        focusSessions={focusSessions}
        completedSessions={totalSessions}
        onLogout={handleLogout}
        isGuest={isGuestUser}
      />

      {/* Session Crash / Shutdown Recovery Modal */}
      <AnimatePresence>
        {recoveryNotice && (
          <motion.div
            variants={modalBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setRecoveryNotice(null)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-3xl p-6 sm:p-7 border shadow-2xl relative text-center flex flex-col items-center transition-colors ${
                isDark
                  ? "bg-[var(--theme-card-dark,#1f2725)] border-white/10 text-[#e8f3ec]"
                  : "bg-[var(--theme-card-light,#ffffff)] border-black/5 text-[#141e19]"
              }`}
            >
              <motion.div
                initial={{ scale: 0.7, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 450, damping: 16 }}
                className="w-16 h-16 rounded-2xl bg-[var(--theme-accent,#adf1dc)]/20 flex items-center justify-center p-2 mb-4"
              >
                <img
                  src="/logo.png"
                  alt="Pomocia"
                  className="w-full h-full object-contain drop-shadow-sm"
                />
              </motion.div>

              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mb-1.5">
                Session Restored
              </h2>

              <p className="text-xs sm:text-sm opacity-75 mb-4 leading-relaxed">
                We safely recovered your focus progress from before your last
                session closed.
              </p>

              <div
                className={`w-full rounded-2xl p-3 mb-5 border text-left space-y-1.5 text-xs ${
                  isDark
                    ? "bg-[var(--theme-subtle-dark,#161b1a)] border-white/10"
                    : "bg-[var(--theme-subtle-light,#ebf6ef)] border-black/5"
                }`}
              >
                {recoveryNotice.activeTaskTitle && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="opacity-65">Active Task</span>
                    <span className="font-bold truncate max-w-[180px]">
                      {recoveryNotice.activeTaskTitle}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="opacity-65">Sessions Completed</span>
                  <span className="font-bold">
                    {recoveryNotice.taskCompletedSessions} of{" "}
                    {recoveryNotice.targetSessions}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="opacity-65">Time Remaining</span>
                  <span className="font-bold font-mono">
                    {formatDisplayTime(recoveryNotice.timeLeft)}
                  </span>
                </div>
              </div>

              <div className="w-full flex flex-col gap-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleResumeRecoveredSession}
                  className="w-full h-11 rounded-2xl bg-[var(--theme-accent,#adf1dc)] text-[#002019] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition shadow-md shadow-[var(--theme-accent,#adf1dc)]/25 cursor-pointer select-none"
                >
                  <img
                    src="/play_arrow.png"
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                  <span>Resume Timer</span>
                </motion.button>

                <div className="grid grid-cols-2 gap-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setRecoveryNotice(null)}
                    className={`h-10 rounded-2xl font-bold text-xs border flex items-center justify-center transition cursor-pointer select-none ${
                      isDark
                        ? "bg-[var(--theme-subtle-dark,#161b1a)] border-white/10 text-[#e8f3ec] hover:bg-white/10"
                        : "bg-[var(--theme-subtle-light,#ebf6ef)] border-black/10 text-[#141e19] hover:bg-[var(--theme-hover-light,#dfeee5)]"
                    }`}
                  >
                    Keep Paused
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleDiscardRecoveredSession}
                    className={`h-10 rounded-2xl font-bold text-xs border flex items-center justify-center transition cursor-pointer select-none ${
                      isDark
                        ? "border-red-500/30 text-red-300 hover:bg-red-500/15"
                        : "border-red-200 text-red-600 hover:bg-red-50"
                    }`}
                  >
                    Start Fresh
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Switch Ongoing Task Validation Modal */}
      <AnimatePresence>
        {pendingSwitchTask && (
          <motion.div
            variants={modalBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setPendingSwitchTask(null)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-3xl p-6 sm:p-7 border shadow-2xl relative text-center flex flex-col items-center transition-colors ${
                isDark
                  ? "bg-[var(--theme-card-dark,#1f2725)] border-white/10 text-[#e8f3ec]"
                  : "bg-[var(--theme-card-light,#ffffff)] border-black/5 text-[#141e19]"
              }`}
            >
              <motion.div
                initial={{ scale: 0.7, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 450, damping: 16 }}
                className="w-16 h-16 rounded-2xl bg-[var(--theme-accent,#adf1dc)]/20 flex items-center justify-center p-2 mb-4"
              >
                <img
                  src="/logo.png"
                  alt="Pomocia"
                  className="w-full h-full object-contain drop-shadow-sm"
                />
              </motion.div>

              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mb-2">
                Switch Ongoing Task?
              </h2>

              <p className="text-xs sm:text-sm opacity-75 mb-6 leading-relaxed">
                Are you sure you want to switch task? Your progress from this
                task will restart. This helps you focus on a task one at a time.
              </p>

              <div className="w-full grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setPendingSwitchTask(null)}
                  className={`h-11 rounded-2xl font-bold text-xs sm:text-sm border flex items-center justify-center transition cursor-pointer select-none ${
                    isDark
                      ? "bg-[var(--theme-subtle-dark,#161b1a)] border-white/10 text-[#e8f3ec] hover:bg-white/10"
                      : "bg-[var(--theme-subtle-light,#ebf6ef)] border-black/10 text-[#141e19] hover:bg-[var(--theme-hover-light,#dfeee5)]"
                  }`}
                >
                  Cancel
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleConfirmSwitchTask}
                  className="h-11 rounded-2xl bg-[var(--theme-accent,#adf1dc)] text-[#002019] font-bold text-xs sm:text-sm flex items-center justify-center transition shadow-md shadow-[var(--theme-accent,#adf1dc)]/25 cursor-pointer select-none"
                >
                  Continue
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Minimal Relaxed Footer */}
      <footer className="w-full py-2.5 text-center text-xs opacity-50 flex-shrink-0 flex items-center justify-center gap-2">
        <img src="/logo.png" alt="Logo" className="w-5 h-5 object-contain" />
        <img
          src="/logo-name.png?v=2"
          alt="Pomocia"
          className={`h-4 object-contain opacity-80 ${
            isDark ? "brightness-0 invert" : ""
          }`}
        />
        <span> Crafted for quiet minds</span>
      </footer>
    </div>
  );

  const protectedWorkspaceElement = isAuthChecking && !isGuestSession ? (
    <div
      style={{
        backgroundColor: isDark ? currentTheme.bgDark : currentTheme.bgLight,
      }}
      className="min-h-screen flex items-center justify-center"
    >
      <div className="flex flex-col items-center gap-3 opacity-75">
        <img
          src="/logo.png"
          alt="Pomocia"
          className="w-14 h-14 object-contain animate-pulse"
        />
        <span className="text-xs font-semibold tracking-wide">
          Verifying session...
        </span>
      </div>
    </div>
  ) : isAuthenticated || isGuestSession ? (
    workspaceElement
  ) : (
    <Navigate to="/login" replace />
  );

  return (
    <Routes>
      <Route
        path="/"
        element={
          <LandingPage
            isDark={isDark}
            setIsDark={setIsDark}
            isAuthenticated={isAuthenticated}
            onEnterGuest={handleEnterGuest}
          />
        }
      />
      <Route
        path="/login"
        element={
          <LoginPage
            isDark={isDark}
            setIsDark={setIsDark}
            onLogin={handleLogin}
            onEnterGuest={handleEnterGuest}
            isAuthenticated={isAuthenticated}
          />
        }
      />
      <Route
        path="/register"
        element={
          <RegisterPage
            isDark={isDark}
            setIsDark={setIsDark}
            onLogin={handleLogin}
            onEnterGuest={handleEnterGuest}
            isAuthenticated={isAuthenticated}
          />
        }
      />
      <Route path="/app" element={protectedWorkspaceElement} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
