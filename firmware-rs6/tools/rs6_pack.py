#!/usr/bin/env python3
"""ATK RS6 Firmware Header/Footer Packer & Verifier.

Matches the verified binary layout:
  0x00..0x03: App VID/PID (big-endian u16+u16: 0x373B, 0x109C)
  0x04..0x07: Boot VID/PID (big-endian u16+u16: 0x373B, 0x2043)
  0x08..0x0B: Version bytes (e.g. 02 02 00 01)
  0x10..0x18: Magic AF BE 5A 5A A5 A5 4D 50 48 ("MPH")
  0x1A..0x1D: Payload length (little-endian u32)
  0x6A..end-4: RISC-V ILM payload
  end-4..end: 4-byte CRC32/trailer
"""
import argparse
import pathlib
import struct
import zlib

HEADER_SIZE = 0x6A
MAGIC_TAIL = bytes.fromhex("afbe5a5aa5a54d5048")


def pack_firmware(payload: bytes, vid: int = 0x373B, pid: int = 0x109C,
                  boot_vid: int = 0x373B, boot_pid: int = 0x2043,
                  version: tuple[int, int, int, int] = (2, 2, 0, 1)) -> bytes:
    hdr = bytearray(HEADER_SIZE)
    struct.pack_into(">HH", hdr, 0x00, vid, pid)
    struct.pack_into(">HH", hdr, 0x04, boot_vid, boot_pid)
    hdr[0x08:0x0C] = bytes(version)
    hdr[0x10:0x19] = MAGIC_TAIL
    struct.pack_into("<I", hdr, 0x1A, len(payload))
    crc = zlib.crc32(payload) & 0xFFFFFFFF
    return bytes(hdr) + payload + struct.pack("<I", crc)


def inspect_firmware(data: bytes) -> dict:
    if len(data) < HEADER_SIZE + 4:
        raise ValueError(f"Image too small: {len(data)} bytes")
    vid, pid = struct.unpack_from(">HH", data, 0x00)
    bvid, bpid = struct.unpack_from(">HH", data, 0x04)
    ver = tuple(data[0x08:0x0C])
    magic_ok = data[0x10:0x19] == MAGIC_TAIL
    payload_len = struct.unpack_from("<I", data, 0x1A)[0]
    return {
        "vid": f"0x{vid:04X}",
        "pid": f"0x{pid:04X}",
        "boot_vid": f"0x{bvid:04X}",
        "boot_pid": f"0x{bpid:04X}",
        "version": ".".join(map(str, ver)),
        "magic_ok": magic_ok,
        "payload_len": payload_len,
        "total_len": len(data),
        "layout_exact": (HEADER_SIZE + payload_len + 4) == len(data),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="RS6 firmware header packer & inspector")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p_ins = sub.add_parser("inspect")
    p_ins.add_argument("bin_path", type=pathlib.Path)
    p_pk = sub.add_parser("pack")
    p_pk.add_argument("raw_bin", type=pathlib.Path)
    p_pk.add_argument("out_bin", type=pathlib.Path)
    args = ap.parse_args()

    if args.cmd == "inspect":
        info = inspect_firmware(args.bin_path.read_bytes())
        for k, v in info.items():
            print(f"{k}: {v}")
        return 0 if info["magic_ok"] and info["layout_exact"] else 1

    packed = pack_firmware(args.raw_bin.read_bytes())
    args.out_bin.write_bytes(packed)
    print(f"Packed {len(packed)} bytes -> {args.out_bin}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
