<p align="center"><a href="https://kemper.talken.in"><img src="docs/images/site-hero.jpg" alt="The characters your keyboard left out: an Alt key and a blue 2 key, typing x²"></a></p>

<h1 align="center">Kemper</h1>

<p align="center">Choose a key combo. Choose what it types.<br>Kemper makes it work in every app on Windows, macOS and Linux.</p>

<p align="center">
  <a href="https://github.com/Shashwat-Gupta57/Kemper/releases/latest/download/kemper.pyw"><img src="https://img.shields.io/badge/Download%20Kemper-2433FF?style=for-the-badge" alt="Download Kemper" height="36"></a>
  &nbsp;
  <a href="https://kemper.talken.in/#try"><img src="https://img.shields.io/badge/Try%20it%20in%20your%20browser-5B6170?style=for-the-badge" alt="Try it in your browser" height="36"></a>
</p>

<p align="center">
  <a href="marketplace">Marketplace</a> &nbsp;&nbsp;
  <a href="#ready-in-a-minute">Setup</a> &nbsp;&nbsp;
  <a href="docs/DOCUMENTATION.md">Documentation</a> &nbsp;&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

<br>

<p align="center"><img src="docs/images/site-keys.webp" alt="Keycaps pressed one combo after another: Alt + 2 types ², Ctrl + Alt + E types €, Ctrl + Alt + Right types →, Alt + M types μ, Ctrl + Alt + Shift + S types a shrug, and Ctrl + Alt + H types a whole sentence"></p>

A symbol, an accent, an emoji, a whole sentence: if you can paste it, Kemper can type it. The name is short for **Key Mapper**.

<br>

## Set it like a game control

<table>
<tr>
<td width="50%"><img src="docs/images/recording.png" alt="Kemper's window with a glowing key box that says Press keys"></td>
<td width="50%"><img src="docs/images/conflict.png" alt="Two rows marked red because both use Ctrl + Alt + K"></td>
</tr>
<tr>
<td valign="top"><b>Press it, type it, save it.</b><br>Click <b>Add Shortcut</b> and press your combo. Type what it should produce, then click <b>Save</b>. It works in every app straight away.</td>
<td valign="top"><b>Clashes turn red.</b><br>When two shortcuts want the same keys, Kemper marks both and won't save until you change one.</td>
</tr>
</table>

### It can press keys too

<img src="docs/images/keys.png" alt="Two shortcuts in Kemper: Alt + 2 types ² and then presses Ctrl + Shift + S, and Alt + 3 presses Ctrl + K">

A shortcut can press other combos before its text, after it, or instead of it. Alt + 2 can type ² and save the file. Alt + 3 can simply press Ctrl + K. Click **+ Keys** and add as many as you like.

Close the window and your shortcuts keep working. **Deactivate** pauses them all in one click, and **Quit** stops Kemper.

<br>

## Forgot a combo? Pick it

<img src="docs/images/picker-light.png" alt="The quick picker: a search box above a list of shortcuts" width="300" align="right">

Press **Ctrl + Alt + K** in any app and every shortcut you have pops up by the mouse. Type to search, press Enter, and Kemper types it where you were. Drag it by its top edge if it's in the way.

