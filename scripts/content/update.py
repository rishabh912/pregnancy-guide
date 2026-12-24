"""Run this after changing anything in content/: npm run content (or: make content).

It checks the text (dead links, unknown sources, missing dates), writes src/data/guide.json, and remakes the search index
if the text changed. Remaking it needs Python 3.10 or newer, and downloads the search model (83 MB) the first time.
The packages it needs are installed in .cache, never in your own Python.
"""

import hashlib
import importlib.util
import os
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
CACHE = ROOT / '.cache'
MODEL_URL = 'https://chroma-onnx-models.s3.amazonaws.com/all-MiniLM-L6-v2/onnx.tar.gz'
MODEL_SHA = '913d7300ceae3b2dbc2c50d1de4baacab4be7b9380491c27fab7418616a16ec3'
TEXT_TOOLS = ['beautifulsoup4']
INDEX_TOOLS = ['beautifulsoup4', 'numpy', 'onnxruntime', 'tokenizers==0.23.3']
MODULES = {'beautifulsoup4': 'bs4', 'tokenizers==0.23.3': 'tokenizers'}


def run(*command):
    if subprocess.run([str(c) for c in command], cwd=ROOT).returncode:
        sys.exit(f'\nStopped: {Path(str(command[1])).name} failed. The reason is above.')


def python_with(packages):
    """A Python that has the packages: this one, or a separate copy in .cache."""
    if all(importlib.util.find_spec(MODULES.get(p, p)) for p in packages):
        return sys.executable
    folder = CACHE / f'python-{sys.version_info[0]}.{sys.version_info[1]}'
    python = folder / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python3')
    if not python.exists():
        run(sys.executable, '-m', 'venv', folder)
    run(python, '-m', 'pip', 'install', '-q', '--disable-pip-version-check', *packages)
    return python


def model_folder():
    """The search model, downloaded once and checked. MODEL_DIR can point to a copy."""
    if os.environ.get('MODEL_DIR'):
        return os.environ['MODEL_DIR']
    folder = CACHE / 'search-model'
    if (folder / 'model.onnx').exists():
        return folder
    folder.mkdir(parents=True, exist_ok=True)
    archive = folder / 'onnx.tar.gz'
    print('Downloading the search model (83 MB, only the first time).', flush=True)
    run('curl', '-fL', '--retry', '3', '-o', archive, MODEL_URL)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != MODEL_SHA:
        sys.exit('The downloaded search model is not the expected file. Run this again.')
    with tarfile.open(archive) as t:
        for name in ('tokenizer.json', 'model.onnx'):
            part = folder / f'{name}.part'
            with t.extractfile(f'onnx/{name}') as source, open(part, 'wb') as target:
                shutil.copyfileobj(source, target)
            os.replace(part, folder / name)
    archive.unlink()
    return folder


def main():
    if sys.version_info < (3, 9):
        sys.exit('This needs Python 3.9 or newer.')
    python = python_with(TEXT_TOOLS)
    run(python, HERE / 'make_content.py')
    if subprocess.run([str(python), str(HERE / 'make_index.py'), '--check'], cwd=ROOT).returncode:
        print('The text changed, so the search index is being remade. This takes a minute or two.', flush=True)
        if sys.version_info < (3, 10):
            sys.exit('Remaking it needs Python 3.10 or newer. On a Mac: brew install python, then run this again.')
        run(python_with(INDEX_TOOLS), HERE / 'make_index.py', model_folder())
    run('node', ROOT / 'scripts/check-content.js', '--save')
    print('\nDone. Run "npm test" to check the search, then "npm run build".')


if __name__ == '__main__':
    main()
