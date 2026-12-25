"""Self-checks for Kemper. Run:  python test_kemper.py   (Windows, macOS or Linux; needs no GUI or display)."""
import importlib.machinery, importlib.util, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
PROGRAM = os.path.join(HERE, "kemper.pyw")
loader = importlib.machinery.SourceFileLoader("kemper", PROGRAM)
spec = importlib.util.spec_from_loader("kemper", loader)
k = importlib.util.module_from_spec(spec)
loader.exec_module(k)

# --- conflicts ---
a = {"mods": ["Alt"], "vk": 0x32, "key": "2", "text": "²"}
b = {"mods": ["Shift", "Alt"], "vk": 0x32, "key": "2", "text": "₂"}
c = {"mods": ["Alt", "Shift"], "vk": 0x32, "key": "2", "text": "x"}  # same combo as b, different order
empty = {"mods": [], "vk": 0, "key": "", "text": ""}

assert k.find_conflicts([a, b]) == set()
assert k.find_conflicts([a, b, c]) == {k.combo_id(b)}
assert k.find_conflicts([empty, empty]) == set()  # unset rows aren't conflicts
assert k.combo_label(b) == "Alt + Shift + 2"

# --- typing ---
assert k.utf16_units("²") == [0xB2]
assert k.utf16_units("😀") == [0xD83D, 0xDE00]  # emoji go through as surrogate pairs

# --- save-side validation: conflicts and incomplete rows can never be written ---
assert k.clean_mappings([b, a])[0]["mods"] == ["Alt", "Shift"]
for bad in ([a, b, c], [empty], [{**a, "mods": ["Hyper"]}], [{**a, "text": ""}]):
    try:
        k.clean_mappings(bad)
        raise AssertionError(f"accepted {bad}")
    except ValueError:
        pass

# --- quick picker: its combo can't also be a shortcut ---
picker = k.clean_picker({"enabled": True, "mods": ["Alt", "Ctrl"], "vk": 0x4B, "key": "K"})
assert picker["mods"] == ["Ctrl", "Alt"]
ctrl_alt_k = {"mods": ["Ctrl", "Alt"], "vk": 0x4B, "key": "K", "text": "k"}
try:
    k.clean_mappings([ctrl_alt_k], picker)
    raise AssertionError("shortcut on the picker combo was accepted")
except ValueError:
    pass
assert k.clean_mappings([ctrl_alt_k], {**picker, "enabled": False})  # fine once the picker is off
for bad in ({**picker, "vk": 0}, {**picker, "enabled": "yes"}, None):
    try:
        k.clean_picker(bad)
        raise AssertionError(f"accepted picker {bad}")
    except ValueError:
        pass

# --- keypacks: files, names, validation and the import preview ---
tmp = tempfile.mkdtemp()
pack_path = os.path.join(tmp, "whatever-file-name.kmppck")
assert k.write_keypack(pack_path, "  Math symbols ", [b, a]) == "Math symbols"
pack = k.read_keypack(pack_path)
assert pack["name"] == "Math symbols"  # the name lives in the file, not in the file name
assert [m["text"] for m in pack["mappings"]] == ["₂", "²"]
for bad_args in (("", [a]), ("X", []), ("X", [a, {**a, "text": "dup"}]), ("X", [empty])):
    try:
        k.write_keypack(os.path.join(tmp, "no.kmppck"), *bad_args)
        raise AssertionError(f"wrote keypack {bad_args}")
    except ValueError:
        pass
assert not os.path.exists(os.path.join(tmp, "no.kmppck"))

def bad_file(content, expect):
    p = os.path.join(tmp, "bad.kmppck")
    with open(p, "w", encoding="utf-8") as f:
        f.write(content)
    try:
        k.read_keypack(p)
        raise AssertionError(f"read {content[:40]!r}")
    except ValueError as e:
        assert expect in str(e), str(e)

bad_file("not json", "isn't a Kemper keypack")
bad_file('{"mappings": []}', "isn't a Kemper keypack")
bad_file('{"format": "kemper-keypack", "version": 3, "mappings": []}', "newer Kemper")
bad_file('{"format": "kemper-keypack", "version": 1, "mappings": [{"mods": ["Alt"], "vk": 999, "key": "2", "text": "x"}]}', "Shortcut 1")
bad_file('{"format": "kemper-keypack", "version": 1, "mappings": [{"mods": ["Alt"], "vk": 50, "key": "2", "text": "' + "x" * 10_001 + '"}]}', "Shortcut 1")
bad_file(" " * (k.KEYPACK_MAX_BYTES + 1), "too big")
nameless = os.path.join(tmp, "Arrows.kmppck")
with open(nameless, "w", encoding="utf-8") as f:
    json.dump({"format": "kemper-keypack", "version": 1, "mappings": [a]}, f)
