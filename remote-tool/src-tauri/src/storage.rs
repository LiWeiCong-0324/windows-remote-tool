use std::fs;
use std::path::{Path, PathBuf};

use base64::{engine::general_purpose::STANDARD, Engine as _};
use regex::Regex;
use serde_json;

use crate::models::{AppState, Category, Connection, ImportResult, ToolPaths};

pub fn app_root() -> PathBuf {
    if cfg!(debug_assertions) {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..")
    } else {
        std::env::current_exe()
            .ok()
            .and_then(|p| p.parent().map(|d| d.to_path_buf()))
            .unwrap_or_else(|| PathBuf::from("."))
    }
}

fn data_file() -> PathBuf {
    app_root().join("data").join("connections.json")
}

pub fn decode_field(value: &str) -> String {
    if value.is_empty() {
        return String::new();
    }
    STANDARD
        .decode(value)
        .ok()
        .and_then(|bytes| String::from_utf8(bytes).ok())
        .unwrap_or_else(|| value.to_string())
}

pub fn encode_field(value: &str) -> String {
    if value.is_empty() {
        return String::new();
    }
    STANDARD.encode(value.as_bytes())
}

fn default_state() -> AppState {
    AppState {
        version: 2,
        current_category: 0,
        tool_paths: ToolPaths {
            xshell: String::new(),
            xftp: String::new(),
            radmin: String::new(),
        },
        categories: vec![Category {
            name: "默认".into(),
            connections: vec![],
        }],
    }
}

pub fn load_state() -> Result<AppState, String> {
    let path = data_file();
    if !path.exists() {
        return Ok(default_state());
    }

    let text = fs::read_to_string(&path).map_err(|e| format!("读取数据失败: {e}"))?;
    let mut state: AppState = serde_json::from_str(&text).map_err(|e| format!("解析数据失败: {e}"))?;

    if state.categories.is_empty() {
        state.categories.push(Category {
            name: "默认".into(),
            connections: vec![],
        });
    }

    Ok(state)
}

pub fn save_state(state: &AppState) -> Result<(), String> {
    let path = data_file();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建数据目录失败: {e}"))?;
    }

    let text = serde_json::to_string_pretty(state).map_err(|e| format!("序列化失败: {e}"))?;
    fs::write(&path, text).map_err(|e| format!("保存数据失败: {e}"))?;
    Ok(())
}

pub fn import_from_text(state: &mut AppState, text: &str, category_index: usize) -> Result<ImportResult, String> {
    if category_index >= state.categories.len() {
        return Err("分类不存在".into());
    }

    let re = Regex::new(r"\s{2,}|\t+").unwrap();
    let mut added = 0usize;
    let mut updated = 0usize;

    let category = &mut state.categories[category_index];
    let mut name_to_index: std::collections::HashMap<String, usize> = category
        .connections
        .iter()
        .enumerate()
        .map(|(i, c)| (c.name.clone(), i))
        .collect();

    for line in text.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }

        let mut parts: Vec<&str> = re.split(line).filter(|p| !p.is_empty()).collect();
        if parts.len() < 5 {
            parts = line.split_whitespace().collect();
        }
        if parts.len() < 5 {
            continue;
        }

        let port: u16 = parts[2].parse().map_err(|_| format!("端口无效: {}", parts[2]))?;
        let conn = Connection {
            name: parts[0].trim().to_string(),
            host: parts[1].trim().to_string(),
            port,
            username: parts[3].trim().to_string(),
            password: parts[4].trim().to_string(),
            conn_type: "rdp".into(),
            remark: String::new(),
        };

        if let Some(&idx) = name_to_index.get(&conn.name) {
            category.connections[idx] = conn;
            updated += 1;
        } else {
            name_to_index.insert(conn.name.clone(), category.connections.len());
            category.connections.push(conn);
            added += 1;
        }
    }

    Ok(ImportResult { added, updated })
}

#[allow(dead_code)]
fn ensure_parent(path: &Path) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建目录失败: {e}"))?;
    }
    Ok(())
}
