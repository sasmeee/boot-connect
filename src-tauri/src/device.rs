use crate::tools::exec;
use serde::Serialize;

#[derive(Serialize, Default)]
pub struct Battery {
    pub level: Option<u32>,
    pub voltage_mv: Option<u32>,
    pub charging: Option<bool>,
    pub temp_c: Option<f32>,
    pub health: Option<String>,
}

#[derive(Serialize)]
pub struct Status {
    /// off | fastboot | android | recovery | unauthorized | nodebug
    pub mode: String,
    pub serial: Option<String>,
    pub model: Option<String>,
    pub battery: Option<Battery>,
}

impl Status {
    pub fn off() -> Self {
        Status {
            mode: "off".into(),
            serial: None,
            model: None,
            battery: None,
        }
    }
}

/// First "serial  state" line of `adb devices` / `fastboot devices`.
pub fn first_device(text: &str) -> Option<(String, String)> {
    text.lines()
        .filter(|l| !l.starts_with('*') && !l.starts_with("List of"))
        .find_map(|l| {
            let mut parts = l.split_whitespace();
            Some((parts.next()?.to_string(), parts.next()?.to_string()))
        })
}

/// Value from "key: value" lines.
fn value(text: &str, key: &str) -> Option<String> {
    text.lines().find_map(|l| {
        let (k, v) = l.trim().split_once(':')?;
        (k.trim() == key).then(|| v.trim().to_string())
    })
}

/// Device from `<tool> devices`, or None if the tool failed to run.
fn device(tool: &str) -> Option<(String, String)> {
    let (ok, text) = exec(tool, &["devices"]);
    if ok { first_device(&text) } else { None }
}

fn getvar(name: &str) -> Option<String> {
    value(&exec("fastboot", &["getvar", name]).1, name)
}

pub fn fastboot_battery() -> Battery {
    // usually mV ("4150"), some phones send volts ("4.15")
    let mv = getvar("battery-voltage").and_then(|v| {
        let n: f32 = v
            .split_whitespace()
            .next()?
            .trim_end_matches("mV")
            .parse()
            .ok()?;
        Some(if n < 10.0 {
            (n * 1000.0) as u32
        } else {
            n as u32
        })
    });
    // rough: 3.4 V empty, 4.35 V full
    let level = mv.map(|mv| ((mv as f32 - 3400.0) / 9.5).clamp(0.0, 100.0) as u32);
    Battery {
        level,
        voltage_mv: mv,
        ..Default::default()
    }
}

pub fn android_battery() -> Battery {
    let text = exec("adb", &["shell", "dumpsys", "battery"]).1;
    let health = value(&text, "health").map(|h| {
        match h.as_str() {
            "2" => "Good",
            "3" => "Overheat",
            "4" => "Dead",
            "5" => "Over voltage",
            "7" => "Cold",
            _ => "Unknown",
        }
        .to_string()
    });

    Battery {
        level: value(&text, "level").and_then(|v| v.parse().ok()),
        voltage_mv: value(&text, "voltage").and_then(|v| v.parse().ok()),
        // 2 = charging, 5 = full
        charging: value(&text, "status").map(|s| s == "2" || s == "5"),
        temp_c: value(&text, "temperature")
            .and_then(|v| v.parse::<f32>().ok())
            .map(|t| t / 10.0),
        health,
    }
}

pub fn status() -> Status {
    if let Some((serial, _)) = device("fastboot") {
        return Status {
            mode: "fastboot".into(),
            serial: Some(serial),
            model: getvar("product"),
            battery: Some(fastboot_battery()),
        };
    }

    if let Some((serial, state)) = device("adb") {
        let mode = match state.as_str() {
            "device" => "android",
            "recovery" | "sideload" => "recovery",
            "unauthorized" => "unauthorized",
            _ => "off",
        };
        let android = mode == "android";
        return Status {
            mode: mode.into(),
            serial: Some(serial),
            model: android.then(|| exec("adb", &["shell", "getprop", "ro.product.model"]).1),
            battery: android.then(android_battery),
        };
    }

    if phone_plugged_in() {
        return Status {
            mode: "nodebug".into(),
            serial: None,
            model: None,
            battery: None,
        };
    }

    Status::off()
}

/// A phone shows up in Windows (file transfer) but not in adb: USB debugging is off.
fn phone_plugged_in() -> bool {
    if !cfg!(windows) {
        return false;
    }
    // @( ) so .Count works with one device on PowerShell 5.1
    let script = "@(Get-PnpDevice -PresentOnly -Class WPD -ErrorAction SilentlyContinue | \
                  Where-Object { $_.FriendlyName -notmatch 'Apple|iPhone|iPad' }).Count";
    let (_, out) = exec(
        "powershell",
        &["-NoProfile", "-NonInteractive", "-Command", script],
    );
    out.trim().parse::<u32>().is_ok_and(|n| n > 0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_fastboot_devices() {
        let d = first_device("ZY22H7K9QP\tfastboot\n");
        assert_eq!(d, Some(("ZY22H7K9QP".into(), "fastboot".into())));
    }

    #[test]
    fn reads_adb_devices() {
        let text = "* daemon started successfully\nList of devices attached\nABC123\tdevice\n";
        assert_eq!(first_device(text), Some(("ABC123".into(), "device".into())));
        assert_eq!(first_device("List of devices attached\n\n"), None);
    }

    #[test]
    fn reads_values() {
        let text = "  level: 78\n  temperature: 312\n";
        assert_eq!(value(text, "level"), Some("78".into()));
        assert_eq!(value(text, "temperature"), Some("312".into()));
    }
}