You can try it right now without installing anything. On [the website](https://kemper.talken.in/#try), all 110 Marketplace combos work live in a line of text, and so does the quick picker.

<br clear="right">

## Take a set. Take them all

<a href="https://kemper.talken.in/#marketplace"><img src="docs/images/site-marketplace.jpg" alt="The Keypack Marketplace: a shelf of giant keycaps, one for each keypack"></a>

Keypacks add dozens of shortcuts in one double-click. No two in the [Marketplace](marketplace) share a combo, so you can have every one.

<div align="center">

| | | |
|:---:|:---:|:---:|
| [**Super & subscripts**](marketplace/superscripts-subscripts.kmppck)<br>x² H₂O CO₂ | [**Greek letters**](marketplace/greek.kmppck)<br>α β γ δ π σ Σ Ω | [**Math symbols**](marketplace/math.kmppck)<br>≠ ± × ÷ ≤ ≥ ∞ √ |
| [**Arrows**](marketplace/arrows.kmppck)<br>← → ↑ ↓ ⇒ | [**Currency symbols**](marketplace/currency.kmppck)<br>€ £ ¥ ₹ ₿ | [**Typography**](marketplace/typography.kmppck)<br>– — … “ ” © ™ |
| [**Everyday emoji**](marketplace/emoji.kmppck)<br>👍 ❤️ 😂 🙏 🎉 | [**Text faces**](marketplace/text-faces.kmppck)<br>¯\\\_(ツ)\_/¯ ಠ\_ಠ | [**See them all**](marketplace) |

</div>

Download one there or on [the website](https://kemper.talken.in/#marketplace) and double-click it. Kemper shows every shortcut inside, marks any that clash with yours, and imports only when you say so.

<br>

## Say it. An AI maps it

> *Spanish accents on Ctrl + Alt*

Give Kemper's [instructions](docs/AI_INSTRUCTIONS.md) to ChatGPT, Claude or Gemini and describe what you need. Paste the answer into Kemper's Keypack Editor (**Keypacks → Create a keypack**) and it becomes a keypack. You can also build one there by hand.

Made one worth sharing? [Add it to the Marketplace](marketplace#adding-your-keypack).

<br>

<a name="install"></a>

## Ready in a minute

Download [`kemper.pyw`](https://github.com/Shashwat-Gupta57/Kemper/releases/latest/download/kemper.pyw) and keep it in a folder where it can stay. It's the whole app in one file, with no installer. You need [Python 3.10 or newer](https://www.python.org/downloads/).

<details open>
<summary><b>Windows 10 and 11</b></summary>

```powershell
python -m pip install pywebview
```

Then double-click `kemper.pyw`. From then on, Kemper is in the Start menu: type *Kemper* in Start to open it. Turn on **Start with Windows** and **Desktop shortcut** in the window if you want them. The desktop shortcut carries Kemper's icon.
</details>

<details>
<summary><b>macOS</b></summary>

```bash
python3 -m venv ~/.kemper
~/.kemper/bin/pip install pywebview pynput
~/.kemper/bin/python kemper.pyw
```

macOS asks to let Terminal (or Python) use **Input Monitoring** and **Accessibility**. Allow both in System Settings → Privacy & Security, then start Kemper again.
</details>

<details>
<summary><b>Ubuntu and other Linux</b></summary>

```bash
sudo apt install python3-venv python3-gi gir1.2-webkit2-4.1 xclip
python3 -m venv --system-site-packages ~/.kemper
~/.kemper/bin/pip install pywebview python-xlib
~/.kemper/bin/python kemper.pyw
```

Kemper needs an **X11 session**: on Ubuntu's login screen, click the gear and pick **Ubuntu on Xorg**. Wayland doesn't let any app have global hotkeys.
</details>

From 3.3 on, Kemper tells you when there's a new version and [updates itself](docs/DOCUMENTATION.md#updates) when you click **Update**.

Something not working? `python kemper.pyw --doctor` checks your setup and says how to fix each problem.

<br>

## Prefer a terminal?

Everything the window does works from the command line too, and changes reach a running Kemper right away.

```console
> python kemper.pyw --add "Alt+2" "²"
Added Alt + 2  →  ²

> python kemper.pyw --keys
  Alt + 2          →  ²
  Alt + Shift + 2  →  ₂

2 shortcut(s), active. Quick picker: Ctrl + Alt + K
```

<details>
<summary><b>All commands</b></summary>

| Command | What it does |
|---|---|
| *(none)* | Open the window |
| `--cli` | Run in the terminal with no window. Ctrl+C stops it |
| `--keys` | List your shortcuts |
| `--add COMBO TEXT` | Add a shortcut. `--before` and `--after` add combos to press |
| `--remove COMBO` | Remove a shortcut |
| `--picker COMBO` / `on` / `off` | Set the quick picker's combo, or turn it on or off |
| `--activate` / `--deactivate` | Turn all shortcuts on or off |
| `--autostart on` / `off` | Start Kemper when you sign in, or stop doing so |
| `--desktop on` / `off` | Add or remove the desktop shortcut with Kemper's icon |
| `--keypack FILE` | Open a keypack and ask whether to import it |
| `--ai-instructions` | Print the instructions that let an AI chat write keypacks |
| `--status` | Is Kemper running? Where are its files? |
| `--doctor` | Find problems and say how to fix them |
| `--show` / `--quit` | Open the window of the running Kemper, or stop it |
| `--update` | Install the latest version |
| `--uninstall` | Remove Kemper from this computer |
| `--help`, `--version` | Help, version |

Every command is explained in the [documentation](docs/DOCUMENTATION.md#command-line-reference).
</details>

<br>

## Known issues

- **Ctrl + Shift + 0 never fires on Windows.** Windows keeps that combo for switching to the Japanese keyboard, even when Japanese isn't installed, and swallows it before any app sees it. Kemper marks it in red. [How to free it](docs/DOCUMENTATION.md#ctrlshift0-or-another-combo-never-fires).
- **Linux needs X11.** Wayland doesn't let apps have global hotkeys.
- **AltGr is Ctrl + Alt.** On keyboards with an AltGr key, a Ctrl + Alt shortcut can take over a character you type with AltGr.

More in [Troubleshooting](docs/DOCUMENTATION.md#troubleshooting).

<br>

## Uninstall

```powershell
python kemper.pyw --uninstall
```

It asks first, then stops Kemper, removes it from startup, the desktop and the Start menu, unlinks `.kmppck` files, deletes your settings and deletes `kemper.pyw` itself. Nothing else on your computer changes.

## Contributing

Bug reports, ideas, keypacks and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Shashwat Gupta

<p align="center">
  <a href="https://github.com/Shashwat-Gupta57/Kemper/actions/workflows/tests.yml"><img src="https://github.com/Shashwat-Gupta57/Kemper/actions/workflows/tests.yml/badge.svg" alt="tests"></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-2433FF" alt="Python 3.10 or newer">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2433FF" alt="MIT License"></a>
</p>