assert k.read_keypack(nameless)["name"] == "Arrows"  # no name inside: fall back to the file name

cfg = {"mappings": [a, {"mods": ["Ctrl", "Alt"], "vk": 69, "key": "E", "text": "€"}], "picker": picker}
pack_maps = [
    a,                                                                  # same combo, same text: already there
    {"mods": ["Ctrl", "Alt"], "vk": 69, "key": "E", "text": "E!"},      # clashes with my €
    {"mods": ["Alt"], "vk": 0x33, "key": "3", "text": "³"},             # twice in the pack
    {"mods": ["Alt"], "vk": 0x33, "key": "3", "text": "3rd"},
    {"mods": ["Ctrl", "Alt"], "vk": 0x4B, "key": "K", "text": "k"},     # the quick picker's combo
    {"mods": ["Win" if k.IS_MAC else "Ctrl"], "vk": ord("C"), "key": "C", "text": "©"},  # copy: Ctrl+C (Cmd+C on a Mac)
    {"mods": ["Shift"], "vk": ord("A"), "key": "A", "text": "α"},       # takes over typing
    {"mods": ["Alt"], "vk": 0x34, "key": "4", "text": "⁴"},             # fine
]
levels = [(i["level"], i["issue"]) for i in k.keypack_preview(pack_maps, cfg)]
assert [l for l, _ in levels] == ["same", "bad", "bad", "bad", "bad", "warn", "warn", ""], levels
assert "€" in levels[1][1] and "quick picker" in levels[4][1] and k.display_label(pack_maps[5]) in levels[5][1]

# --- keypacks written by AI: readable "keys" form, chatter around the JSON, the instructions themselves ---
reply = '''Sure! Here's your keypack:

```json
{"format": "kemper-keypack", "version": 1, "name": "Arrows",
 "mappings": [{"keys": "Ctrl + Alt + Left", "text": "←"}, {"keys": "ctrl+alt+right", "text": "→"},
              {"keys": "Alt+Shift+Page Up", "text": "⇞"}, {"mods": ["Alt"], "vk": 53, "key": "5", "text": "⁵"}]}
```

| Press | Types |
|---|---|
| Ctrl+Alt+Left | ← |'''
arrows = k.parse_keypack(reply)
assert arrows["name"] == "Arrows" and [m["vk"] for m in arrows["mappings"]] == [0x25, 0x27, 0x21, 0x35]
assert arrows["mappings"][0]["mods"] == ["Ctrl", "Alt"]
for text, expect in (('{"format": "kemper-keypack", "mappings": [{"keys": "Alt+Banana", "text": "x"}]}', "Shortcut 1 (Alt+Banana)"),
                     ('{"format": "kemper-keypack", "mappings": [{"keys": "Alt+2"}]}', "Shortcut 1 (Alt+2)"),
                     ("Sorry, I can't help with that.", "isn't a Kemper keypack")):
    try:
        k.parse_keypack(text)
        raise AssertionError(f"parsed {text!r}")
    except ValueError as e:
        assert expect in str(e), str(e)

example = k.AI_INSTRUCTIONS.split("```json")[-1].split("```")[0]  # the worked example at the end
greek = k.parse_keypack(example)
assert greek["name"] == "Greek letters for math" and len(k.clean_mappings(greek["mappings"])) == 5
with open(os.path.join(HERE, "docs", "AI_INSTRUCTIONS.md"), encoding="utf-8") as f:
    assert k.AI_INSTRUCTIONS in f.read(), "docs/AI_INSTRUCTIONS.md is out of sync with AI_INSTRUCTIONS in kemper.pyw"

k.write_keypack(pack_path, "Readable", [a, {"mods": ["Ctrl", "Alt"], "vk": 0x25, "key": "Left", "text": "←"}])
with open(pack_path, encoding="utf-8") as f:
    assert json.load(f)["mappings"] == [{"keys": "Alt+2", "text": "²"}, {"keys": "Ctrl+Alt+Left", "text": "←"}]
assert [m["vk"] for m in k.read_keypack(pack_path)["mappings"]] == [0x32, 0x25]
with open(pack_path, "w", encoding="utf-8-sig") as f:  # Notepad may save with a byte-order mark
    json.dump({"format": "kemper-keypack", "version": 1, "mappings": [{"keys": "Alt+2", "text": "²"}]}, f)
