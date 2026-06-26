import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { connectRemote, importText, loadState, saveState } from "./api";
import type { AppState, Connection } from "./types";
import { emptyConnection, formatAddress } from "./types";

function DeleteConfirmModal({
  name,
  onClose,
  onConfirm,
}: {
  name: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-confirm" onClick={(e) => e.stopPropagation()}>
        <h2>确认删除</h2>
        <p className="confirm-text">
          确定要删除连接 <strong>「{name}」</strong> 吗？此操作不可恢复。
        </p>
        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>
            取消
          </button>
          <button className="btn danger" onClick={onConfirm}>
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

function ConnectionModal({
  initial,
  onClose,
  onSave,
}: {
  initial: Connection;
  onClose: () => void;
  onSave: (conn: Connection) => void;
}) {
  const [form, setForm] = useState<Connection>({ ...initial });

  const set = (key: keyof Connection, value: string | number) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = () => {
    if (!form.name.trim() || !form.host.trim()) {
      alert("请填写名称和主机地址");
      return;
    }
    onSave({ ...form, name: form.name.trim(), host: form.host.trim() });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{initial.name ? "编辑连接" : "新增连接"}</h2>
        <label>
          名称
          <input value={form.name} onChange={(e) => set("name", e.target.value)} />
        </label>
        <label>
          主机 / IP
          <input value={form.host} onChange={(e) => set("host", e.target.value)} />
        </label>
        <label>
          端口
          <input
            type="number"
            value={form.port}
            onChange={(e) => set("port", Number(e.target.value) || 3389)}
          />
        </label>
        <label>
          用户名
          <input value={form.username} onChange={(e) => set("username", e.target.value)} />
        </label>
        <label>
          密码
          <input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} />
        </label>
        <label>
          备注
          <input value={form.remark} onChange={(e) => set("remark", e.target.value)} />
        </label>
        <div className="modal-actions">
          <button className="btn primary" onClick={submit}>
            保存
          </button>
          <button className="btn ghost" onClick={onClose}>
            取消
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [modal, setModal] = useState<{ mode: "add" | "edit"; index?: number; conn: Connection } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ index: number; name: string } | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cardRefs = useRef<Map<number, HTMLElement>>(new Map());
  const dragFromRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);

  const canDrag = !search.trim();

  useEffect(() => {
    loadState()
      .then(setState)
      .catch((e) => alert(String(e)));
  }, []);

  const categoryIndex = state?.current_category ?? 0;
  const category = state?.categories[categoryIndex];

  const filtered = useMemo(() => {
    if (!category) return [] as { index: number; conn: Connection }[];
    const q = search.trim().toLowerCase();
    return category.connections
      .map((conn, index) => ({ index, conn }))
      .filter(({ conn }) => {
        if (!q) return true;
        const hay = `${conn.name} ${conn.host} ${conn.username} ${conn.remark} ${conn.port}`.toLowerCase();
        return hay.includes(q);
      });
  }, [category, search]);

  const persist = useCallback(async (next: AppState) => {
    setState(next);
    await saveState(next);
  }, []);

  const handleConnect = async (conn: Connection) => {
    try {
      await connectRemote(conn);
    } catch (e) {
      alert(String(e));
    }
  };

  const selectCard = (index: number) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setSelected((prev) => (prev === index ? prev : index));
  };

  const onCardPointerDown = (index: number, e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest(".drag-handle")) return;
    if (e.button !== 0) return;
    selectCard(index);
  };

  const onCardDoubleClick = (index: number, conn: Connection) => {
    setSelected(index);
    void handleConnect(conn);
  };

  const saveConnection = async (conn: Connection) => {
    if (!state || !category) return;
    const next = structuredClone(state);
    const list = next.categories[categoryIndex].connections;
    if (modal?.mode === "edit" && modal.index !== undefined) {
      list[modal.index] = conn;
    } else {
      list.push(conn);
    }
    await persist(next);
    setModal(null);
  };

  const deleteConnection = async (index: number) => {
    if (!state || !category) return;
    const next = structuredClone(state);
    next.categories[categoryIndex].connections.splice(index, 1);
    setSelected(null);
    setDeleteTarget(null);
    await persist(next);
  };

  const reorderConnections = useCallback(
    async (from: number, to: number) => {
      if (!state || from === to) return;
      const next = structuredClone(state);
      const list = next.categories[categoryIndex].connections;
      const [item] = list.splice(from, 1);
      list.splice(to, 0, item);
      setSelected(to);
      await persist(next);
    },
    [state, categoryIndex, persist],
  );

  const resetDrag = useCallback(() => {
    dragFromRef.current = null;
    setDragFrom(null);
    setDropIndex(null);
  }, []);

  const findDropIndex = useCallback((clientX: number, clientY: number) => {
    for (const [index, el] of cardRefs.current.entries()) {
      const rect = el.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return index;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (dragFrom === null) return;

    const onMove = (e: PointerEvent) => {
      const over = findDropIndex(e.clientX, e.clientY);
      setDropIndex(over);
    };

    const onUp = (e: PointerEvent) => {
      const from = dragFromRef.current;
      const to = findDropIndex(e.clientX, e.clientY);
      resetDrag();
      if (from !== null && to !== null && from !== to) {
        suppressClickRef.current = true;
        void reorderConnections(from, to);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragFrom, findDropIndex, resetDrag, reorderConnections]);

  const startDrag = (index: number, e: React.PointerEvent) => {
    if (!canDrag || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    dragFromRef.current = index;
    setDragFrom(index);
    setDropIndex(index);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleImportFile = async (file: File) => {
    if (!state) return;
    const text = await file.text();
    try {
      const result = await importText(text, categoryIndex);
      const fresh = await loadState();
      setState(fresh);
      alert(`导入完成：新增 ${result.added} 条，更新 ${result.updated} 条`);
    } catch (e) {
      alert(String(e));
    }
  };

  if (!state || !category) {
    return <div className="loading">加载中…</div>;
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <h1>Windows 远程工具</h1>
          <input
            className="search"
            placeholder="搜索名称、IP、用户名…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="header-actions">
          <button className="btn primary" onClick={() => setModal({ mode: "add", conn: emptyConnection() })}>
            ＋ 新增
          </button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>
            导入
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
              e.target.value = "";
            }}
          />
        </div>
      </header>

      <div className="body">
        <aside className={`sidebar ${sidebarOpen ? "open" : "collapsed"}`}>
          <button className="sidebar-toggle" onClick={() => setSidebarOpen((v) => !v)} title="分类">
            {sidebarOpen ? "◀" : "☰"}
          </button>
          {sidebarOpen && (
            <div className="sidebar-content">
              <div className="sidebar-title">分类</div>
              {state.categories.map((cat, i) => (
                <button
                  key={cat.name + i}
                  className={`cat-btn ${i === categoryIndex ? "active" : ""}`}
                  onClick={() => {
                    void persist({ ...state, current_category: i });
                    setSelected(null);
                  }}
                >
                  {cat.name} ({cat.connections.length})
                </button>
              ))}
            </div>
          )}
        </aside>

        <main className="main">
          <div className="main-meta">
            {search
              ? `显示 ${filtered.length} / ${category.connections.length} 个连接 · 搜索时不可排序`
              : `${category.connections.length} 个连接 · 拖动卡片可调整顺序`}
          </div>

          {filtered.length === 0 ? (
            <div className="empty">暂无连接，点击「＋ 新增」或「导入」</div>
          ) : (
            <div className="card-grid">
              {filtered.map(({ index, conn }) => (
                <article
                  key={`${conn.name}-${conn.host}-${index}`}
                  ref={(el) => {
                    if (el) cardRefs.current.set(index, el);
                    else cardRefs.current.delete(index);
                  }}
                  className={`card ${selected === index ? "selected" : ""} ${dragFrom === index ? "dragging" : ""} ${dropIndex === index && dragFrom !== null && dragFrom !== index ? "drop-target" : ""}`}
                  onPointerDown={(e) => onCardPointerDown(index, e)}
                  onDoubleClick={() => onCardDoubleClick(index, conn)}
                >
                  <div className="card-head">
                    {canDrag && (
                      <span
                        className="drag-handle"
                        title="拖动排序"
                        onPointerDown={(e) => startDrag(index, e)}
                        onClick={(e) => e.stopPropagation()}
                      >
                        ⠿
                      </span>
                    )}
                    <div className="card-title">{conn.name}</div>
                  </div>
                  <div className="card-addr">{formatAddress(conn)}</div>
                  <div className="card-user">{conn.username || "—"}</div>
                  {conn.remark ? <div className="card-remark">{conn.remark}</div> : null}
                  <div className="card-actions">
                    <button
                      className="icon-btn primary"
                      title="连接"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleConnect(conn);
                      }}
                    >
                      ▶
                    </button>
                    <button
                      className="icon-btn"
                      title="编辑"
                      onClick={(e) => {
                        e.stopPropagation();
                        setModal({ mode: "edit", index, conn: { ...conn } });
                      }}
                    >
                      ✎
                    </button>
                    <button
                      className="icon-btn danger"
                      title="删除"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget({ index, name: conn.name });
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>

      {modal && (
        <ConnectionModal initial={modal.conn} onClose={() => setModal(null)} onSave={(c) => void saveConnection(c)} />
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          name={deleteTarget.name}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => void deleteConnection(deleteTarget.index)}
        />
      )}
    </div>
  );
}
