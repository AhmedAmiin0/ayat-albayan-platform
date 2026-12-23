"""Trial only: hold 54321 and 54322 with outgoing connections whose port the kernel picked."""
import socket
import subprocess
import time

RANGE = "net.ipv4.ip_local_port_range"


def port_range(value):
    subprocess.run(["sudo", "sysctl", "-qw", f"{RANGE}={value}"], check=True)


before = subprocess.check_output(["sysctl", "-n", RANGE], text=True).strip()
address = socket.gethostbyname("github.com")
held = []
for port in (54321, 54322):
    port_range(f"{port} {port}")
    try:
        held.append(socket.create_connection((address, 443), timeout=10))
    finally:
        port_range(before)
print("held", [s.getsockname()[1] for s in held], flush=True)
time.sleep(1500)
