use std::path::PathBuf;
use std::process::Command;

/// App data folder: %LOCALAPPDATA%\BootConnect
pub fn data_dir() -> PathBuf {
    let base = std::env::var("LOCALAPPDATA")
        .or_else(|_| std::env::var("HOME"))
        .unwrap_or(".".into());
    PathBuf::from(base).join("BootConnect")
}

/// Finds a tool: app data, next to the app, C:\platform-tools, then PATH.
pub fn path(name: &str) -> PathBuf {
    let file = if cfg!(windows) {
        format!("{name}.exe")
    } else {
        name.to_string()
    };

    let p = data_dir().join("platform-tools").join(&file);
    if p.exists() {
        return p;
    }

    if let Some(dir) = std::env::current_exe()
        .ok()
        .and_then(|e| e.parent().map(|p| p.to_path_buf()))
    {
        let p = dir.join("platform-tools").join(&file);
        if p.exists() {
            return p;
        }
    }

    let p = PathBuf::from(r"C:\platform-tools").join(&file);
    if p.exists() {
        return p;
    }

    PathBuf::from(file)
}

/// Builds a command that won't flash a console window on Windows.
pub fn command(name: &str) -> Command {
    #[allow(unused_mut)] // only changed on Windows
    let mut cmd = Command::new(path(name));
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    cmd
}

/// Runs a tool. Returns (ok, stdout + stderr).
pub fn exec(name: &str, args: &[&str]) -> (bool, String) {
    match command(name).args(args).output() {
        Ok(out) => {
            // fastboot writes most answers to stderr
            let mut text = String::from_utf8_lossy(&out.stdout).to_string();
            text.push_str(&String::from_utf8_lossy(&out.stderr));
            let text = text.trim().to_string();
            let failed =
                text.contains("FAILED") || text.contains("error:") || text.contains("Exception"); // adb shell errors
            (out.status.success() && !failed, text)
        }
        Err(e) => (false, format!("Can't run {name}: {e}")),
    }
}
