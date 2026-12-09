// Audio controller for alarm sounds and Web Audio API fallback chime loop

class TimerAudioController {
  private alarmAudio: HTMLAudioElement | null = null;
  private alarmInterval: ReturnType<typeof setInterval> | null = null;
  private activeAudioCtx: AudioContext | null = null;
  private isPlaying = false;
  private playSessionId = 0;

  public playAlarmSound(): void {
    this.stopAlarmSound();
    const sessionId = ++this.playSessionId;
    this.isPlaying = true;

    try {
      const audio = new Audio("/alarm.mp3");
      audio.loop = true;
      this.alarmAudio = audio;

      audio
        .play()
        .then(() => {
          // If stopAlarmSound() was called before play() resolved, silence immediately
          if (!this.isPlaying || this.playSessionId !== sessionId) {
            audio.muted = true;
            audio.pause();
            audio.currentTime = 0;
          }
        })
        .catch((err) => {
          // Ignore AbortError or any rejection if alarm was already stopped/cancelled
          if (!this.isPlaying || this.playSessionId !== sessionId) {
            return;
          }
          console.warn(
            "Could not play /alarm.mp3, falling back to Web Audio chime loop:",
            err
          );
          this.playFallbackBeepLoop(sessionId);
        });
    } catch {
      if (this.isPlaying && this.playSessionId === sessionId) {
        this.playFallbackBeepLoop(sessionId);
      }
    }
  }

  public stopAlarmSound(): void {
    this.isPlaying = false;
    this.playSessionId += 1;

    if (this.alarmAudio) {
      const audio = this.alarmAudio;
      this.alarmAudio = null;
      try {
        audio.muted = true;
        audio.pause();
        audio.currentTime = 0;
      } catch (e) {
        console.warn("Could not pause alarm audio:", e);
      }
    }

    if (this.alarmInterval) {
      clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }

    if (this.activeAudioCtx) {
      const ctx = this.activeAudioCtx;
      this.activeAudioCtx = null;
      try {
        if (ctx.state !== "closed") {
          ctx.close().catch(() => {});
        }
      } catch {
        // Ignore AudioContext close errors
      }
    }
  }

  private playFallbackBeepLoop(sessionId: number): void {
    if (!this.isPlaying || this.playSessionId !== sessionId) return;

    if (this.alarmInterval) {
      clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }

    this.playFallbackBeep();
    this.alarmInterval = setInterval(() => {
      if (!this.isPlaying || this.playSessionId !== sessionId) {
        if (this.alarmInterval) {
          clearInterval(this.alarmInterval);
          this.alarmInterval = null;
        }
        return;
      }
      this.playFallbackBeep();
    }, 1500);
  }

  private playFallbackBeep(): void {
    if (!this.isPlaying) return;
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextClass) return;

      if (this.activeAudioCtx && this.activeAudioCtx.state !== "closed") {
        this.activeAudioCtx.close().catch(() => {});
      }

      const ctx = new AudioContextClass();
      this.activeAudioCtx = ctx;
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0.3, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.5);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(880, now + 0.25);
      gain2.gain.setValueAtTime(0.3, now + 0.25);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.25);
      osc2.stop(now + 0.8);
    } catch (e) {
      console.warn("Web audio fallback failed:", e);
    }
  }
}

export const timerAudio = new TimerAudioController();
