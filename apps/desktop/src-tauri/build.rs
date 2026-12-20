fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&["begin_capture", "read_chunk", "close_capture"]),
    ))
    .expect("desktop build configuration");
}
