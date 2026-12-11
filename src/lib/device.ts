import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export type Mode =
  | "off"
  | "fastboot"
  | "android"
  | "recovery"
  | "unauthorized"
  | "nodebug";

export type Battery = {
  level: number | null;
  voltage_mv: number | null;
  charging: boolean | null;
  temp_c: number | null;
  health: string | null;
};

export type Status = {
  mode: Mode;
  serial: string | null;
  model: string | null;
  battery: Battery | null;
};

export type Tone = "cmd" | "ok" | "err" | "info" | "hint";
export type LogItem = { id: number; time: string; text: string; tone: Tone };

type CmdResult = { ok: boolean; output: string };

/** Turns known phone errors into a short message and an optional hint. */
function explain(output: string): [string, string?] {
  if (output.includes("INJECT_EVENTS")) {
    return [
      "phone blocked the key press",
      "turn on USB debugging (Security settings)",
    ];
  }
  // long Java errors: keep only the first line
  return [output.split("\n")[0] || "FAILED"];
}

const clock = () => new Date().toLocaleTimeString("en-GB", { hour12: false });

const OFF: Status = { mode: "off", serial: null, model: null, battery: null };

/** Polls the phone every 2s and runs adb/fastboot with a log. */
export function useDevice() {
  const [status, setStatus] = useState<Status>(OFF);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<LogItem[]>([]);
  const busyRef = useRef(false);
  const nextId = useRef(0);

  const addLog = useCallback((text: string, tone: Tone) => {
    setLog((l) =>
      [...l, { id: nextId.current++, time: clock(), text, tone }].slice(-100),
    );
  }, []);

  const refresh = useCallback(async () => {
    try {
      setStatus(await invoke<Status>("get_status"));
    } catch {
      setStatus(OFF);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (!busyRef.current) refresh();
    }, 2000);
    return () => clearInterval(timer);
  }, [refresh]);

  const setWorking = (on: boolean) => {
    busyRef.current = on;
    setBusy(on);
  };

  const run = useCallback(
    async (tool: "adb" | "fastboot", args: string[]) => {
      setWorking(true);
      addLog(`${tool} ${args.join(" ")}`, "cmd");
      try {
        const res = await invoke<CmdResult>("run_tool", { tool, args });
        if (res.ok) {
          addLog(res.output || "OKAY", "ok");
        } else {
          const [error, hint] = explain(res.output);
          addLog(error, "err");
          if (hint) addLog(hint, "hint");
        }
        return res.ok;
      } finally {
        setWorking(false);
        setTimeout(refresh, 1500);
      }
    },
    [addLog, refresh],
  );

  const screenshot = useCallback(async () => {
    setWorking(true);
    addLog("screenshot", "cmd");
    const res = await invoke<CmdResult>("take_screenshot");
    addLog(res.output, res.ok ? "ok" : "err");
    setWorking(false);
  }, [addLog]);

  const clearLog = useCallback(() => setLog([]), []);

  return { status, busy, log, addLog, clearLog, run, screenshot };
}

/** Boolean saved in localStorage. */
export function useSaved(key: string, initial: boolean) {
  const [value, setValue] = useState(() => {
    const v = localStorage.getItem(key);
    return v === null ? initial : v === "true";
  });

  useEffect(() => {
    localStorage.setItem(key, String(value));
  }, [key, value]);

  return [value, setValue] as const;
}
