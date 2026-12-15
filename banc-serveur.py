#!/usr/bin/env python3
"""Serveur du banc de visée : sert le dépôt et accepte les captures en PUT.

    python3 banc-serveur.py 8765

Un PUT sur /captures/<nom>.png écrit le fichier dans captures/. Rien d'autre
n'est accepté : c'est un outil de banc, pas un serveur.
"""
import base64, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

RACINE = os.path.dirname(os.path.abspath(__file__))


class Banc(SimpleHTTPRequestHandler):
    def do_PUT(self):
        if not self.path.startswith("/captures/") or not self.path.endswith(".png"):
            self.send_error(403, "seules les captures sont acceptees")
            return
        nom = os.path.basename(self.path)
        n = int(self.headers.get("Content-Length", 0))
        brut = self.rfile.read(n).decode("ascii")
        if "," in brut:
            brut = brut.split(",", 1)[1]
        chemin = os.path.join(RACINE, "captures", nom)
        with open(chemin, "wb") as f:
            f.write(base64.b64decode(brut))
        self.send_response(200)
        self.send_header("Content-Length", "2")
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    os.chdir(RACINE)
    print(f"banc de visée sur http://localhost:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), Banc).serve_forever()
