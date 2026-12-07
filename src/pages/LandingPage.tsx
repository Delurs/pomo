import { Link } from "react-router";
import { motion, type Variants } from "motion/react";

export interface LandingPageProps {
  isDark: boolean;
  setIsDark: (val: boolean) => void;
  isAuthenticated?: boolean;
  onEnterGuest: () => void;
}

const FEATURES = [
  {
    id: "timer",
    title: "Simple Focus Timer",
    image: "/simple-focus-timer.jpg",
  },
  {
    id: "tasks",
    title: "Step-by-Step Tasks",
    image: "/step-by-step.jpg",
  },
  {
    id: "media",
    title: "Calming Study Music",
    image: "/calming-study-music.jpg",
  },
];

// Page entrance variants for Hero right column
const heroCopyContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.15,
      staggerChildren: 0.12,
    },
  },
};

const heroCopyItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 24,
    filter: "blur(6px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      type: "spring",
      stiffness: 320,
      damping: 24,
      mass: 0.85,
    },
  },
};

const trustBadgesContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.52,
      staggerChildren: 0.1,
    },
  },
};

const trustBadgeItemVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.9 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 380,
      damping: 20,
    },
  },
};

// Sequential scroll-triggered container: Card 2 starts right as Card 1 finishes, then Card 3
const featureGridScrollVariants: Variants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.05,
      staggerChildren: 0.62,
    },
  },
};

