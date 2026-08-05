import { Queue, Worker, type Job, type Processor } from "bullmq";

const connection = { url: process.env.REDIS_URL ?? "redis://localhost:6379" };

export function createQueue<T>(name: string): Queue<T> {
  return new Queue<T>(name, { connection });
}

export function createWorker<T>(name: string, processor: Processor<T>): Worker<T> {
  return new Worker<T>(name, processor, { connection });
}

export type { Job };
