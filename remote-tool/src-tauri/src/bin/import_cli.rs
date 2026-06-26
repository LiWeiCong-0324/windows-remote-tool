use std::env;
use std::path::PathBuf;
use std::process;

fn main() {
    let path = env::args()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            eprintln!("用法: import-cli <txt文件路径> [分类索引，默认 0]");
            process::exit(1);
        });
    let category_index = env::args()
        .nth(2)
        .and_then(|s| s.parse().ok())
        .unwrap_or(0);

    match remote_tool_lib::cli_import_file(&path, category_index) {
        Ok(result) => {
            println!(
                "导入完成: 新增 {} 条，更新 {} 条",
                result.added, result.updated
            );
        }
        Err(err) => {
            eprintln!("{err}");
            process::exit(1);
        }
    }
}