// Fluid water-droplet squash & stretch bounce physics (volume-conserving scaleX/scaleY)
const fluidWaterBounceCardVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 56,
    scaleX: 0.88,
    scaleY: 1.12,
    filter: "blur(4px)",
  },
  visible: {
    opacity: [0, 1, 1, 1, 1, 1],
    filter: [
      "blur(4px)",
      "blur(0px)",
      "blur(0px)",
      "blur(0px)",
      "blur(0px)",
      "blur(0px)",
    ],
    y: [56, -16, 7, -4, 1, 0],
    scaleY: [1.12, 1.06, 0.93, 1.035, 0.988, 1],
    scaleX: [0.88, 0.95, 1.065, 0.972, 1.01, 1],
    transition: {
      duration: 0.72,
      times: [0, 0.36, 0.58, 0.76, 0.9, 1],
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function LandingPage({
  isDark,
  isAuthenticated = false,
  onEnterGuest,
}: LandingPageProps) {
  return (
    <div
      style={{
        backgroundColor: isDark
          ? "var(--theme-bg-dark, #141E19)"
          : "var(--theme-bg-light, #FAF9F6)",
      }}
      className={`min-h-screen w-full flex flex-col justify-between relative overflow-x-hidden transition-colors duration-300 ${
        isDark ? "text-[#e8f3ec]" : "text-[#141e19]"
      }`}
    >
      {/* Ambient Background Glows */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[48rem] h-[28rem] rounded-full bg-[#4ade80]/40 dark:bg-[#4ade80]/30 blur-3xl animate-orb-breathe" />
      <div className="pointer-events-none absolute top-1/3 -right-40 w-[30rem] h-[30rem] rounded-full bg-[#3eb489]/35 dark:bg-[var(--theme-deep,#256959)]/45 blur-3xl animate-orb-breathe-alt" />

      {/* Top Navigation Bar (Animated Entrance) */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className={`sticky top-0 z-40 backdrop-blur-xl border-b transition-colors ${
          isDark
            ? "bg-[var(--theme-bg-dark,#141E19)]/80 border-white/5"
            : "bg-[var(--theme-bg-light,#FAF9F6)]/80 border-black/5"
        }`}
      >
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Brand Header */}
          <Link
            to="/"
            className="flex items-center gap-2.5 select-none group"
          >
            <img
              src="/logo.png"
              alt="Pomocia Logo"
              className="w-9 h-9 sm:w-10 sm:h-10 object-contain drop-shadow-xs group-hover:scale-105 transition-transform"
            />
            <img
              src="/logo-name.png?v=2"
              alt="Pomocia"
              className={`h-4 sm:h-5 w-auto object-contain transition-all ${
                isDark ? "brightness-0 invert" : ""
              }`}
            />
          </Link>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className={`px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                isDark
                  ? "bg-[var(--theme-card-dark,#1f2725)] border-white/10 text-[#e8f3ec] hover:border-[var(--theme-accent,#ADF1DC)]/40"
                  : "bg-white border-black/10 text-[#141e19] hover:border-black/20 hover:bg-[var(--theme-bg-light,#f1fcf4)] shadow-2xs"
              }`}
            >
              {isAuthenticated ? "Account" : "Sign In"}
            </Link>

            <button
              type="button"
              onClick={onEnterGuest}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--theme-accent,#ADF1DC)] text-[#002019] shadow-xs hover:brightness-95 transition cursor-pointer"
            >
              <span>Enter as guest</span>
            </button>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 relative z-10 flex flex-col justify-center">
        {/* Hero Section (Sized so scrolling down naturally reveals the 3 feature cards) */}
        <section className="min-h-[calc(100vh-9rem)] flex items-center mb-14 sm:mb-24">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left 3D Tortoise Mascot Showcase (Fluid Entrance + Gentle Floating Bob) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.84, y: 32, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 18,
                mass: 0.9,
              }}
              className="lg:col-span-5"
            >
              <div className="relative flex flex-col items-center text-center">
                <motion.img
                  src="/logo.png"
                  alt="Pomocia 3D Mascot"
                  animate={{ y: [0, -10, 0] }}
                  transition={{
                    duration: 5.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  whileHover={{
                    scale: 1.06,
                    rotate: [-1, 1.5, 0],
                    transition: { duration: 0.4 },
                  }}
                  className="w-72 h-72 sm:w-84 sm:h-84 lg:w-96 lg:h-96 object-contain drop-shadow-2xl"
                />

                <motion.img
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22, duration: 0.45, ease: "easeOut" }}
                  src="/logo-name.png?v=2"
                  alt="Pomocia"
                  className={`h-7 sm:h-8 object-contain mt-2 ${
                    isDark ? "brightness-0 invert" : ""
                  }`}
                />

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 0.65, y: 0 }}
                  transition={{ delay: 0.32, duration: 0.45, ease: "easeOut" }}
                  className="text-xs sm:text-sm mt-2 max-w-xs"
                >
                  Calm audio for deep study and mindful breaks.
                </motion.p>
              </div>
            </motion.div>

            {/* Right Hero Copy & CTAs (Staggered Entrance) */}
            <motion.div
              variants={heroCopyContainerVariants}
              initial="hidden"
              animate="visible"
              className="lg:col-span-7 text-center lg:text-left"
            >
              <motion.h1
                variants={heroCopyItemVariants}
                className="text-3xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.1] mb-4"
              >
                Slow down.{" "}
                <span
                  className={
                    isDark
                      ? "text-[var(--theme-accent,#ADF1DC)]"
                      : "text-[var(--theme-deep,#256959)]"
                  }
                >
                  Focus deeply.
                </span>{" "}
                Grow steadily.
              </motion.h1>

              <motion.p
                variants={heroCopyItemVariants}
                className="text-sm sm:text-base lg:text-lg opacity-75 leading-relaxed max-w-2xl mx-auto lg:mx-0 mb-7"
              >
                A calm, single-screen Pomodoro sanctuary and ambient study beats
                companion engineered for distraction-free deep work.
              </motion.p>

              {/* Dual CTAs */}
              <motion.div
                variants={heroCopyItemVariants}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4"
              >
                <motion.button
                  type="button"
                  onClick={onEnterGuest}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 450, damping: 17 }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[var(--theme-accent,#ADF1DC)] text-[#002019] font-extrabold text-sm shadow-lg shadow-[var(--theme-accent,#ADF1DC)]/20 cursor-pointer"
                >
                  <span>Enter as guest</span>
                  <img
                    src="/arrow_forward.png"
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                </motion.button>

                <motion.div
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 450, damping: 17 }}
                  className="w-full sm:w-auto"
                >
                  <Link
                    to="/register"
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-sm border transition-colors ${
                      isDark
                        ? "bg-[var(--theme-card-dark,#1f2725)]/90 border-white/15 text-[#e8f3ec] hover:border-[var(--theme-accent,#ADF1DC)]/50"
                        : "bg-white border-black/10 text-[#141e19] hover:border-black/20 hover:bg-[var(--theme-bg-light,#f1fcf4)] shadow-xs"
                    }`}
                  >
                    <img
                      src="/person_add.png"
                      alt=""
                      className="w-4 h-4 object-contain opacity-80"
                    />
                    <span>Create Free Account</span>
                  </Link>
                </motion.div>
              </motion.div>

              {/* Subtle Trust Badges */}
              <motion.div
                variants={trustBadgesContainerVariants}
                initial="hidden"
                animate="visible"
                className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs"
              >
                <motion.span
                  variants={trustBadgeItemVariants}
                  className="inline-flex items-center gap-1.5 opacity-65"
                >
                  <img
                    src="/check_circle.png"
                    alt=""
                    className="w-3.5 h-3.5 object-contain"
                  />
                  Zero-friction Guest Mode
                </motion.span>
                <motion.span
                  variants={trustBadgeItemVariants}
                  className="inline-flex items-center gap-1.5 opacity-65"
                >
                  <img
                    src="/check_circle.png"
                    alt=""
                    className="w-3.5 h-3.5 object-contain"
                  />
                  7 Pastel Sanctuary Themes
                </motion.span>
                <motion.span
                  variants={trustBadgeItemVariants}
                  className="inline-flex items-center gap-1.5 opacity-65"
                >
                  <img
                    src="/check_circle.png"
                    alt=""
                    className="w-3.5 h-3.5 object-contain"
                  />
                  Cloud Sync Across Devices
                </motion.span>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Feature Showcase Matrix (Scroll-Triggered Sequential Fluid Water Bounce) */}
        <section aria-labelledby="features-heading" className="pb-8 sm:pb-12">
          <motion.div
            initial={{ opacity: 0, y: 24, filter: "blur(4px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: false, amount: 0.4 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className="text-center mb-8 sm:mb-10"
          >
            <h2
              id="features-heading"
              className="text-xl sm:text-2xl font-extrabold tracking-tight"
            >
              Engineered for Unhurried Deep Work
            </h2>
            <p className="text-xs sm:text-sm opacity-65 mt-1">
              Everything you need for a calm focus ritual—all on a single
              distraction-free screen.
            </p>
          </motion.div>

          <motion.div
            variants={featureGridScrollVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.18 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            {FEATURES.map((feature) => (
              <motion.div
                key={feature.id}
                variants={fluidWaterBounceCardVariants}
                whileHover={{
                  y: -8,
                  scale: 1.02,
                  transition: {
                    type: "spring",
                    stiffness: 380,
                    damping: 15,
                    mass: 0.7,
                  },
                }}
                style={{ transformOrigin: "center bottom" }}
                className={`rounded-3xl overflow-hidden border shadow-lg transition-colors will-change-transform ${
                  isDark
                    ? "border-white/10 hover:border-[var(--theme-accent,#ADF1DC)]/30"
                    : "border-black/8 hover:border-[var(--theme-deep,#256959)]/25 shadow-[var(--theme-deep,#256959)]/5"
                }`}
              >
                <img
                  src={feature.image}
                  alt={feature.title}
                  className="w-full h-auto object-cover block"
                />
              </motion.div>
            ))}
          </motion.div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer
        className={`w-full border-t py-5 px-4 sm:px-6 text-xs relative z-10 ${
          isDark
            ? "border-white/5 bg-[var(--theme-bg-dark,#141E19)]/90"
            : "border-black/5 bg-[var(--theme-bg-light,#FAF9F6)]/90"
        }`}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 opacity-75">
            <img src="/logo.png" alt="Logo" className="w-5 h-5 object-contain" />
            <span>Crafted by</span>
            <a
              href="https://github.com/Delurs"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold hover:underline"
            >
              @Delurs
            </a>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/Delurs/pomo"
              target="_blank"
              rel="noopener noreferrer"
              className="opacity-70 hover:opacity-100 hover:underline font-medium transition"
            >
              GitHub Repository
            </a>
            <span className="opacity-30">•</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                isDark
                  ? "bg-[var(--theme-card-dark,#1f2725)] border-white/10 text-[var(--theme-accent,#ADF1DC)]"
                  : "bg-[var(--theme-subtle-light,#ebf6ef)] border-black/5 text-[var(--theme-deep,#256959)]"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              v2.0 Live
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
