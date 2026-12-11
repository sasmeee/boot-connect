import { useEffect, useRef, type ReactNode } from "react";
import {
  Cable,
  Power,
  ShieldAlert,
  Volume1,
  Volume2,
  Wrench,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import {
  useDevice,
  useSaved,
  type LogItem,
  type Mode,
  type Status,
} from "@/lib/device";
import { cn } from "@/lib/utils";

export function MainScreen() {
  const { status, busy, log, addLog, run, screenshot } = useDevice();
  const [autopilot, setAutopilot] = useSaved("autopilot", true);
  const [plugOn, setPlugOn] = useSaved("plugOn", false);
  const lastMode = useRef<Mode>("off");
  const stayInFastboot = useRef(false); // user picked Bootloader

  const mode = status.mode;
  const android = mode === "android";
  const connected =
    mode === "fastboot" || mode === "android" || mode === "recovery";
  const tool = android ? "adb" : "fastboot";

  // Autopilot: phone just showed up in fastboot -> start it
  useEffect(() => {
    const prev = lastMode.current;
    lastMode.current = mode;
    if (mode === prev) return;

    if (mode === "fastboot") {
      addLog("Phone found in fastboot", "ok");
      if (autopilot && !stayInFastboot.current) run("fastboot", ["reboot"]);
    }
    if (mode === "android") {
      stayInFastboot.current = false;
      addLog("Android is running", "ok");
    }
  }, [mode, autopilot, addLog, run]);

  // "Turn on when plugged in" can only change in fastboot
  const togglePlug = async (on: boolean) => {
    if (mode !== "fastboot") {
      addLog("Put the phone in fastboot to change this", "err");
      return;
    }
    if (await run("fastboot", ["oem", "off-mode-charge", on ? "0" : "1"]))
      setPlugOn(on);
  };

  const toBootloader = () => {
    stayInFastboot.current = true;
    run(tool, ["reboot", "bootloader"]);
  };

  const key = (code: number) =>
    run("adb", ["shell", "input", "keyevent", String(code)]);

  return (
    <div className="flex h-full flex-col">
      <Header status={status} />

      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_300px] gap-5 p-6 pt-5">
        <div className="flex min-h-0 flex-col gap-3.5">
          <section className="flex flex-1 flex-col items-center justify-center gap-5 rounded-2xl border bg-card p-6 text-center">
            {mode === "off" && (
              <Message
                icon={<Cable />}
                title="Connect your phone"
                text="Phone off? Hold Volume Down and plug in. Phone on? Turn on USB debugging."
              />
            )}
            {mode === "nodebug" && <DebugGuide />}
            {mode === "unauthorized" && (
              <Message
                icon={<ShieldAlert />}
                title="Allow USB debugging"
                text="Unlock your phone and tap Allow on the popup"
              />
            )}
            {mode === "recovery" && (
              <Message
                icon={<Wrench />}
                title="Phone is in recovery"
                text="Use Restart below to go back to Android"
              />
            )}
            {mode === "fastboot" && (
              <StartButton
                busy={busy}
                onStart={() => run("fastboot", ["reboot"])}
              />
            )}
            {android && <PhoneButtons busy={busy} onKey={key} />}
          </section>

          <div className="grid grid-cols-4 gap-2.5">
            <Button
              variant="outline"
              size="lg"
              className="h-11"
              disabled={!connected || busy}
              onClick={() => run(tool, ["reboot"])}
            >
              Restart
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-11"
              disabled={!connected || busy}
              onClick={() => run(tool, ["reboot", "recovery"])}
            >
              Recovery
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-11"
              disabled={!connected || busy}
              onClick={toBootloader}
            >
              Bootloader
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-11"
              disabled={!android || busy}
              onClick={screenshot}
            >
              Screenshot
            </Button>
          </div>
        </div>

        <aside className="flex min-h-0 flex-col gap-3.5">
          <BatteryCard status={status} />

          <div className="rounded-2xl border bg-card px-4 py-1.5">
            <SwitchRow
              title="Autopilot"
              text="Start when fastboot appears"
              checked={autopilot}
              onChange={setAutopilot}
            />
            <div className="border-t" />
            <SwitchRow
              title="Turn on when plugged in"
              text="One-time phone setting"
              checked={plugOn}
              onChange={togglePlug}
            />
          </div>

          <Activity log={log} />
        </aside>
      </main>
    </div>
  );
}

const PILLS: Record<Mode, { label: string; dot: string }> = {
  off: { label: "Not connected", dot: "bg-muted-foreground" },
  fastboot: { label: "Fastboot", dot: "bg-amber-500" },
  android: { label: "Android running", dot: "bg-primary" },
  recovery: { label: "Recovery", dot: "bg-muted-foreground" },
  unauthorized: { label: "Needs permission", dot: "bg-amber-500" },
  nodebug: { label: "USB debugging off", dot: "bg-amber-500" },
};

function Header({ status }: { status: Status }) {
  const pill = PILLS[status.mode];
  const device =
    [status.model, status.serial].filter(Boolean).join(" · ") ||
    (status.mode === "nodebug" ? "Phone plugged in" : "No phone");

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-6">
      <div className="flex items-center gap-2.5">
        <img src="/logo.svg" alt="" className="size-7" />
        <h1 className="text-[15px] font-semibold">BootConnect</h1>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">{device}</span>
        <span
          className={cn(
            "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium",
            status.mode === "android"
              ? "bg-primary/15 text-primary"
              : "bg-muted",
          )}
        >
          <span className={cn("size-2 rounded-full", pill.dot)} />
          {pill.label}
        </span>
        <ThemeToggle />
      </div>
    </header>
  );
}