assert k.read_keypack(pack_path)["mappings"][0]["text"] == "²"

assert k.keypack_filename("  My Pack: 2/3?  ") == "My Pack 23.kmppck"
assert k.keypack_filename("pack.KMPPCK") == "pack.kmppck"
for bad_name in ("", "  ...  ", "CON", "lpt1"):
    try:
        k.keypack_filename(bad_name)
        raise AssertionError(f"accepted file name {bad_name!r}")
    except ValueError:
        pass

# --- key combos pressed before or after the text, or instead of it ---
combo = lambda t: k.parse_combo(t)
save_as = {**a, "after": [combo("Ctrl+Shift+S")]}
link = {**combo("Alt+3"), "text": "", "after": [combo("Ctrl+K")]}
both = {**combo("Alt+4"), "text": "x", "before": [combo("Ctrl+A")], "after": [combo("Tab")] * 500}  # no limit on how many
assert k.clean_mappings([save_as, link, both]) == [save_as, link, both]
assert k.clean_mapping({**a, "before": [], "after": None}) == a  # unused lists leave no trace in the settings
assert "text" in k.clean_mapping({n: v for n, v in link.items() if n != "text"})
assert k.describe(save_as) == "² [Ctrl + Shift + S]" and k.describe(link) == "[Ctrl + K]"
for bad in ({**link, "after": []}, {**a, "after": [{"mods": ["Hyper"], "vk": 65, "key": "A"}]}, {**a, "before": ["Ctrl+S"]},
            {**a, "after": "Ctrl+S"}, {**a, "text": 5, "after": link["after"]}, {**a, "after": [None]}):
    try:
        k.clean_mapping(bad)
        raise AssertionError(f"accepted {bad}")
    except ValueError:
        pass

real = {n: getattr(k, n) for n in ("press", "type_text", "wait_for_release")}
did = []
k.press, k.type_text, k.wait_for_release = lambda c: did.append(k.combo_label(c)), lambda t: did.append(repr(t)), lambda: did.append("released")
k.play({**both, "after": both["after"][:2]})
k.play(link)
k.play(a)
assert did == ["released", "Ctrl + A", "'x'", "Tab", "Tab", "released", "Ctrl + K", "released", "'²'"], did
for n, f in real.items():
    setattr(k, n, f)

# in keypacks: readable, version 2 only when needed, and always pointed out before importing
k.write_keypack(pack_path, "Keys", [save_as, link])
saved_pack = json.load(open(pack_path, encoding="utf-8"))
assert saved_pack["version"] == 2 and saved_pack["mappings"] == [
    {"keys": "Alt+2", "text": "²", "after": ["Ctrl+Shift+S"]}, {"keys": "Alt+3", "after": ["Ctrl+K"]}]
assert k.read_keypack(pack_path)["mappings"] == [save_as, link]
k.write_keypack(pack_path, "Text", [a])
assert json.load(open(pack_path, encoding="utf-8"))["version"] == 1  # still opens in older Kempers
odd = {**a, "after": [{"mods": [], "vk": 0x6B, "key": "Num +"}]}  # a key with no readable name keeps its exact form
k.write_keypack(pack_path, "Odd", [odd])
assert k.read_keypack(pack_path)["mappings"] == [odd]
by_ai = k.parse_keypack('{"format": "kemper-keypack", "version": 2, "mappings": [{"keys": "Alt+3", "after": "Ctrl+K"}]}')
assert by_ai["mappings"] == [link]  # a single combo without its list
for text, expect in (('{"keys": "Alt+3"}', "text to type or keys"), ('{"keys": "Alt+3", "after": ["Ctrl+Banana"]}', "Banana")):
    try:
        k.parse_keypack('{"format": "kemper-keypack", "version": 2, "mappings": [' + text + "]}")
        raise AssertionError(f"parsed {text}")
    except ValueError as e:
        assert expect in str(e) and "Shortcut 1" in str(e), str(e)
seen = k.keypack_preview([save_as, link, a], {"mappings": [save_as], "picker": picker})
assert [i["level"] for i in seen] == ["same", "warn", "bad"], seen  # plain Alt+2 → ² isn't the same as one that also saves
assert "[" in seen[1]["shows"] and seen[1]["issue"] == "Presses keys"
snippet = k.AI_INSTRUCTIONS.split("## \"before\" and \"after\"")[1].split("```json")[1].split("```")[0]
assert len(k.parse_keypack('{"format": "kemper-keypack", "version": 2, "mappings": [' + snippet + "]}")["mappings"]) == 3

