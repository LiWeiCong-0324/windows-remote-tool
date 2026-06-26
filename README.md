# Windows 远程工具

轻量级 Windows 远程桌面（RDP）连接管理器。支持卡片式管理、分类、搜索、拖动排序、TXT 批量导入，一键调用系统自带的 `mstsc` 连接。

## 功能

- 卡片式连接列表，支持搜索、分类
- 双击连接，自动写入 Windows 凭据并启动远程桌面
- 支持非 3389 端口（`cmdkey` 使用 `TERMSRV/主机`，`mstsc` 使用 `主机:端口`）
- TXT 批量导入 / 界面导入
- 拖动排序，自动保存
- 删除二次确认

## 技术栈

- [Tauri 2](https://tauri.app/) + Rust
- React + TypeScript + Vite

## 快速开始

### 使用发布版（无需开发环境）

1. 从 [Releases](https://github.com/LiWeiCong-0324/windows-remote-tool/releases) 下载 `windows远程工具.exe`
2. 首次运行前，复制示例数据文件：

   ```text
   copy data\connections.example.json data\connections.json
   ```

3. 双击 `windows远程工具.exe` 运行

### 从源码构建

环境要求：Node.js 18+、Rust、Windows SDK（WebView2 运行时）

```bat
cd remote-tool
npm install
npm run tauri:build
```

构建完成后，可执行文件位于 `remote-tool\src-tauri\target\release\remote-tool.exe`，根目录 `build.bat` 会将其复制为 `windows远程工具.exe`。

开发模式：

```bat
开发运行.bat
```

## 数据文件

| 文件 | 说明 |
|------|------|
| `data/connections.json` | 连接数据（**本地私有，勿提交 Git**） |
| `data/connections.example.json` | 示例结构 |
| `config.ini` | 可选，旧版工具路径配置 |

用户名、密码以 Base64 存储于 JSON，仅用于本地持久化，**不是加密**。

## TXT 导入格式

每行一条连接，字段以空格或 Tab 分隔：

```text
名称  IP  端口  用户名  密码
```

示例见 `import.example.txt`。可通过软件内「导入」按钮，或运行：

```bat
import-cli.exe your-list.txt
```

## 项目结构

```text
windows-remote-tool/
├── windows远程工具.exe      # 构建产物（Git 忽略）
├── import-cli.exe           # 命令行导入工具（Git 忽略）
├── build.bat                # 一键构建
├── 开发运行.bat
├── 导入.bat
├── data/
│   └── connections.example.json
└── remote-tool/             # Tauri 源码
    ├── src/                 # React 前端
    └── src-tauri/           # Rust 后端
```

## 仓库地址

https://github.com/LiWeiCong-0324/windows-remote-tool

## 开源协议

[MIT License](./LICENSE)

## 安全提示

- 请勿将 `data/connections.json` 或含真实密码的 txt 文件提交到公开仓库
- 本工具在本地调用 Windows `cmdkey` 保存 RDP 凭据，请仅在可信环境使用
