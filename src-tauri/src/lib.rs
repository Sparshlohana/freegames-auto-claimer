mod epic;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            epic::scan_games,
            epic::connect_epic,
            epic::validate_session,
            epic::disconnect_epic,
            epic::claim_game,
            epic::claim_all_games,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
