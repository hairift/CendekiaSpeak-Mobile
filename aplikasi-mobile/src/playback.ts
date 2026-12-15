import { useSyncExternalStore } from "react";
import * as speech from "expo-speech";
import type { Profile } from "./layanan/local";

let timeout: ReturnType<typeof setTimeout> | undefined;
let generation = 0,
  current = "";
const listeners = new Set<() => void>();
function publish(key: string) {
  current = key;
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const snapshot = () => current;
export const useSpeaking = () =>
  useSyncExternalStore(subscribe, snapshot, snapshot);
export function stop() {
  clearTimeout(timeout);
  generation++;
  publish("");
  void speech.stop().catch(() => {});
}
export async function say(
  text: string,
  p: Profile,
  end?: () => void,
  fail?: () => void,
  key = "lesson",
) {
  if (current === key) {
    stop();
    return;
  }
  clearTimeout(timeout);
  const id = ++generation;
  publish(key);
  const settle = (callback?: () => void) => {
    if (generation !== id) return;
    clearTimeout(timeout);
    generation++;
    publish("");
    callback?.();
  };
  try {
    timeout = setTimeout(() => {
      if (id === generation) {
        settle(fail);
        void speech.stop().catch(() => {});
      }
    }, 15000);
    await speech.stop();
    if (generation !== id) return;
    speech.speak(text, {
      language: "en-US",
      voice: p.voice || undefined,
      rate: p.slow ? 0.73 : 0.92,
      onStart: () => {
        if (id === generation) clearTimeout(timeout);
      },
      onDone: () => settle(end),
      onStopped: () => settle(),
      onError: () => settle(fail),
    });
  } catch {
    settle(fail);
  }
}
