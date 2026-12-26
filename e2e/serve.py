"""Serves site/ the way GitHub Pages does: an address that doesn't exist gets 404.html."""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SITE = Path(__file__).parent.parent / "site"


class Pages(SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)
        body = (SITE / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


class Server(ThreadingHTTPServer):
    # the default is 5 waiting connections, and several browsers opening the page at once go
    # over it: a script gets refused and a test fails for nothing
    request_queue_size = 128


Server(("", int(sys.argv[1])), partial(Pages, directory=str(SITE))).serve_forever()
