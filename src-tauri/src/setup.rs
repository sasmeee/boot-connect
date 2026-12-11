use crate::tools::{self, data_dir};
use serde::Serialize;

const TOOLS_URL: &str =
    "https://dl.google.com/android/repository/platform-tools-latest-windows.zip";
const DRIVER_URL: &str = "https://dl.google.com/android/repository/usb_driver_r13-windows.zip";

#[derive(Serialize)]
pub struct Setup {
    pub tools: bool,
    pub driver: bool,
}

pub fn check() -> Setup {
    Setup {
        tools: tools::exec("fastboot", &["--version"]).0,
        driver: driver_installed(),
    }
}

/// Google USB driver is in the Windows driver store.
fn driver_installed() -> bool {
    if !cfg!(windows) {
        return true;
    }
    tools::exec("pnputil", &["/enum-drivers"])
        .1
        .to_lowercase()
        .contains("android_winusb.inf")
}

/// Runs a PowerShell script, hidden.
fn powershell(script: &str) -> Result<(), String> {
    let (ok, out) = tools::exec(
        "powershell",
        &["-NoProfile", "-NonInteractive", "-Command", script],
    );
    if ok { Ok(()) } else { Err(out) }
}

/// Downloads a zip and extracts it into app data.
fn download_zip(url: &str) -> Result<(), String> {
    let dir = data_dir();
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let zip = dir.join("download.zip");

    let script = format!(
        "$ProgressPreference='SilentlyContinue'; \
         Invoke-WebRequest -UseBasicParsing -Uri '{url}' -OutFile '{zip}'; \
         Expand-Archive -Force -Path '{zip}' -DestinationPath '{dir}'; \
         Remove-Item '{zip}'",
        zip = zip.display(),
        dir = dir.display(),
    );
    powershell(&script).map_err(|e| format!("Download failed: {e}"))
}

/// Downloads platform-tools (adb + fastboot).
pub fn install_tools() -> Result<(), String> {
    download_zip(TOOLS_URL)?;
    if tools::exec("fastboot", &["--version"]).0 {
        Ok(())
    } else {
        Err("Tools downloaded but fastboot won't run".into())
    }
}

/// Downloads the Google USB driver and installs it (Windows asks for admin).
pub fn install_driver() -> Result<(), String> {
    download_zip(DRIVER_URL)?;

    let inf = data_dir().join("usb_driver").join("android_winusb.inf");
    let script = format!(
        "Start-Process pnputil -Verb RunAs -Wait -WindowStyle Hidden \
         -ArgumentList '/add-driver \"{}\" /install'",
        inf.display()
    );
    let _ = powershell(&script);

    if driver_installed() {
        Ok(())
    } else {
        Err("Driver not installed (admin denied?)".into())
    }
}