# --- combos typed as text ---
p = k.parse_combo
assert p("alt+shift+2") == {"mods": ["Alt", "Shift"], "vk": 0x32, "key": "2"}
assert p("Shift + Ctrl + e")["mods"] == ["Ctrl", "Shift"] and p("Shift + Ctrl + e")["vk"] == ord("E")
assert p("Ctrl+Alt+Right")["vk"] == 0x27
assert p("F5") == {"mods": [], "vk": 0x74, "key": "F5"}
assert p("Win+Num7")["vk"] == 0x67
assert p("Ctrl+-")["vk"] == 0xBD
assert k.combo_id(p("Alt+Shift+2")) == k.combo_id(b)
for bad in ("Hyper+2", "Alt+", "Alt+Banana", "F25", ""):
    try:
        p(bad)
        raise AssertionError(f"parsed {bad!r}")
    except ValueError:
        pass

# --- marketplace: every keypack loads, is listed, and all of them can be imported together without a clash ---
market = os.path.join(HERE, "marketplace")
listing = open(os.path.join(market, "README.md"), encoding="utf-8").read()
everything = []
for name in sorted(os.listdir(market)):
    if not name.endswith(".kmppck"):
        continue
    raw = json.load(open(os.path.join(market, name), encoding="utf-8"))
    assert isinstance(raw.get("description"), str) and raw["description"].strip(), f"{name}: needs a description"
    assert f"({name})" in listing, f"{name} isn't listed in marketplace/README.md"
    assert all("keys" in m for m in raw["mappings"]), f"{name}: write every combo as \"keys\" (the site reads them)"
    assert all(isinstance(c, str) for m in raw["mappings"] for c in [*m.get("before", []), *m.get("after", [])]), f"{name}: write combos as text"
    for m in k.read_keypack(os.path.join(market, name))["mappings"]:
        assert "Ctrl" in m["mods"] or "Alt" in m["mods"], f"{name}: {k.combo_label(m)} needs Ctrl or Alt"
        assert not k.takes_common_keys(m), f"{name}: {k.combo_label(m)} takes over a common shortcut"
        assert not any("Win" in c["mods"] for c in k.presses(m)), f"{name}: {k.combo_label(m)} may not press Win combos"
        assert k.combo_id(m) != k.combo_id(k.DEFAULT_PICKER), f"{name}: {k.combo_label(m)} is the quick picker's combo"
        assert not (m["mods"] == ["Ctrl", "Shift"] and m["key"].isdigit()), f"{name}: Windows keeps Ctrl+Shift+digits"
        everything.append({**m, "pack": name})
clashes = k.find_conflicts(everything)
assert not clashes, [f"{m['pack']}: {k.combo_label(m)}" for m in everything if k.combo_id(m) in clashes]
assert len(everything) > 50

# --- CLI, against a throwaway settings folder ---
env = {**os.environ, "KEMPER_HOME": tempfile.mkdtemp(), "PYTHONIOENCODING": "utf-8"}

# --- icon: the embedded PNGs become a valid .ico (header: reserved 0, type 1, one entry per size) ---
k.CONFIG = os.path.join(env["KEMPER_HOME"], "mappings.json")
icon = open(k.icon_path(), "rb").read()
if k.IS_WIN:  # .ico header: reserved 0, type 1, one entry per size, then the PNGs themselves
    assert icon[:4] == b"\0\0\1\0" and int.from_bytes(icon[4:6], "little") == len(k.ICON_PNGS)
    assert icon[6 + 16 * len(k.ICON_PNGS):][:8] == b"\x89PNG\r\n\x1a\n"
else:
    assert icon[:8] == b"\x89PNG\r\n\x1a\n"

def cli(*args):
    r = subprocess.run([sys.executable, PROGRAM, *args], env=env, capture_output=True, text=True, encoding="utf-8")
    return r.returncode, r.stdout + r.stderr

