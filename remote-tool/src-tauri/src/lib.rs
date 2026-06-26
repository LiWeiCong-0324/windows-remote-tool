mod models;
mod rdp;
mod storage;

use models::{AppState, Connection, ImportResult};
use storage::{decode_field, encode_field, import_from_text, load_state, save_state};

#[tauri::command]
fn get_state() -> Result<AppState, String> {
    let mut state = load_state()?;
    for category in &mut state.categories {
        for conn in &mut category.connections {
            conn.username = decode_field(&conn.username);
            conn.password = decode_field(&conn.password);
        }
    }
    Ok(state)
}

#[tauri::command]
fn persist_state(state: AppState) -> Result<(), String> {
    let mut to_save = state;
    for category in &mut to_save.categories {
        for conn in &mut category.connections {
            conn.username = encode_field(&conn.username);
            conn.password = encode_field(&conn.password);
        }
    }
    save_state(&to_save)
}

#[tauri::command]
fn connect_remote(conn: Connection) -> Result<(), String> {
    match conn.conn_type.as_str() {
        "rdp" => rdp::connect_rdp(&conn),
        other => Err(format!("暂不支持的连接类型: {other}")),
    }
}

#[tauri::command]
fn import_connections(text: String, category_index: usize) -> Result<ImportResult, String> {
    let mut state = load_state()?;
    for category in &mut state.categories {
        for conn in &mut category.connections {
            conn.username = decode_field(&conn.username);
            conn.password = decode_field(&conn.password);
        }
    }
    let result = import_from_text(&mut state, &text, category_index)?;
    for category in &mut state.categories {
        for conn in &mut category.connections {
            conn.username = encode_field(&conn.username);
            conn.password = encode_field(&conn.password);
        }
    }
    save_state(&state)?;
    Ok(result)
}

pub fn cli_import_file(path: &std::path::Path, category_index: usize) -> Result<ImportResult, String> {
    let text = std::fs::read_to_string(path).map_err(|e| format!("读取文件失败: {e}"))?;
    let mut state = load_state()?;
    for category in &mut state.categories {
        for conn in &mut category.connections {
            conn.username = decode_field(&conn.username);
            conn.password = decode_field(&conn.password);
        }
    }
    let result = import_from_text(&mut state, &text, category_index)?;
    for category in &mut state.categories {
        for conn in &mut category.connections {
            conn.username = encode_field(&conn.username);
            conn.password = encode_field(&conn.password);
        }
    }
    save_state(&state)?;
    Ok(result)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_state,
            persist_state,
            connect_remote,
            import_connections
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
