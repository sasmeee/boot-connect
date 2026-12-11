mod device;
mod setup;
mod tools;

use serde::Serialize;
use tauri::async_runtime::spawn_blocking;

#[derive(Serialize)]
struct CmdResult {
    ok: bool,
    output: String,
}

impl CmdResult {
    fn err(msg: &str) -> Self {
        CmdResult {
            ok: false,
            output: msg.into(),
        }
    }
}

#[tauri::command]
async fn get_status() -> device::Status {
    spawn_blocking(device::status)
        .await
        .unwrap_or_else(|_| device::Status::off())
}

/// Runs adb or fastboot (nothing else allowed).
#[tauri::command]
async fn run_tool(tool: String, args: Vec<String>) -> CmdResult {
    if tool != "adb" && tool != "fastboot" {
        return CmdResult::err("Only adb and fastboot are allowed");
    }
    spawn_blocking(move || {
        let args: Vec<&str> = args.iter().map(String::as_str).collect();
        let (ok, output) = tools::exec(&tool, &args);
        CmdResult { ok, output }
    })
    .await
    .unwrap_or_else(|_| CmdResult::err("Command crashed"))
}

/// Saves a phone screenshot to Pictures\BootConnect.
#[tauri::command]
async fn take_screenshot() -> CmdResult {
    spawn_blocking(|| {
        let png = match tools::command("adb")
            .args(["exec-out", "screencap", "-p"])
            .output()
        {
            Ok(o) if o.status.success() && !o.stdout.is_empty() => o.stdout,
            _ => return CmdResult::err("Screenshot failed"),
        };

        let home = std::env::var("USERPROFILE")
            .or_else(|_| std::env::var("HOME"))
            .unwrap_or(".".into());
        let dir = std::path::Path::new(&home)
            .join("Pictures")
            .join("BootConnect");
        let _ = std::fs::create_dir_all(&dir);

        let secs = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        let file = dir.join(format!("screenshot-{secs}.png"));

        match std::fs::write(&file, png) {
            Ok(_) => CmdResult {
                ok: true,
                output: format!("Saved {}", file.display()),
            },
            Err(e) => CmdResult::err(&format!("Can't save: {e}")),
        }
    })
    .await
    .unwrap_or_else(|_| CmdResult::err("Screenshot crashed"))
}

#[tauri::command]
async fn check_setup() -> setup::Setup {
    spawn_blocking(setup::check).await.unwrap_or(setup::Setup {
        tools: false,
        driver: false,
    })
}

#[tauri::command]
async fn install_tools() -> Result<(), String> {
    spawn_blocking(setup::install_tools)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn install_driver() -> Result<(), String> {
    spawn_blocking(setup::install_driver)
        .await
        .map_err(|e| e.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_status,
            run_tool,
            take_screenshot,
            check_setup,
            install_tools,
            install_driver
        ])
        .run(tauri::generate_context!())
        .expect("error while running BootConnect");
}
