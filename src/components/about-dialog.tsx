import { useEffect, useState, type ReactNode } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  ExternalLink,
  FileText,
  Info,
  Mail,
  Package,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// lucide has no brand icons, so the GitHub mark is inline
function GithubIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

const REPO = "https://github.com/sasmeee/boot-connect";

const LINKS = [
  { label: "Source code", url: REPO, icon: <GithubIcon /> },
  { label: "Releases", url: `${REPO}/releases`, icon: <Package /> },
  {
    label: "Privacy policy",
    url: `${REPO}/blob/main/PRIVACY.md`,
    icon: <ShieldCheck />,
  },
  {
    label: "Code signing policy",
    url: `${REPO}/blob/main/docs/code-signing.md`,
    icon: <FileText />,
  },
  { label: "MIT license", url: `${REPO}/blob/main/LICENSE`, icon: <Scale /> },
  {
    label: "dev.sasmitha@gmail.com",
    url: "mailto:dev.sasmitha@gmail.com",
    icon: <Mail />,
  },
];

export function AboutButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="icon"
                className="size-9.5 rounded-lg bg-transparent dark:border-border dark:bg-transparent"
        aria-label="About"
        title="About"
        onClick={() => setOpen(true)}
      >
        <Info />
      </Button>
      {open && <AboutDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function AboutDialog({ onClose }: { onClose: () => void }) {
  const [version, setVersion] = useState("");

  useEffect(() => {
    getVersion()
      .then(setVersion)
      .catch(() => {});
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        className="relative w-full max-w-sm rounded-2xl border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground [&_svg]:size-4"
        >
          <X />
        </button>

        <div className="flex flex-col items-center text-center">
          <img src="/logo.svg" alt="" className="size-16" />
          <h2 id="about-title" className="mt-3 text-lg font-semibold">
            BootConnect
          </h2>
          {version && (
            <span className="text-xs text-muted-foreground">
              Version {version}
            </span>
          )}
          <p className="mt-2 text-sm text-muted-foreground">
            Start and control your Android phone from your PC. No buttons
            needed.
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-1">
          {LINKS.map((l) => (
            <LinkRow
              key={l.label}
              icon={l.icon}
              label={l.label}
              onClick={() => openUrl(l.url)}
            />
          ))}
        </div>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          adb and fastboot are Android SDK Platform-Tools by Google.
        </p>
      </div>
    </div>
  );
}

function LinkRow(props: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className="group flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-muted [&_svg]:size-4"
    >
      <span className="text-muted-foreground">{props.icon}</span>
      <span className="flex-1">{props.label}</span>
      <ExternalLink className="text-muted-foreground opacity-0 transition group-hover:opacity-100" />
    </button>
  );
}
