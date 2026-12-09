import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { supabase } from "../lib/supabaseClient";
import AuthShowcase from "./auth/AuthShowcase";
import { ThemeTogglerButton } from "./ui/FluidAnimations";

export interface ResetPasswordPageProps {
  isDark: boolean;
  setIsDark: (val: boolean) => void;
  onComplete: () => void;
  onLater: () => void;
}

export default function ResetPasswordPage({
  isDark,
  setIsDark,
  onComplete,
  onLater,
}: ResetPasswordPageProps) {
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Notify any open Login tab that the user clicked the reset link
  const broadcastResetStatus = (status: "opened" | "completed") => {
    try {
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("pomocia_password_reset");
        channel.postMessage({ status, timestamp: Date.now() });
        channel.close();
      }
      localStorage.setItem(
        "pomocia_password_reset_event",
        JSON.stringify({ status, timestamp: Date.now() })
      );
    } catch {
      // Ignore cross-tab notification errors
    }
  };

  // Automatically read recovery tokens from URL on mount
  useEffect(() => {
    broadcastResetStatus("opened");

    async function initRecovery() {
      // 1. If tokens are in hash: #access_token=...&refresh_token=...
      const hash = window.location.hash;
      if (hash && hash.includes("access_token=")) {
        const cleanHash = hash.startsWith("#") ? hash.substring(1) : hash;
        const params = new URLSearchParams(cleanHash);
        const access_token = params.get("access_token");
        const refresh_token = params.get("refresh_token");

        if (access_token && refresh_token) {
          await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          return;
        }
      }

      // 2. If PKCE code is in query params: ?code=...
      const searchParams = new URLSearchParams(window.location.search);
      const code = searchParams.get("code");
      if (code) {
        await supabase.auth.exchangeCodeForSession(code).catch(() => { });
      }
    }

    initRecovery();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!newPassword) {
      setErrorMsg("Please enter a new password.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw error;
      }

      broadcastResetStatus("completed");
      setSuccessMsg("Password successfully updated! Entering your sanctuary...");
      setTimeout(() => {
        onComplete();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(
        err.message || "Failed to update password. Please request a new link."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = `w-full h-9 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-[#adf1dc] transition ${isDark
    ? "bg-[#161b1a] border-white/10 text-white placeholder-white/30"
    : "bg-white border-black/10 text-black placeholder-black/30"
    }`;
  const inputIconClass =
    "w-4 h-4 object-contain absolute left-3 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none";
  const labelClass = "block text-[11px] font-semibold opacity-75 mb-0.5";

  return (
    <div
      className={`min-h-screen w-full overflow-y-auto flex relative transition-colors duration-300 ${isDark ? "bg-[#141e19] text-[#e8f3ec]" : "bg-[#f1fcf4] text-[#141e19]"
        }`}
    >
      {/* Theme Toggle (top-right) */}
      <div className="absolute top-4 right-4 sm:right-6 z-20">
        <ThemeTogglerButton isDark={isDark} onToggle={() => setIsDark(!isDark)} />
      </div>

      {/* LEFT: Brand showcase */}
      <AuthShowcase isDark={isDark} />

      {/* RIGHT: Reset Password Card */}
      <main className="w-full lg:w-1/2 min-h-screen flex items-center justify-center px-4 py-6 relative z-10">
        <div
          className={`w-full max-w-md rounded-3xl p-5 sm:p-6 border shadow-2xl backdrop-blur-xl transition-all ${isDark
            ? "bg-[#1f2725]/90 border-white/10 text-[#e8f3ec]"
            : "bg-white/95 border-black/5 text-[#141e19]"
            }`}
        >
          <div className="text-center mb-4">
            <div className="w-12 h-12 rounded-2xl mx-auto mb-2 bg-[#adf1dc] text-[#002019] flex items-center justify-center font-bold shadow-sm p-2">
              <img src="/lock_reset.png" alt="Lock Reset" className="w-full h-full object-contain" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              Glad that you&apos;re the real one!
            </h2>
            <p className="text-xs opacity-70 mt-1 max-w-xs mx-auto leading-relaxed">
              How about creating your new password so that you wouldn&apos;t forget?
            </p>
          </div>

          {errorMsg && (
            <div className="mb-3 px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-500 dark:text-red-400 text-[11px] font-medium flex items-center gap-1.5 animate-in fade-in duration-150">
              <img src="/error_alert.png" alt="Error" className="w-4 h-4 object-contain flex-shrink-0" />
              <span className="leading-tight">{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="mb-3 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-medium flex items-center gap-1.5 animate-in fade-in duration-150">
              <img src="/check_circle.png" alt="Success" className="w-4 h-4 object-contain flex-shrink-0" />
              <span className="leading-tight">{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className={labelClass}>New Password</label>
              <div className="relative">
                <img src="/lock.png" alt="New Password" className={inputIconClass} />
                <input
                  type={showNewPassword ? "text" : "password"}
                  autoFocus
                  required
                  placeholder="Enter your new password (min. 6 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`${inputClass} pl-9 pr-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 transition cursor-pointer p-0.5"
                  title={showNewPassword ? "Hide password" : "Show password"}
                >
                  <img
                    src={showNewPassword ? "/password_visibility.png" : "/password_invisibility.png"}
                    alt={showNewPassword ? "Hide password" : "Show password"}
                    className="w-4 h-4 object-contain"
                  />
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>Confirm Password</label>
              <div className="relative">
                <img src="/lock_reset.png" alt="Confirm Password" className={inputIconClass} />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`${inputClass} pl-9 pr-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 transition cursor-pointer p-0.5"
                  title={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  <img
                    src={showConfirmPassword ? "/password_visibility.png" : "/password_invisibility.png"}
                    alt={showConfirmPassword ? "Hide password" : "Show password"}
                    className="w-4 h-4 object-contain"
                  />
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 500, damping: 20 }}
                type="button"
                onClick={onLater}
                className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer hover:opacity-90 ${isDark
                  ? "border-white/10 hover:bg-white/5 text-slate-300"
                  : "border-black/10 hover:bg-black/5 text-slate-700"
                  }`}
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 500, damping: 20 }}
                type="submit"
                disabled={isLoading}
                className="flex-1 py-2.5 rounded-xl bg-[#adf1dc] text-[#002019] text-xs font-bold transition cursor-pointer shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <img src="/lock_reset.png" alt="Change Password" className="w-4 h-4 object-contain inline-block" />
                <span>{isLoading ? "Updating..." : "Change Password"}</span>
              </motion.button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
