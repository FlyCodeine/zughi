"""Rigenera src/content/{catalogo,mazzi}.json da docs/SPECIFICA.md."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / "docs/SPECIFICA.md").read_text()
deck = json.loads(re.search(r"## Mazzi di prova.*?```json\n(.*?)```", s, re.S)[1])
cat = []
for m in re.finditer(r"^\| \[(G\d\d) ([^\]]+)\]\(#g\d\d\) \| (\d+)/(\d+)/(\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (\w) \| (\w) \|", s, re.M):
    gid, title, lo, mid, hi, time, phones, space, voice, phase = [x.strip() for x in m.groups()]
    card = s[s.index(f"### {gid} · "):]
    blurb = card.split("\n")[3].strip()
    n = int(gid[1:])
    fam = "ruoli" if n <= 12 else "parole" if n <= 22 else "compagnia" if n <= 29 else "bluff" if n <= 32 else "gruppi" if n <= 40 else "nuovi"
    cat.append(dict(id=gid, title=title, min=int(lo), ideal=int(mid), max=int(hi), time=time, phones=phones, space=space, voice=voice, phase=phase, blurb=blurb, family=fam))
assert len(cat) == 56 and len(deck) == 300
(root / "src/content/catalogo.json").write_text(json.dumps(cat, ensure_ascii=False, indent=1))
(root / "src/content/mazzi.json").write_text(json.dumps(deck, ensure_ascii=False, separators=(",", ":")).replace("},{", "},\n{"))
