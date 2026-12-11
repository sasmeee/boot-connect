import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { DeviceTest } from "@/screens/device-test";
import { SetupScreen } from "@/screens/setup";

export default function App() {
  const [ready, setReady] = useState(
    localStorage.getItem("setupDone") === "true",
  );

  // tools gone (deleted, new PC)? show setup again
  useEffect(() => {
    invoke<{ tools: boolean }>("check_setup").then((s) => {
      if (!s.tools) setReady(false);
    });
  }, []);

  const finish = () => {
    localStorage.setItem("setupDone", "true");
    setReady(true);
  };

  return ready ? <DeviceTest /> : <SetupScreen onDone={finish} />;
}