code, out = cli("--add", "Alt+2", "²")
assert code == 0 and "Added Alt + 2" in out, out
code, out = cli("--add", "alt+2", "x")  # same keys again
assert code == 1 and "already types ²" in out, out
code, out = cli("--keys")
assert code == 0 and "Alt + 2  →  ²" in out and "1 shortcut(s), active" in out, out
code, out = cli("--deactivate")
assert code == 0 and "deactivated" in cli("--keys")[1]
code, out = cli("--remove", "Alt+2")
assert code == 0 and "No shortcuts yet" in cli("--keys")[1], out
code, out = cli("--remove", "Alt+2")
assert code == 1 and "No shortcut uses" in out, out
saved = json.load(open(os.path.join(env["KEMPER_HOME"], "mappings.json"), encoding="utf-8"))
assert saved["mappings"] == [] and saved["active"] is False
code, out = cli("--add", "Ctrl+Alt+K", "k")  # the picker's default combo
assert code == 1 and "opens the quick picker" in out, out
code, out = cli("--picker", "Ctrl+Alt+P")
assert code == 0 and "Quick picker: Ctrl + Alt + P" in out, out
assert cli("--add", "Ctrl+Alt+K", "k")[0] == 0  # free now
code, out = cli("--picker", "ctrl+alt+k")  # now clashes with that shortcut
assert code == 1 and "quick picker" in out, out
code, out = cli("--picker", "off")
assert code == 0 and "Quick picker: off" in out and "Quick picker: off" in cli("--keys")[1], out
code, out = cli("--add", "Alt+3", "--after", "Ctrl+K", "Enter")
assert code == 0 and "Alt + 3  →  [Ctrl + K] [Enter]" in out, out
code, out = cli("--add", "Alt+2", "²", "--before", "Ctrl+A", "--after", "Ctrl+Shift+S")
assert code == 0 and "[Ctrl + A] ² [Ctrl + Shift + S]" in out, out
for args, expect in ((["--add", "Alt+5"], "text to type or keys"), (["--add", "Alt+5", "two", "words"], "Quote the text"),
                     (["--add", "Alt+5", "x", "--after", "Ctrl+Nope"], "Nope"), (["--keys", "--after", "Tab"], "go with --add")):
    code, out = cli(*args)
    assert code == 1 and expect in out, out

# --- updates: a real --update against a local "GitHub" ---
import hashlib, http.server, shutil, threading
release, served = {}, {}

class GitHub(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps(release).encode() if self.path == "/latest" else served.get(self.path, b"")
        self.send_response(200)
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), GitHub)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}"
source = open(PROGRAM, encoding="utf-8").read().replace(k.RELEASE_API, url + "/latest")
installed = os.path.join(tempfile.mkdtemp(), "kemper.pyw")

def offer(version, code, digest=None):
    served["/kemper.pyw"] = code
    release.update(tag_name=f"v{version}", assets=[{"name": "kemper.pyw", "browser_download_url": url + "/kemper.pyw",
                                                    "digest": digest or "sha256:" + hashlib.sha256(code).hexdigest()}])

def update():
    with open(installed, "w", encoding="utf-8", newline="") as f:
        f.write(source)
    r = subprocess.run([sys.executable, installed, "--update"], env=env, capture_output=True, text=True, encoding="utf-8")
    return r.returncode, r.stdout + r.stderr, open(installed, encoding="utf-8", newline="").read()

new = source.replace(f'VERSION = "{k.VERSION}"', 'VERSION = "99.0.0"')
offer(k.VERSION, source.encode())
code, out, now = update()
assert code == 0 and "is the latest version" in out and now == source, out
offer("1.0.0", new.encode())
assert update()[2] == source  # never goes backwards
offer("99.0.0", new.encode())
code, out, now = update()
assert code == 0 and "Kemper is now 99.0.0" in out and now == new, out
assert open(os.path.join(env["KEMPER_HOME"], "kemper-previous.pyw"), encoding="utf-8", newline="").read() == source
out = subprocess.run([sys.executable, installed, "--version"], capture_output=True, text=True).stdout
assert "99.0.0" in out, out
# anything wrong with the download leaves the installed Kemper exactly as it was
for body, digest, expect in ((new.encode(), "sha256:0", "doesn't match"), (new.encode()[:-50], "sha256:" + hashlib.sha256(new.encode()).hexdigest(), "doesn't match"),
                             (source.encode(), None, "isn't what it says"), ((new + "\ndef broken(:\n").encode(), None, "newer Python")):
    offer("99.0.0", body, digest)
    code, out, now = update()
    assert code == 1 and expect in out and now == source, out
offer("99.0.0", new.encode())
os.mkdir(os.path.join(os.path.dirname(installed), ".git"))
code, out, now = update()
assert code == 1 and "git pull" in out and now == source, out
shutil.rmtree(os.path.dirname(installed))
server.shutdown()
assert k.version_numbers("v3.10.0") > k.version_numbers("3.9.9")

code, out = cli("--help")
assert code == 0 and "--doctor" in out and "--cli" in out
print("ok")