function Message({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <>
      <div className="flex size-20 items-center justify-center rounded-3xl bg-muted text-muted-foreground [&_svg]:size-9">
        {icon}
      </div>
      <div>
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      </div>
    </>
  );
}

const STEPS = [
  "Open Settings → About phone",
  "Tap Build number 7 times (it may be under Software info)",
  "Open Developer options and turn on USB debugging",
  "Tap Allow on the popup (tick Always allow)",
];

function DebugGuide() {
  return (
    <div className="flex w-full max-w-md flex-col gap-5 text-left">
      <div className="text-center">
        <h2 className="text-2xl font-semibold">Turn on USB debugging</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Needed for the phone buttons and battery. One time only.
        </p>
      </div>
      <ol className="flex flex-col gap-2.5">
        {STEPS.map((step, i) => (
          <li
            key={step}
            className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3 text-sm"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

function StartButton({
  busy,
  onStart,
}: {
  busy: boolean;
  onStart: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onStart}
        disabled={busy}
        aria-label="Start phone"
        className="flex size-40 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_12px_color-mix(in_oklab,var(--primary)_12%,transparent),0_0_48px_color-mix(in_oklab,var(--primary)_30%,transparent)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
      >
        <Power className="size-14" />
      </button>
      <div>
        <h2 className="mt-2 text-2xl font-semibold">
          {busy ? "Starting…" : "Start phone"}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Your phone is waiting in fastboot mode
        </p>
      </div>
    </>
  );
}

function PhoneButtons({
  busy,
  onKey,
}: {
  busy: boolean;
  onKey: (code: number) => void;
}) {
  const side =
    "flex size-22 items-center justify-center rounded-3xl border bg-muted transition hover:brightness-110 active:scale-95 disabled:opacity-60 [&_svg]:size-7";

  return (
    <>
      <div>
        <h2 className="text-xl font-semibold">Phone buttons</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Use these instead of the real buttons
        </p>
      </div>
      <div className="mt-2 flex items-center gap-7">
        <Labeled label="Volume −">
          <button
            type="button"
            className={side}
            disabled={busy}
            onClick={() => onKey(25)}
            aria-label="Volume down"
          >
            <Volume1 />
          </button>
        </Labeled>
        <Labeled label="Power" strong>
          <button
            type="button"
            className="flex size-32 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_48px_color-mix(in_oklab,var(--primary)_30%,transparent)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
            disabled={busy}
            onClick={() => onKey(26)}
            aria-label="Power"
          >
            <Power className="size-11" />
          </button>
        </Labeled>
        <Labeled label="Volume +">
          <button
            type="button"
            className={side}
            disabled={busy}
            onClick={() => onKey(24)}
            aria-label="Volume up"
          >
            <Volume2 />
          </button>
        </Labeled>
      </div>
    </>
  );
}

function Labeled({
  label,
  strong,
  children,
}: {
  label: string;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      {children}
      <span
        className={cn(
          "text-sm",
          strong ? "font-semibold" : "text-muted-foreground",
        )}
      >
        {label}
      </span>
    </div>
  );
}

function BatteryCard({ status }: { status: Status }) {
  const b = status.battery;
  let big = "—";
  let sub = "Connect your phone to see it";
  let tag = "";

  if (status.mode === "android" && b) {
    big = b.level != null ? `${b.level}%` : "—";
    sub = [
      b.charging ? "Charging" : "Not charging",
      b.temp_c != null && `${Math.round(b.temp_c)}°C`,
      b.health && `Health ${b.health.toLowerCase()}`,
    ]
      .filter(Boolean)
      .join(" · ");
    tag = "live";
  } else if (status.mode === "fastboot" && b) {
    big = b.voltage_mv != null ? `${(b.voltage_mv / 1000).toFixed(2)} V` : "—";
    sub = b.level != null ? `About ${b.level}%` : "Not reported by this phone";
    tag = "from fastboot";
  }

  const level = status.mode === "off" ? 0 : (b?.level ?? 0);
  const low = status.mode !== "off" && level <= 20;

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border bg-card px-4 py-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Battery</h2>
        <span className="text-xs text-muted-foreground">{tag}</span>
      </div>
      <div className="text-3xl leading-none font-semibold">{big}</div>
      <Progress
        value={level}
        className={cn(
          "**:data-[slot=progress-track]:h-2",
          low && "**:data-[slot=progress-indicator]:bg-destructive",
        )}
      />
      <div className="text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

function SwitchRow(props: {
  title: string;
  text: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-2.5">
      <div>
        <div className="text-sm font-medium">{props.title}</div>
        <div className="text-xs text-muted-foreground">{props.text}</div>
      </div>
      <Switch
        checked={props.checked}
        onCheckedChange={props.onChange}
        aria-label={props.title}
      />
    </label>
  );
}

const TONES = { cmd: "text-muted-foreground", ok: "", err: "text-destructive" };

function Activity({ log }: { log: LogItem[] }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [log]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 rounded-2xl border bg-card px-4 py-3.5">
      <h2 className="text-sm font-semibold text-muted-foreground">Activity</h2>
      <div className="min-h-0 flex-1 overflow-y-auto font-mono text-[11px] leading-relaxed select-text">
        {log.length === 0 && (
          <div className="text-muted-foreground">Waiting for phone…</div>
        )}
        {log.map((l) => (
          <div
            key={l.id}
            className={cn("wrap-break-word whitespace-pre-wrap", TONES[l.tone])}
          >
            {l.text}
          </div>
        ))}
        <div ref={end} />
      </div>
    </div>
  );
}
