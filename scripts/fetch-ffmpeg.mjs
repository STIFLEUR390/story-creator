#!/usr/bin/env bun
// Downloads static ffmpeg/ffprobe sidecars for the current (or target) Rust triple
// into src-tauri/binaries/. Binaries are gitignored; run before `tauri dev/build`.
import { spawnSync } from "node:child_process"
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  statSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const root = resolve(import.meta.dir, "..")
const binariesDir = join(root, "src-tauri", "binaries")
const force = process.argv.includes("--force")
const requestedTarget = process.argv
  .find((arg) => arg.startsWith("--target="))
  ?.slice(9)

function hostTriple() {
  const rustc = spawnSync("rustc", ["-vV"], { encoding: "utf8" })
  if (rustc.status !== 0)
    throw new Error("rustc is required to detect the target triple")
  return rustc.stdout.match(/^host: (.+)$/m)?.[1]?.trim()
}

const target = requestedTarget || process.env.TAURI_TARGET || hostTriple()
if (!target) throw new Error("Unable to determine Rust target triple")

const outputFfmpeg = join(
  binariesDir,
  `ffmpeg-${target}${process.platform === "win32" ? ".exe" : ""}`
)
const outputFfprobe = join(
  binariesDir,
  `ffprobe-${target}${process.platform === "win32" ? ".exe" : ""}`
)
if (!force && existsSync(outputFfmpeg) && existsSync(outputFfprobe)) {
  console.log(`Sidecars already present for ${target}`)
  process.exit(0)
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options })
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} exited with ${result.status}`)
  }
}

async function download(url, destination) {
  console.log(`Downloading ${url}`)
  const response = await fetch(url, { redirect: "follow" })
  if (!response.ok)
    throw new Error(`Download failed (${response.status}): ${url}`)
  const data = await response.arrayBuffer()
  await Bun.write(destination, data)
}

function findFile(dir, fileName) {
  const stack = [dir]
  while (stack.length) {
    const current = stack.pop()
    const result = spawnSync(
      "find",
      [current, "-type", "f", "-name", fileName],
      { encoding: "utf8" }
    )
    if (result.status === 0) {
      const matches = result.stdout.split("\n").filter(Boolean)
      if (matches.length) return matches[0]
    }
    break
  }
  throw new Error(`Could not find ${fileName} in archive`)
}

function extractTarXz(archive, dest) {
  run("tar", ["-xf", archive, "-C", dest])
}

function extractZip(archive, dest) {
  if (process.platform === "win32") {
    run("powershell", [
      "-NoProfile",
      "-Command",
      `Expand-Archive -LiteralPath '${archive.replace(/'/g, "''")}' -DestinationPath '${dest.replace(/'/g, "''")}' -Force`,
    ])
  } else {
    run("unzip", ["-q", "-o", archive, "-d", dest])
  }
}

function install(source, destination) {
  mkdirSync(binariesDir, { recursive: true })
  const bytes = statSync(source)
  if (bytes.size < 1024 * 1024)
    throw new Error(`Downloaded binary looks too small: ${source}`)
  run("cp", [source, destination])
  if (process.platform !== "win32") chmodSync(destination, 0o755)
  console.log(
    `Installed ${destination} (${Math.round(bytes.size / 1024 / 1024)} MB)`
  )
}

const workdir = mkdtempSync(join(tmpdir(), "story-creator-ffmpeg-"))

async function fetchBtbN(targetTriple) {
  const base = "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest"
  const isLinux = targetTriple.includes("linux")
  const isWindows = targetTriple.includes("windows")
  const isArm = targetTriple.startsWith("aarch64")
  if (!isLinux && !isWindows)
    throw new Error(`Unsupported BtbN target: ${targetTriple}`)
  const platform = isLinux ? "linux" : "win"
  const arch = isArm ? "arm64" : "64"
  const ext = isLinux ? "tar.xz" : "zip"
  const asset = `ffmpeg-n9.1-latest-${platform}${arch}-gpl-9.1.${ext}`
  const archive = join(workdir, asset)
  await download(`${base}/${asset}`, archive)
  const extracted = join(workdir, "extracted")
  mkdirSync(extracted, { recursive: true })
  if (isLinux) extractTarXz(archive, extracted)
  else extractZip(archive, extracted)
  const binName = isWindows ? ".exe" : ""
  install(findFile(extracted, `ffmpeg${binName}`), outputFfmpeg)
  install(findFile(extracted, `ffprobe${binName}`), outputFfprobe)
}

async function fetchAppleX64() {
  for (const [tool, url] of [
    ["ffmpeg", "https://evermeet.cx/ffmpeg/getrelease/zip"],
    ["ffprobe", "https://evermeet.cx/ffprobe/getrelease/zip"],
  ]) {
    const archive = join(workdir, `${tool}.zip`)
    await download(url, archive)
    const extracted = join(workdir, tool)
    mkdirSync(extracted, { recursive: true })
    extractZip(archive, extracted)
    install(
      findFile(extracted, tool),
      tool === "ffmpeg" ? outputFfmpeg : outputFfprobe
    )
  }
}

async function fetchAppleArm64() {
  for (const [tool, url] of [
    ["ffmpeg", "https://www.osxexperts.net/ffmpeg8arm.zip"],
    ["ffprobe", "https://www.osxexperts.net/ffprobe8arm.zip"],
  ]) {
    const archive = join(workdir, `${tool}.zip`)
    await download(url, archive)
    const extracted = join(workdir, tool)
    mkdirSync(extracted, { recursive: true })
    extractZip(archive, extracted)
    install(
      findFile(extracted, tool),
      tool === "ffmpeg" ? outputFfmpeg : outputFfprobe
    )
  }
}

try {
  if (target.includes("apple-darwin")) {
    if (target.startsWith("aarch64")) await fetchAppleArm64()
    else await fetchAppleX64()
  } else {
    await fetchBtbN(target)
  }
} finally {
  rmSync(workdir, { recursive: true, force: true })
}
