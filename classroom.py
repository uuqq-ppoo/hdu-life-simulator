#!/usr/bin/env python3
"""Optional local classroom relay for HDU Campus. No third-party Python packages."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import ipaddress
import json
import mimetypes
import re
import secrets
import socket
import subprocess
import sys
import threading
import time
import webbrowser

ROOT = Path(__file__).resolve().parent
FILES = {"app.js", "data.js", "three.min.js", "campus.js", "wardrobe.js", "parkour.js",
         "style.css", "plane.svg", "play.svg", "spring.m4a", "title.ttf", "rooms.js", "room-libs.js"}
PATH = "/" + secrets.token_urlsafe(18) + "/"
OWNER = secrets.token_urlsafe(30)
ROOM = {"code": "", "last": 0, "clients": {}, "frames": {}}
LOCK = threading.Lock()


def address():
    candidates = []
    if sys.platform == "darwin":
        for interface in ("en0", "en1"):
            local = subprocess.run(["/usr/sbin/ipconfig", "getifaddr", interface],
                                   capture_output=True, text=True)
            if local.returncode == 0:
                candidates.append(local.stdout.strip())
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("192.168.1.1", 9))
            candidates.append(sock.getsockname()[0])
    except OSError:
        pass
    try:
        candidates.extend(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:
        pass
    for ip in candidates:
        if local_address(ip):
            return ip
    raise SystemExit("未找到局域网地址。请连接 Wi-Fi，或用 --ip 指定电脑的局域网 IPv4 地址。")


def local_address(ip):
    addr = ipaddress.IPv4Address(ip)
    return any(addr in ipaddress.ip_network(n) for n in
               ("192.168.0.0/16", "10.0.0.0/8", "172.16.0.0/12", "169.254.0.0/16"))


def exchange(packet, owner):
    key, code = packet.get("key"), packet.get("code")
    if not isinstance(key, str) or not isinstance(code, str) or not re.fullmatch("[2-9A-HJ-NP-Z]{8}", code):
        raise ValueError
    data = packet.get("data")
    now = time.monotonic()
    clients = ROOM["clients"]
    for cid in list(clients):
        if now - clients[cid][0] > 12:
            del clients[cid]
    if owner and key == OWNER:
        if packet.get("bye"):
            if ROOM["code"] == code:
                ROOM.update(code="", last=0, frames={})
                clients.clear()
            return None
        if not isinstance(data, dict):
            raise ValueError
        if code != ROOM["code"]:
            clients.clear()
        ROOM.update(code=code, last=now, frames=data)
        # Send a given input only once so missing devices expire on the host.
        changes = {k: item[1] for k, item in clients.items()}
        for item in clients.values():
            item[1] = None
        return changes
    if (not re.fullmatch("[2-9A-HJ-NP-Z]{24}", key) or
            code != ROOM["code"] or now-ROOM["last"] > 12):
        raise ValueError
    if packet.get("bye"):
        clients.pop(key, None)
        return None
    if (key not in clients and len(clients) >= 23) or not isinstance(data, dict):
        raise ValueError
    clients[key] = [now, data]
    return ROOM["frames"].get(key)


class Relay(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def owner(self):
        return self.client_address[0] == "127.0.0.1" and self.headers.get("Host") == self.server.local

    def allowed(self):
        return self.owner() or self.headers.get("Host") == self.server.lan

    def reply(self, body, kind):
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if not self.allowed() or not path.startswith(PATH):
            return self.send_error(404)
        name = path[len(PATH):]
        if name == "":
            meta = '<meta name="campus-room" content="http://' + self.server.lan + PATH + '">'
            if self.owner():
                meta += '<meta name="campus-owner" content="' + OWNER + '">'
            page = self.server.page.replace("<head>", "<head>" + meta, 1)
            return self.reply(page.encode(), "text/html; charset=utf-8")
        if name not in FILES or not (ROOT / name).is_file():
            return self.send_error(404)
        kind = "application/javascript" if name.endswith(".js") else mimetypes.guess_type(name)[0]
        self.reply((ROOT / name).read_bytes(), kind or "application/octet-stream")

    def do_POST(self):
        if (not self.allowed() or self.path != PATH+"sync" or
                self.headers.get("Origin") != "http://"+self.headers["Host"] or
                self.headers.get_content_type() != "application/json"):
            return self.send_error(403)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= (524288 if self.owner() else 2048):
                raise ValueError
            packet = json.loads(self.rfile.read(length))
            if not isinstance(packet, dict):
                raise ValueError
            with LOCK:
                response = exchange(packet, self.owner())
            body = json.dumps(response, separators=(",", ":"), allow_nan=False).encode()
        except (ValueError, RecursionError):
            return self.send_error(400)
        self.reply(body, "application/json")


class Classroom(ThreadingHTTPServer):
    request_queue_size = 64

    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(18)
        conn.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        return conn, addr

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (OSError, TimeoutError)):
            super().handle_error(request, client_address)


def main():
    args = argparse.ArgumentParser(description="杭电漫游 · 同一 Wi-Fi 联机")
    args.add_argument("--ip", help="电脑的局域网 IPv4 地址")
    args.add_argument("--no-browser", action="store_true")
    options = args.parse_args()
    ip = options.ip or address()
    if not local_address(ip):
        raise SystemExit("请选择局域网 IPv4 地址。")
    source = ROOT / "index.html"
    if not source.exists():
        source = ROOT / "杭电漫游.html"
    page = source.read_text(encoding="utf8")
    with Classroom(("127.0.0.1", 0), Relay) as local:
        port = local.server_port
        with Classroom((ip, port), Relay) as guests:
            for http in (local, guests):
                http.page = page
                http.local = f"127.0.0.1:{port}"
                http.lan = f"{ip}:{port}"
            url = "http://" + local.local + PATH
            print("杭电漫游 · 课堂联机\n电脑打开", url, flush=True)
            print("手机连接同一个 Wi-Fi 后扫房间二维码。请保持窗口开启，按 Ctrl+C 结束。", flush=True)
            threading.Thread(target=guests.serve_forever, daemon=True).start()
            if not options.no_browser:
                webbrowser.open(url)
            try:
                local.serve_forever()
            except KeyboardInterrupt:
                guests.shutdown()


if __name__ == "__main__":
    main()
