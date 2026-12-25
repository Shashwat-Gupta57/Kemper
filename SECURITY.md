# Security

## What Kemper can and can't do

Kemper registers the specific key combos you configure. When you press one, it types text, presses the other combos you gave it, or both. It does **not** log keystrokes, read what you type, or send your shortcuts or anything about you over the internet.

- It only sees the combos you set up. Windows delivers those, and nothing else, to Kemper.
- It listens on `127.0.0.1:47321`, which other computers can't reach, for the commands `show`, `quit`, `reload`, `restart`, `ping` and `keypack <file>`. Any program on your own PC could send these. The worst a local program can do through them is show, reload, restart or stop Kemper, or open an import question that you still have to accept.

## Updates

The window version asks GitHub once a day whether there's a newer release. That's Kemper's only internet connection, and it sends nothing but the request itself. Turn it off with **Check for updates** in the window.

Kemper never installs an update by itself: you click **Update** or run `--update`. It then downloads `kemper.pyw` from this repository's latest release over HTTPS and checks it against the SHA-256 that GitHub publishes for that file. If anything doesn't match, it changes nothing. The version you had is kept as `kemper-previous.pyw` in the settings folder.

## Keypacks from other people

A keypack (`.kmppck`) is only data: shortcuts, their text and the combos they press. It isn't code. But pressing keys is powerful: a shortcut that presses Win + R, types a command and presses Enter runs that command. Kemper:
- validates every keypack before showing it, and refuses oversized or malformed files,
- never imports anything without asking you first,
- shows every shortcut in the keypack, marks the ones that clash with yours or take over common keys like Ctrl + C, and marks every one that presses keys, with all of its keys and text in full,
- doesn't save imported shortcuts until you click Save.

Nothing in a keypack happens until you save it and press its combo. Still, only import keypacks you trust, and read what the orange ones press.

## Your settings

- Settings are plain JSON in `%APPDATA%\Kemper`. Don't store passwords as shortcut text: anyone with access to your user account can read that file.

## Reporting a vulnerability

Please don't open a public issue for security problems. Use GitHub's [private vulnerability reporting](https://github.com/Shashwat-Gupta57/Kemper/security/advisories/new) instead. Expect a reply within a week.
