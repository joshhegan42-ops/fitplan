#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
减脂期饮食指南 — 本地服务器
一键启动：双击本文件 或 命令行运行 python server.py
浏览器打开 http://localhost:8080 即可使用，反馈自动保存到 用户反馈/ 目录
"""

import http.server
import json
import os
import sys
import urllib.parse
from datetime import datetime

# Force UTF-8 output on Windows (GBK terminals can't print emoji)
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

PORT = 8080
ROOT = os.path.dirname(os.path.abspath(__file__))
FEEDBACK_DIR = os.path.join(ROOT, '用户反馈')

# Ensure feedback directory exists
os.makedirs(FEEDBACK_DIR, exist_ok=True)


class FeedbackHandler(http.server.SimpleHTTPRequestHandler):
    """Serves static files from ROOT; handles POST /api/feedback for saving feedback."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    # ── CORS & helpers ──────────────────────────────────────────────
    def _send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self):
        length = int(self.headers.get('Content-Length', 0))
        return self.rfile.read(length).decode('utf-8') if length else ''

    # ── Routing ─────────────────────────────────────────────────────
    def do_OPTIONS(self):
        """Preflight for CORS."""
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/api/feedback':
            try:
                data = json.loads(self._read_body())
                filepath = self._save_feedback(data)
                self._send_json({'ok': True, 'file': os.path.basename(filepath)})
            except Exception as exc:
                self._send_json({'ok': False, 'error': str(exc)}, 400)
        else:
            self._send_json({'ok': False, 'error': 'not found'}, 404)

    # ── Save feedback ───────────────────────────────────────────────
    def _save_feedback(self, data):
        now = datetime.now()
        timestamp = now.strftime('%Y-%m-%d %H:%M:%S')
        date_compact = now.strftime('%Y-%m-%d-%H-%M-%S')

        user_name = (data.get('userName') or '匿名用户').strip()
        user_phone = (data.get('userPhone') or '未填写').strip()
        rating = int(data.get('rating', 0))
        fb_type = data.get('type', 'general')
        message = data.get('message', '').strip()

        type_labels = {
            'general': '使用体验', 'feature': '功能建议',
            'bug': '问题报告', 'praise': '好评鼓励'
        }

        content = (
            '═══════════════════════════════════\n'
            '  减脂期饮食指南 — 用户反馈\n'
            '═══════════════════════════════════\n'
            '\n'
            '【用户信息】\n'
            f'  姓名：{user_name}\n'
            f'  手机：{user_phone}\n'
            '\n'
            '【反馈时间】\n'
            f'  {timestamp}\n'
            '\n'
            '【评分】\n'
            f'  {"⭐" * rating} ({rating}/5)\n'
            '\n'
            '【类型】\n'
            f'  {type_labels.get(fb_type, fb_type)}\n'
            '\n'
            '【反馈内容】\n'
            f'  {message}\n'
            '\n'
            '═══════════════════════════════════\n'
            f'  提交时间：{timestamp}\n'
            '═══════════════════════════════════\n'
        )

        safe_name = user_name.replace('/', '_').replace('\\', '_').replace(':', '_')
        filename = f'反馈_{safe_name}_{date_compact}.txt'
        filepath = os.path.join(FEEDBACK_DIR, filename)

        with open(filepath, 'w', encoding='utf-8-sig') as f:
            f.write(content)

        print(f'[反馈已保存] {filename}')
        print(f'  用户: {user_name}  |  评分: {rating}/5  |  类型: {type_labels.get(fb_type, fb_type)}')
        return filepath

    def log_message(self, fmt, *args):
        """Suppress default access log noise (uncomment next line to re-enable)."""
        pass  # 安静模式；如需查看请求日志请删除此行


# ── Entry point ─────────────────────────────────────────────────────
if __name__ == '__main__':
    # 获取本机局域网IP，方便手机访问
    import socket
    local_ip = '127.0.0.1'
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.1)
        s.connect(('10.254.254.254', 1))
        local_ip = s.getsockname()[0]
        s.close()
    except Exception:
        pass

    print('╔══════════════════════════════════════════╗')
    print('║  🥗 减脂期饮食指南 — 本地服务器          ║')
    print('║══════════════════════════════════════════║')
    print(f'║  电脑访问: http://localhost:{PORT}         ║')
    if local_ip != '127.0.0.1':
        print(f'║  手机访问: http://{local_ip}:{PORT}        ║')
    print('║  反馈自动保存到 用户反馈/ 文件夹          ║')
    print('║  按 Ctrl+C 停止服务器                     ║')
    print('╚══════════════════════════════════════════╝')
    print()

    server = http.server.HTTPServer(('0.0.0.0', PORT), FeedbackHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n服务器已停止。')
        server.server_close()
