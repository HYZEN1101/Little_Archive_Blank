# Little Archive

A lightweight, browser-based diary for revisiting WhatsApp conversations as daily chapters.

## Getting started

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Select **Import another chat** and choose a WhatsApp `.zip` export or its `.txt` chat file.

No build tools or package installation are required. ZIP importing loads JSZip 3.10.1 from cdnjs, so ZIP files require an internet connection. TXT importing works without that library.

## Project structure

```text
Little_Archive_Blank/
├── index.html
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       └── app.js
├── README.md
└── .gitignore
```

## Privacy

The app parses imported chat text in your browser and does not send it to an application server. Notes and bookmarks are stored in the browser's local storage on the current device/browser. If you use a browser extension, a modified copy of this app, or a third-party hosting/service layer, their behavior may differ. ZIP support loads the JSZip library from cdnjs; this means the browser contacts that CDN to download the library, not to upload your chat.

**Important:** local storage is not encrypted. Anyone with access to the same browser profile may be able to access locally saved notes and bookmarks. Clearing browser data may remove them.

## Current import support

- WhatsApp `.txt` exports
- WhatsApp `.zip` exports containing a `.txt` or `.md` transcript
- Daily chapter grouping, message search, bookmarks, and per-day notes

Media files inside ZIP exports are not yet displayed or linked to messages.

## Development

This is a static HTML/CSS/JavaScript project. Edit the files directly and refresh the browser. No build step is needed.

## License

No license has been specified yet. Until one is added, do not assume that the project is licensed for reuse or redistribution.
