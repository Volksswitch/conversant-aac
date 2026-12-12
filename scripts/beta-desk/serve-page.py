"""Shows Beta at a Glance with buttons that save, and opens it in the browser.

Started by "Open Beta at a Glance.cmd" in Other/Beta Testing. A page opened as a plain
file cannot save anything, so this small helper shows it at http://127.0.0.1:8471 and
keeps what Ken marks and writes (answers.py). The page is made fresh from the record each
time it loads, so changing the spreadsheet and refreshing is enough.

(!) IT IS FOR THIS COMPUTER ONLY, and the page names testers:
  - it listens on 127.0.0.1, so nothing else on the network can reach it;
  - it answers only to its own address, so a website cannot reach it under another name;
  - a change needs a header that a page from anywhere else is not allowed to send.
"""
import datetime as dt, importlib.util, json, os, sys, threading, traceback, urllib.request, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
PORT = int(os.environ.get('BETA_DESK_PORT') or 8471)
URL = f'http://127.0.0.1:{PORT}/'
HOSTS = {f'127.0.0.1:{PORT}', f'localhost:{PORT}'}


def fresh():
    """The page builder and the answers code as they are on disk now, so an update to
    either is picked up without restarting a helper that has been running for days."""
    out = []
    for name in ('answers', 'make-page'):
        spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py'))
        m = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = m
        spec.loader.exec_module(m)
        out.append(m)
    return out


answers, pages = fresh()
gate = threading.Lock()      # one change at a time, across reloads of answers.py


class Page(BaseHTTPRequestHandler):
    def reply(self, code, body, kind='application/json; charset=utf-8'):
        b = body.encode('utf-8') if isinstance(body, str) else json.dumps(body, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        self.wfile.write(b)

    def ours(self):
        if self.headers.get('Host') in HOSTS:
            return True
        self.reply(403, {'error': 'Not this address.'})
        return False

    def do_GET(self):
        if not self.ours():
            return
        if self.path == '/ping':
            return self.reply(200, {'app': 'beta-desk'})
        if self.path.split('?')[0] != '/':
            return self.reply(404, {'error': 'Nothing here.'})
        global answers, pages
        try:
            with gate:
                answers, pages = fresh()
                html = pages.build(answers.read_record(), dt.date.today(), answers.load(), live=True)
            self.reply(200, html, 'text/html; charset=utf-8')
        except (Exception, SystemExit) as err:
            traceback.print_exc()
            self.reply(500, pages.trouble(str(err)), 'text/html; charset=utf-8')

    def do_POST(self):
        if not self.ours():
            return
        if self.headers.get('X-Beta-Desk') != '1' or self.path != '/api':
            return self.reply(403, {'error': 'Not allowed.'})
        try:
            size = int(self.headers.get('Content-Length') or 0)
            if size > 40000:
                return self.reply(413, {'error': 'The note is too long.'})
            q = json.loads(self.rfile.read(size))
            with gate:
                if q['action'] == 'done':
                    e = answers.set_done(q['id'], bool(q['value']), q.get('title'))
                elif q['action'] == 'note':
                    e = answers.add_note(q['id'], 'Ken', q['text'], q.get('title'))
                elif q['action'] in ('delete', 'remove'):     # 'remove': a page opened before December 12 2026
                    e = answers.delete_note(q['id'], q['at'])
                elif q['action'] == 'edit':
                    e = answers.edit_note(q['id'], q['at'], q['text'])
                else:
                    raise ValueError('Unknown action.')
            self.reply(200, {'done': e['done'], 'thread': pages.thread(e, True)})
        except ValueError as err:
            self.reply(400, {'error': str(err)})
        except Exception as err:
            traceback.print_exc()
            self.reply(500, {'error': str(err)})

    def log_message(self, *a):
        pass


def running():
    try:
        with urllib.request.urlopen(URL + 'ping', timeout=2) as r:
            return json.load(r).get('app') == 'beta-desk'
    except Exception:
        return False


class Server(ThreadingHTTPServer):
    allow_reuse_address = False      # on Windows, True would let a second copy share the port


if __name__ == '__main__':
    show = '--no-browser' not in sys.argv
    if not running():
        if sys.stderr is None:       # started without a window, so errors go to a file
            sys.stderr = sys.stdout = open(os.path.join(answers.DESK, 'Beta page errors.log'), 'a', encoding='utf-8', buffering=1)
        server = Server(('127.0.0.1', PORT), Page)
        if show:
            webbrowser.open(URL)
        server.serve_forever()
    elif show:
        webbrowser.open(URL)
