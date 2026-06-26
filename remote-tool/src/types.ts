export interface Connection {
  name: string;
  host: string;
  port: number;
  username: string;
  password: string;
  conn_type: string;
  remark: string;
}

export interface Category {
  name: string;
  connections: Connection[];
}

export interface AppState {
  version: number;
  current_category: number;
  tool_paths: {
    xshell: string;
    xftp: string;
    radmin: string;
  };
  categories: Category[];
}

export interface ImportResult {
  added: number;
  updated: number;
}

export function formatAddress(conn: Connection): string {
  const port = conn.port || 3389;
  return port === 3389 ? conn.host : `${conn.host}:${port}`;
}

export function emptyConnection(): Connection {
  return {
    name: "",
    host: "",
    port: 3389,
    username: "",
    password: "",
    conn_type: "rdp",
    remark: "",
  };
}
