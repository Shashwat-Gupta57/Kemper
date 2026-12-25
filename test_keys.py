"""Real hotkeys and real key presses, for CI: Linux (under Xvfb) and macOS. Run:  python test_keys.py

It presses keys for real, so don't run it on a desktop you're using. Needs python-xlib or pynput (requirements.txt).
"""
import importlib.machinery, importlib.util, os, sys, tempfile, threading, time

os.environ["KEMPER_HOME"] = tempfile.mkdtemp()
loader = importlib.machinery.SourceFileLoader("kemper", os.path.join(os.path.dirname(os.path.abspath(__file__)), "kemper.pyw"))
spec = importlib.util.spec_from_loader("kemper", loader)
k = importlib.util.module_from_spec(spec)
loader.exec_module(k)
c = k.parse_combo
if k.IS_WIN:
    sys.exit("Linux and macOS only")

ROWS = [{**c("Alt+2"), "text": "²", "after": [c("Ctrl+Shift+S")]},
        {**c("Alt+3"), "text": "", "after": [c("Ctrl+K")]},
        {**c("Alt+4"), "text": "", "after": [c("Alt+4"), c("Alt+3"), c("Ctrl+Alt+K")]},  # Kemper's own combos
        {**c("Alt+5"), "text": "", "before": [c("Ctrl+A")], "after": [c("Left"), c("Tab"), c("Shift+Right")]}]
seen, fired, opened = [], [], []  # what the app in front got, the shortcuts that ran, the quick picker

if k.IS_LINUX:
    from Xlib import X, XK, display
    from Xlib.ext import xtest
    app, user = display.Display(), display.Display()
    win = app.screen().root.create_window(0, 0, 200, 100, 0, app.screen().root_depth, event_mask=X.KeyPressMask)
    win.map()
    app.sync()
    time.sleep(0.3)
    win.set_input_focus(X.RevertToParent, X.CurrentTime)
    app.sync()
    codes = {app.keysym_to_keycode(XK.string_to_keysym(name)): vk for vk, name in k.X11_KEYSYMS.items()}

    def collect():
        while app.pending_events():
            e = app.next_event()
            if e.type == X.KeyPress and e.detail in codes:
                seen.append(k.combo_label({"mods": [n for n, bit in k.X11_MODS.items() if e.state & bit], "key": k.key_name(codes[e.detail])}))

    def user_presses(combo, hold=0.05):
        names = [k.X11_MOD_KEYS[m] for m in combo["mods"]] + [k.X11_KEYSYMS[combo["vk"]]]
        keys = [user.keysym_to_keycode(XK.string_to_keysym(n)) for n in names]
        for code in keys:
            xtest.fake_input(user, X.KeyPress, code)
        user.sync()
        time.sleep(hold)
        for code in reversed(keys):
            xtest.fake_input(user, X.KeyRelease, code)
        user.sync()
else:
    import Quartz as Q
    if not k.mac_trusted():
        sys.exit(print("skipped: this Mac doesn't let Python use Accessibility"))
    codes = {code: vk for vk, code in k.MAC_KEYCODES.items()}

    def watch(proxy, kind, event, _):  # sits behind Kemper's event tap, so it sees what apps would
        code, flags = Q.CGEventGetIntegerValueField(event, Q.kCGKeyboardEventKeycode), Q.CGEventGetFlags(event)
        seen.append(k.combo_label({"mods": [n for n, bit in k.MAC_FLAGS.items() if flags & bit], "key": k.key_name(codes.get(code, 0))}))
        return event

    def watcher():
        tap = Q.CGEventTapCreate(Q.kCGSessionEventTap, Q.kCGTailAppendEventTap, Q.kCGEventTapOptionListenOnly,
                                 Q.CGEventMaskBit(Q.kCGEventKeyDown), watch, None)
        assert tap, "couldn't watch the keyboard"
        Q.CFRunLoopAddSource(Q.CFRunLoopGetCurrent(), Q.CFMachPortCreateRunLoopSource(None, tap, 0), Q.kCFRunLoopCommonModes)
        Q.CGEventTapEnable(tap, True)
        Q.CFRunLoopRun()

    threading.Thread(target=watcher, daemon=True).start()
    time.sleep(0.5)

    def collect():
        pass

    def user_presses(combo, hold=0.05):  # modifier keys too, like fingers do
        keys = [k.MAC_MOD_KEYS[m] for m in combo["mods"]] + [k.MAC_KEYCODES[combo["vk"]]]
        flags = [k.MAC_FLAGS[m] for m in combo["mods"]]
        for n, code in enumerate(keys):
            e = Q.CGEventCreateKeyboardEvent(None, code, True)
            Q.CGEventSetFlags(e, sum(flags[:n + 1]))
            Q.CGEventPost(Q.kCGHIDEventTap, e)
        time.sleep(hold)
        for n, code in reversed(list(enumerate(keys))):
            e = Q.CGEventCreateKeyboardEvent(None, code, False)
            Q.CGEventSetFlags(e, sum(flags[:n]))
            Q.CGEventPost(Q.kCGHIDEventTap, e)

listener = k.Listener(ROWS, lambda m: fired.append(m["key"]), k.DEFAULT_PICKER, lambda: opened.append(1))
listener.start()
assert listener.ready.wait(5) and not listener.failed, listener.failed

def after(act, wait=1.3):
    seen.clear()
    act()
    time.sleep(wait)
    collect()
    return list(seen)

got = after(lambda: user_presses(c("Alt+2")))
assert got[-1] == "Ctrl + Shift + S" and "Alt + 2" not in got, got
got = after(lambda: user_presses(c("Alt+3"), hold=0.5))
assert got == ["Ctrl + K"], got
for _ in range(2):  # combos of Kemper's own reach the app without setting it off, and keep working afterwards
    got = after(lambda: user_presses(c("Alt+4")))
    assert got == ["Alt + 4", "Alt + 3", "Ctrl + Alt + K"], got
assert not k._keys_down()  # nothing is left "held", which would delay the next shortcut
got = after(lambda: user_presses(c("Alt+5")))
assert got == ["Ctrl + A", "Left", "Tab", "Shift + Right"], got
got = after(lambda: listener.play_soon(ROWS[1]))  # picked in the quick picker
assert got == ["Ctrl + K"], got
assert fired == ["2", "3", "4", "4", "5", "3"] and not opened, (fired, opened)
got = after(lambda: user_presses(c("Ctrl+Alt+K")), 0.5)
assert opened == [1] and got == [], (opened, got)
listener.stop()
print("ok")
