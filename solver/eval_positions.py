"""Evaluates the training positions for the website.

Reads every FEN in web/src/data/log.js, evaluates the ones that web/src/data/evals.js does not have yet
(Stockfish, plus Syzygy up to 5 pieces) and writes evals.js again with the old entries kept.

Usage: python3 solver/eval_positions.py [depth]   (default 25)
"""

import json
import re
import subprocess
import sys
from pathlib import Path

import chess
import chess.engine
import chess.syzygy

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
LOG = WEB / "src" / "data" / "log.js"
OUT = WEB / "src" / "data" / "evals.js"
TB = ROOT / "tablebases"
ENGINES = {
    "darwin": ROOT / "engine/macos-universal/stockfish/stockfish-macos-universal",
    "linux": ROOT / "engine/linux-arm64-universal/stockfish/stockfish-linux-arm64-universal",
}
DEPTH = int(sys.argv[1]) if len(sys.argv) > 1 else 25
FEN = re.compile(r"""['"]((?:[1-8pnbrqkPNBRQK]+/){7}[1-8pnbrqkPNBRQK]+ [wb] [KQkq-]+ (?:[a-h][36]|-) \d+ \d+)['"]""")
ORDER = ["cp", "mate", "depth", "draw", "tb"]


def old_evals():
    # evals.js is a JS module: node reads it and hands it over as JSON.
    if not OUT.exists():
        return {}
    js = f"import('{OUT.as_uri()}').then((m) => console.log(JSON.stringify(m.default)))"
    return json.loads(subprocess.run(["node", "-e", js], check=True, capture_output=True, text=True).stdout)


def tb_result(tb, board):
    # Win or loss from White's view; a cursed win or blessed loss is a draw under the 50-move rule.
    if chess.popcount(board.occupied) > 5:
        return None
    try:
        wdl = tb.probe_wdl(board)
    except (KeyError, chess.syzygy.MissingTableError):
        return None
    if board.turn == chess.BLACK:
        wdl = -wdl
    return "win" if wdl == 2 else "loss" if wdl == -2 else "draw"


def evaluate(engine, tb, board):
    result = tb_result(tb, board)
    if result == "draw":
        return {"cp": 0, "draw": True, "tb": "draw"}
    info = engine.analyse(board, chess.engine.Limit(depth=DEPTH))
    score = info["score"].white()
    entry = {"mate": score.mate()} if score.is_mate() else {"cp": score.score()}
    entry["depth"] = info.get("depth", DEPTH)
    if result:
        entry["tb"] = result
    return entry


def js_value(v):
    if v is True:
        return "true"
    if isinstance(v, str):
        return f"'{v}'"
    return str(v)


def write(evals):
    lines = ["const EVALS = {"]
    for fen, e in evals.items():
        keys = [k for k in ORDER if k in e] + [k for k in e if k not in ORDER]
        body = ", ".join(f"{k}: {js_value(e[k])}" for k in keys)
        lines.append(f"  '{fen}': {{ {body} }},")
    lines += ["}", "", "export default EVALS", ""]
    OUT.write_text("\n".join(lines), encoding="utf-8")
    # Same layout as the rest of the site's code.
    subprocess.run(["npx", "prettier", "--write", str(OUT)], cwd=WEB, capture_output=True)


def main():
    fens = list(dict.fromkeys(FEN.findall(LOG.read_text(encoding="utf-8"))))
    evals = old_evals()
    todo = [f for f in fens if f not in evals]
    print(f"{len(fens)} positions, {len(todo)} new")
    if not todo:
        return
    engine = chess.engine.SimpleEngine.popen_uci(str(ENGINES["darwin" if sys.platform == "darwin" else "linux"]))
    tb = chess.syzygy.open_tablebase(str(TB))
    try:
        for fen in todo:
            board = chess.Board(fen)
            if not board.is_valid():
                print("skipped (not a legal position):", fen)
                continue
            evals[fen] = evaluate(engine, tb, board)
            print(fen, evals[fen])
    finally:
        tb.close()
        engine.quit()
    write(evals)


if __name__ == "__main__":
    main()
