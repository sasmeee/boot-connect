import { useEffect, useState, type ReactNode } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  ArrowRight,
  Check,
  Download,
  LoaderCircle,
  Smartphone,
  Usb,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Setup = { tools: boolean; driver: boolean };
type Job = "tools" | "driver" | null;

export function SetupScreen({ onDone }: { onDone: () => void }) {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [phone, setPhone] = useState("off");
  const [job, setJob] = useState<Job>(null);
  const [error, setError] = useState("");

  const check = () => invoke<Setup>("check_setup").then(setSetup);

  useEffect(() => {
    check();
  }, []);

  // look for the phone while on this screen
  useEffect(() => {
    if (!setup?.tools) return;
    const look = () =>
      invoke<{ mode: string }>("get_status").then((s) => setPhone(s.mode));
    look();
    const timer = setInterval(look, 2000);
    return () => clearInterval(timer);
  }, [setup?.tools]);

  const install = async (what: "tools" | "driver") => {
    setJob(what);
    setError("");
    try {
      await invoke(what === "tools" ? "install_tools" : "install_driver");
    } catch (e) {
      setError(String(e));
    }
    await check();
    setJob(null);
  };

  const found = phone !== "off";

  return (
    <div className="flex h-full flex-col gap-5 p-7">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <img src="/logo.svg" alt="" className="size-11" />
          <div>
            <h1 className="text-lg font-semibold">Set up BootConnect</h1>
            <p className="text-sm text-muted-foreground">
              One-time setup for this PC
            </p>
          </div>
        </div>
        {error && (
          <p className="max-w-md text-right text-sm text-destructive">
            {error}
          </p>
        )}
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-4">
        <Tile
          icon={<Download />}
          title="Phone tools"
          done={setup?.tools}
          busy={job === "tools"}
          text={
            setup?.tools
              ? "adb + fastboot ready"
              : "Download adb + fastboot (about 7 MB)"
          }
          action={setup?.tools ? undefined : "Download"}
          onClick={() => install("tools")}
          disabled={job !== null}
        />
        <Tile
          icon={<Usb />}
          title="USB driver"
          done={setup?.driver}
          busy={job === "driver"}
          text={
            setup?.driver
              ? "Driver installed"
              : "Lets Windows see your phone. Asks for admin."
          }
          action={setup?.driver ? undefined : "Install"}
          onClick={() => install("driver")}
          disabled={job !== null || !setup?.tools}
        />
        <Tile
          icon={<Smartphone />}
          title="Phone"
          done={found}
          busy={!found && !!setup?.tools}
          text={
            found
              ? `Connected (${phone})`
              : "Hold Volume Down and plug in the cable"
          }
        />
        <Tile
          icon={<ArrowRight />}
          title="Continue"
          primary
          text={found ? "All set" : "You can connect the phone later"}
          action="Start using BootConnect"
          onClick={onDone}
          disabled={!setup?.tools || job !== null}
        />
      </div>
    </div>
  );
}

type TileProps = {
  icon: ReactNode;
  title: string;
  text: string;
  done?: boolean;
  busy?: boolean;
  primary?: boolean;
  action?: string;
  onClick?: () => void;
  disabled?: boolean;
};

function Tile({
  icon,
  title,
  text,
  done,
  busy,
  primary,
  action,
  onClick,
  disabled,
}: TileProps) {
  const clickable = !!action && !disabled;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!clickable}
      className={cn(
        "flex flex-col rounded-2xl border p-6 text-left transition [&_svg]:size-7",
        primary
          ? "border-transparent bg-primary text-primary-foreground"
          : "bg-card",
        clickable && "cursor-pointer hover:brightness-110 active:scale-[0.99]",
        !clickable && primary && "opacity-50",
      )}
    >
      <div className="flex items-start justify-between">
        {icon}
        {busy && (
          <LoaderCircle className="animate-spin text-muted-foreground" />
        )}
        {done && !busy && (
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground [&_svg]:size-4">
            <Check />
          </span>
        )}
      </div>
      <div className="mt-auto">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p
          className={cn(
            "mt-1 text-sm",
            primary ? "text-primary-foreground/80" : "text-muted-foreground",
          )}
        >
          {text}
        </p>
        {action && !done && (
          <span
            className={cn(
              "mt-4 inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium",
              primary
                ? "bg-primary-foreground/15"
                : "bg-primary text-primary-foreground",
            )}
          >
            {busy ? "Working…" : action}
          </span>
        )}
      </div>
    </button>
  );
}
