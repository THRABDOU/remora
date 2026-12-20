use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};

pub const MAX_BYTES: u64 = 100 * 1024 * 1024;
const CHUNK: u64 = 1024 * 1024;
const INVALID: &str = "Unsupported capture format";
const UNREADABLE: &str = "Capture processing failed";

#[derive(Default)]
pub struct Inbox {
    pub pending: Option<PathBuf>,
    next_id: u32,
    reading: Option<(u32, File, u64)>,
}

fn validate(path: &Path) -> Result<(), &'static str> {
    #[cfg(windows)]
    if !matches!(path.components().next(), Some(std::path::Component::Prefix(p)) if matches!(p.kind(), std::path::Prefix::Disk(_)))
    {
        return Err(INVALID);
    }
    if !path.is_absolute()
        || !path
            .extension()
            .and_then(|e| e.to_str())
            .is_some_and(|s| s.eq_ignore_ascii_case("pcap") || s.eq_ignore_ascii_case("pcapng"))
    {
        return Err(INVALID);
    }
    if !fs::symlink_metadata(path)
        .map_err(|_| UNREADABLE)?
        .is_file()
    {
        return Err(INVALID);
    }
    Ok(())
}

impl Inbox {
    // Only the native launch handler can supply paths. IPC clients receive a
    // basename, byte count and opaque transfer id, never a filesystem API.
    pub fn begin(&mut self) -> Result<Option<(u32, String, u64)>, &'static str> {
        let Some(path) = self.pending.take() else {
            return Ok(None);
        };
        self.reading = None;
        validate(&path)?;
        let file = File::open(&path).map_err(|_| UNREADABLE)?;
        let info = file.metadata().map_err(|_| UNREADABLE)?;
        if !info.is_file() {
            return Err(INVALID);
        }
        if info.len() > MAX_BYTES {
            return Err("Capture exceeds the 100 MiB input limit");
        }
        if info.len() == 0 {
            return Err(INVALID);
        }
        self.next_id = self.next_id.wrapping_add(1);
        self.reading = Some((self.next_id, file, info.len()));
        let name = path
            .file_name()
            .ok_or(INVALID)?
            .to_string_lossy()
            .into_owned();
        Ok(Some((self.next_id, name, info.len())))
    }

    pub fn read(&mut self, id: u32) -> Result<Vec<u8>, &'static str> {
        let Some((active, file, left)) = self.reading.as_mut() else {
            return Err(UNREADABLE);
        };
        if *active != id {
            return Err(UNREADABLE);
        }
        let mut chunk = vec![0; CHUNK.min(*left) as usize];
        if file.read_exact(&mut chunk).is_err() {
            self.reading = None;
            return Err("Short read");
        }
        *left -= chunk.len() as u64;
        if *left == 0 {
            self.reading = None;
        }
        Ok(chunk)
    }

    pub fn close(&mut self, id: u32) {
        if self.reading.as_ref().is_some_and(|r| r.0 == id) {
            self.reading = None;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn file_transfer_is_bounded_and_one_shot() {
        let dir = std::env::temp_dir().join(format!("remora-test-{}", std::process::id()));
        fs::create_dir(&dir).unwrap();
        let path = dir.join("test file.PCAPNG");
        fs::write(&path, vec![7; (CHUNK + 1) as usize]).unwrap();
        let mut state = Inbox {
            pending: Some(path.clone()),
            ..Default::default()
        };
        let (id, name, size) = state.begin().unwrap().unwrap();
        assert_eq!(name, "test file.PCAPNG");
        assert_eq!(size, CHUNK + 1);
        assert!(state.begin().unwrap().is_none());
        assert!(state.read(id + 1).is_err());
        assert_eq!(state.read(id).unwrap().len(), CHUNK as usize);
        assert_eq!(state.read(id).unwrap(), [7]);
        assert!(state.read(id).is_err());
        state.pending = Some(path.clone());
        let next = state.begin().unwrap().unwrap().0;
        state.close(id);
        assert!(state.read(next).is_ok());
        state.close(next);
        assert!(state.read(next).is_err());
        File::create(&path).unwrap().set_len(MAX_BYTES + 1).unwrap();
        state.pending = Some(path.clone());
        assert!(state.begin().is_err());
        fs::remove_file(path).unwrap();
        fs::remove_dir(dir).unwrap();
    }
    #[test]
    fn reject_unrelated_and_relative_paths() {
        assert!(validate(Path::new("capture.pcap")).is_err());
        assert!(validate(&std::env::current_exe().unwrap()).is_err());
    }
}
