import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "@/components/ui/button";

// Temporary test screen for the Rust commands.
export default function App() {
  const [status, setStatus] = useState<unknown>(null);
  const [output, setOutput] = useState("");

  useEffect(() => {
    const check = () => invoke("get_status").then(setStatus);
    check();
    const timer = setInterval(check, 2000);
    return () => clearInterval(timer);
  }, []);

  const run = async (tool: string, args: string[]) => {
    const res = await invoke<{ ok: boolean; output: string }>("run_tool", {
      tool,
      args,
    });
    setOutput(`${res.ok ? "OK" : "FAILED"}\n${res.output}`);
  };

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      <pre className="rounded-lg border p-4 text-xs">
        {JSON.stringify(status, null, 2)}
      </pre>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => run("fastboot", ["devices"])}>
          fastboot devices
        </Button>
        <Button onClick={() => run("adb", ["devices"])}>adb devices</Button>
        <Button onClick={() => run("fastboot", ["reboot"])}>Start phone</Button>
        <Button
          variant="outline"
          onClick={() => run("adb", ["shell", "input", "keyevent", "26"])}
        >
          Power key
        </Button>
      </div>
      <pre className="rounded-lg border p-4 text-xs whitespace-pre-wrap">
        {output}
      </pre>
    </div>
  );
}
