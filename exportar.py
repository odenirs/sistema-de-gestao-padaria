"""Exporta a demonstração para um site Vite com funções Python na Vercel."""
import sys
from pathlib import Path
from shutil import copyfile


def exportar(destino):
    raiz = Path(__file__).resolve().parent
    arquivos = {
        "api/cafe.py": "api/cafe.py",
        "padaria/__init__.py": "padaria/__init__.py",
        "padaria/demo.py": "padaria/demo.py",
        "padaria/loja.py": "padaria/loja.py",
        "web/demo.js": "public/padaria/demo.js",
        "web/index.html": "public/padaria/index.html",
        "dist/main.js": "public/padaria/main.js",
        "dist/main.css": "public/padaria/main.css",
        "ui/assets/Manrope-LICENSE.txt": "public/padaria/Manrope-LICENSE.txt",
    }
    for origem, alvo in arquivos.items():
        caminho = destino / alvo
        caminho.parent.mkdir(parents=True, exist_ok=True)
        copyfile(raiz / origem, caminho)


if __name__ == "__main__":
    exportar(Path(sys.argv[1]).resolve())
