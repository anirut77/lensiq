# tests/e2e/serve.py — the static server of tests/e2e/run.mjs: Python's own http.server handler (the same responses,
# headers and MIME types as `python3 -m http.server`), threaded, with a listen backlog of 128 instead of socketserver's
# default 5. With 5, a burst of page requests on a loaded machine (several teams' e2e runs at once) overflows the accept
# queue and the browser sees ERR_CONNECTION_RESET.
#   python3 tests/e2e/serve.py <port> <bind address> <directory>
import functools
import http.server
import sys


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


def main():
    port, bind, root = int(sys.argv[1]), sys.argv[2], sys.argv[3]
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
    with Server((bind, port), handler) as s:
        s.serve_forever()


if __name__ == "__main__":
    main()
