//! Smooth AI, 2027-01-01. Open only the bundled application next to the portable shell.
use std::io;
use std::process::{Command, Stdio};

pub fn open() -> io::Result<()> {
    let exe = std::env::current_exe()?;
    let here = exe.parent().ok_or(io::ErrorKind::NotFound)?;
    let packaged = here.join("Smoothfy.exe");
    let mut command = if packaged.is_file() && here.join("resources/app/package.json").is_file() {
        Command::new(packaged)
    } else {
        let island = here.join("island");
        if !island.join("package.json").is_file() {
            return Err(io::ErrorKind::NotFound.into());
        }
        let mut dev = Command::new(here.join("runtime").join("electron.exe"));
        dev.arg(island);
        dev
    };
    command
        .current_dir(here)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()?;
    Ok(())
}
