import { invoke } from "@tauri-apps/api/core";
import type { AppState, Connection, ImportResult } from "./types";

export async function loadState(): Promise<AppState> {
  return invoke<AppState>("get_state");
}

export async function saveState(state: AppState): Promise<void> {
  return invoke("persist_state", { state });
}

export async function connectRemote(conn: Connection): Promise<void> {
  return invoke("connect_remote", { conn });
}

export async function importText(text: string, categoryIndex: number): Promise<ImportResult> {
  return invoke<ImportResult>("import_connections", { text, categoryIndex });
}
