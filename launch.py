"""Local template studio. Launch with pythonw.exe for a desktop shortcut."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import json
import threading
import urllib.request
import webbrowser
from gt_export import build_gtzip

ROOT = Path(__file__).resolve().parent

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        if self.path == '/api/health':
            self.send_response(200); self.send_header('Content-Type','application/json'); self.end_headers()
            self.wfile.write(b'{"app":"matchup-maker"}')
            return
        super().do_GET()

    def do_POST(self):
        if self.path != '/api/gtzip':
            self.send_error(404); return
        origin = self.headers.get('Origin', '')
        if origin != f'http://127.0.0.1:{self.server.server_port}':
            self.send_error(403, 'Local preview requests only'); return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 24_000_000:
                raise ValueError('Invalid export size')
            raw = build_gtzip(json.loads(self.rfile.read(size)))
        except (ValueError, KeyError, TypeError) as exc:
            self.send_error(400, str(exc)); return
        self.send_response(200); self.send_header('Content-Type','application/zip')
        self.send_header('Content-Length',str(len(raw))); self.end_headers(); self.wfile.write(raw)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--no-browser',action='store_true');parser.add_argument('--port',type=int,default=8764)
    args=parser.parse_args();url=f'http://127.0.0.1:{args.port}'
    try:
        with urllib.request.urlopen(url+'/api/health',timeout=1) as response:
            existing=json.load(response)
        if existing.get('app')=='matchup-maker':
            if not args.no_browser:webbrowser.open(url)
            return
    except Exception:
        pass
    try: server=ThreadingHTTPServer(('127.0.0.1',args.port),partial(Handler,directory=str(ROOT/'web')))
    except OSError: server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT/'web')))
    url=f'http://127.0.0.1:{server.server_port}'
    if not args.no_browser:threading.Timer(.3,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()

if __name__=='__main__':main()
