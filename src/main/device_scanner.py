import ctypes
import json
import os
import platform
import string


def windows_drives():
    kernel32 = ctypes.windll.kernel32
    drive_mask = kernel32.GetLogicalDrives()
    get_drive_type = kernel32.GetDriveTypeW
    get_volume_info = kernel32.GetVolumeInformationW
    system_drive = os.environ.get("SystemDrive", "C:").upper()
    devices = []

    for index, letter in enumerate(string.ascii_uppercase):
        if not drive_mask & (1 << index):
            continue
        root = f"{letter}:\\"
        if root[:2].upper() == system_drive:
            continue
        drive_type = get_drive_type(ctypes.c_wchar_p(root))
        if drive_type not in (2, 3):
            continue

        label = ctypes.create_unicode_buffer(261)
        filesystem = ctypes.create_unicode_buffer(261)
        serial = ctypes.c_ulong()
        max_component = ctypes.c_ulong()
        flags = ctypes.c_ulong()
        get_volume_info(
            ctypes.c_wchar_p(root), label, len(label), ctypes.byref(serial),
            ctypes.byref(max_component), ctypes.byref(flags), filesystem,
            len(filesystem),
        )
        devices.append({"path": root, "name": label.value.strip() or f"{letter}: Drive", "removable": drive_type == 2})
    return devices


def mounted_devices():
    system = platform.system()
    if system == "Windows":
        return windows_drives()

    if system == "Darwin":
        base = "/Volumes"
        excluded = {"Macintosh HD", "Macintosh HD - Data"}
        try:
            return [
                {"path": os.path.join(base, name), "name": name, "removable": True}
                for name in os.listdir(base)
                if name not in excluded and os.path.isdir(os.path.join(base, name))
            ]
        except OSError:
            return []

    devices = {}
    try:
        with open("/proc/self/mounts", "r", encoding="utf-8") as mounts:
            for line in mounts:
                fields = line.split()
                if len(fields) < 2:
                    continue
                mount_path = fields[1].replace("\\040", " ")
                if not mount_path.startswith(("/media/", "/mnt/", "/run/media/")):
                    continue
                devices[mount_path] = {
                    "path": mount_path,
                    "name": os.path.basename(mount_path) or mount_path,
                    "removable": True,
                }
    except OSError:
        return []
    return list(devices.values())


print(json.dumps(mounted_devices()))
