use std::process::Command;

use crate::models::Connection;

fn run_hidden(cmd: &mut Command) {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
}

pub fn connect_rdp(conn: &Connection) -> Result<(), String> {
    let host = conn.host.trim();
    if host.is_empty() {
        return Err("主机地址不能为空".into());
    }

    let port = if conn.port == 0 { 3389 } else { conn.port };
    let mstsc_target = if port == 3389 {
        host.to_string()
    } else {
        format!("{host}:{port}")
    };

    if !conn.username.is_empty() {
        store_rdp_credentials(host, &conn.username, &conn.password, port)?;
    }

    Command::new("mstsc.exe")
        .arg(format!("/v:{mstsc_target}"))
        .spawn()
        .map_err(|e| format!("启动远程桌面失败: {e}"))?;

    Ok(())
}

fn store_rdp_credentials(host: &str, username: &str, password: &str, port: u16) -> Result<(), String> {
    let target = format!("TERMSRV/{host}");

    {
        let mut cmd = Command::new("cmdkey");
        cmd.args(["/delete:", &target]);
        run_hidden(&mut cmd);
        let _ = cmd.status();
    }

    if port != 3389 {
        let mut cmd = Command::new("cmdkey");
        cmd.args(["/delete:", &format!("TERMSRV/{host}:{port}")]);
        run_hidden(&mut cmd);
        let _ = cmd.status();
    }

    let mut cmd = Command::new("cmdkey");
    cmd.args(["/generic:", &target, "/user:", username, "/pass:", password]);
    run_hidden(&mut cmd);
    cmd.status().map_err(|e| format!("保存凭据失败: {e}"))?;

    Ok(())
}
