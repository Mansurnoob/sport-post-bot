import cron from "node-cron";
import { config } from "./config.js";
import { log, errorText } from "./logger.js";

export function timeToCron(time) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(time));
  if (!match) throw new Error(`Noto'g'ri vaqt: ${time}`);
  return `${Number(match[2])} ${Number(match[1])} * * *`;
}

export class Scheduler {
  constructor({ onPost, onError }) {
    this.onPost = onPost;
    this.onError = onError;
    this.tasks = [];
  }

  start(times) {
    this.stop();
    for (const time of times) {
      const task = cron.schedule(
        timeToCron(time),
        async () => {
          try {
            await this.onPost(time);
          } catch (error) {
            log.error(`Avto-post (${time}) xatosi: ${errorText(error)}`);
            if (this.onError) await this.onError(error, time);
          }
        },
        {
          timezone: config.timezone,
          noOverlap: true,
          name: `sport-post-${time}`,
        }
      );
      this.tasks.push({ time, task });
    }
    log.info(`Jadval yoqildi: ${times.join(", ")} (${config.timezone})`);
  }

  stop() {
    for (const { task } of this.tasks) {
      try {
        task.destroy();
      } catch {
        // ignore
      }
    }
    this.tasks = [];
  }

  nextRuns(count = 3) {
    const all = [];
    for (const { task } of this.tasks) {
      const runs = task.getNextRuns(count) || [];
      all.push(...runs.filter(Boolean));
    }
    return all.sort((a, b) => a - b).slice(0, count);
  }
}
