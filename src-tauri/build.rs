fn main() {
    let target = std::env::var("TARGET").expect("cargo build script requires TARGET");
    println!("cargo:rustc-env=TARGET_TRIPLE={target}");
    tauri_build::build()
}
