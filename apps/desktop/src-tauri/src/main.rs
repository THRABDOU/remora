#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod capture;
use capture::Inbox;
use std::sync::Mutex;
use tauri::{ipc::Response, State};
#[cfg(target_os = "macos")]
use tauri::{Emitter, Manager};

type Queue = Mutex<Inbox>;

#[tauri::command]
async fn begin_capture(
    queue: State<'_, Queue>,
) -> Result<Option<(u32, String, u64)>, &'static str> {
    queue
        .lock()
        .map_err(|_| "Capture processing failed")?
        .begin()
}

#[tauri::command]
async fn read_chunk(queue: State<'_, Queue>, id: u32) -> Result<Response, &'static str> {
    queue
        .lock()
        .map_err(|_| "Capture processing failed")?
        .read(id)
        .map(Response::new)
}

#[tauri::command]
fn close_capture(queue: State<'_, Queue>, id: u32) {
    if let Ok(mut state) = queue.lock() {
        state.close(id)
    }
}

fn main() {
    let mut inbox = Inbox::default();
    #[cfg(not(target_os = "macos"))]
    {
        inbox.pending = std::env::args_os().nth(1).map(Into::into);
    }
    let app = tauri::Builder::default()
        .manage(Mutex::new(inbox))
        .setup(|app| {
            let window =
                tauri::WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?;
            // Allow isolated WebView2 profiles for local tests without touching the user's app data.
            #[cfg(all(windows, debug_assertions))]
            let window = match std::env::var_os("WEBVIEW2_USER_DATA_FOLDER") {
                Some(dir) => window.data_directory(dir.into()),
                None => window,
            };
            window
                .on_navigation(|url| {
                    matches!(
                        (url.scheme(), url.host_str()),
                        ("tauri", Some("localhost")) | ("http" | "https", Some("tauri.localhost"))
                    )
                })
                .build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            begin_capture,
            read_chunk,
            close_capture
        ])
        .build(tauri::generate_context!())
        .expect("Could not start REMORA");
    app.run(|_handle, _event| {
        #[cfg(target_os = "macos")]
        if let tauri::RunEvent::Opened { urls, .. } = _event {
            if let Some(path) = urls.into_iter().find_map(|url| url.to_file_path().ok()) {
                if let Ok(mut queue) = _handle.state::<Queue>().lock() {
                    queue.pending = Some(path);
                }
                let _ = _handle.emit_to("main", "capture-ready", ());
            }
        }
    });
}
