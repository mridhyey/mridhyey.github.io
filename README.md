# Mrinalini & Dhyey · Wedding invitation

The wedding website of Mrinalini and Dhyey: a one-page, illustrated invitation for a Maithili–Gujarati wedding.

**Live site:** https://mridhyey.github.io

## What's on the page

- **Cover:** the couple's names under a marigold toran. One tap opens the invitation and starts the shehnai.
- **Varmala:** the names and key facts beside an arched painting of the garland exchange, set against a festive town at dusk. Tap the arch to replay it.
- **The baraat:** a sideways-scrolling procession of lamp bearers, dhol and shehnai, garba dancers, the royal elephant, the groom on his mare, the doli and the welcome gate.
- **Save the date:** a live countdown and **Add to calendar** for Google Calendar, Microsoft Outlook, Apple Calendar or an `.ics` file.
- **Celebrations:** Haldi, Mehndi and the Shubh Vivah in Saharsa, then the Sangeet and reception in Gandhinagar, with an illustration of the vivah ceremony.
- **Venue:** the wedding venue, with an optional map link.
- **Music:** a looping shehnai alap with a play/pause button.

The site is plain HTML, CSS and JavaScript, with no build step needed to serve it. It works on phones and desktops, loads paintings as the guest scrolls near them, and sends phones smaller copies of each painting.

## AI-generated content and licence

Most of the graphic content (illustrations, paintings, painted flowers) and the music were produced with generative AI tools, then selected and edited by the site owners. See the [notice page](https://mridhyey.github.io/notice.html) ([`notice.html`](notice.html)) for details.

Except where noted, the content is © 2026 the site owners and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), to the extent that copyright subsists in it. **Personal information** (names, dates, venues and event details) and the depictions of the couple used to identify them are **not** licensed and may not be reused. Third-party components keep their own licences (listed below).

## Files

| Path | What it is |
|---|---|
| `index.html` | The invitation page |
| `notice.html` | AI-content notice and licence |
| `css/style.css` | All styling |
| `js/config.js` | **The wedding details**: names, date, venue, events, map links |
| `js/main.js` | Page behaviour: paintings, animation, countdown, calendar, events list |
| `js/shehnai.js` | Music player |
| `js/vendor/` | Animation libraries (GSAP, ScrollTrigger, Lenis) and their licences |
| `assets/art/` | Paintings (`.webp`); `assets/art/phone/` holds the smaller phone copies |
| `assets/art/flowers/` | Painted flowers used as watermarks and icons |
| `assets/audio/shehnai.mp3` | The music loop |

## Changing the details

All personal details live in **`js/config.js`**. Edit the values between quotes and upload the file again.

- **Celebrations** are the blocks inside `"EVENTS"`. `time` uses 24-hour format (`"19:30"`); leave it `""` to show "Time to follow". `side` is `"bride"` or `"groom"`. In `text`, `{bride}` and `{groom}` become the names.
- **Map links are optional.** Paste a Google Maps share link (`https://…`) into `"VENUE_MAP_URL"` or an event's `"map"`. Leave it `""` and the place shows as plain text.
- The page reads only this file for its details; nothing personal is written into the HTML.

> Everything in this repository is public. Never put passwords, keys or private contact details in it.

**Replacing a painting:** keep the same file name in `assets/art/`, and also replace its copy in `assets/art/phone/` (about 1000 px wide). If the new painting has a different shape, update its width and height in the `SIZE` list near the top of `js/main.js`.

## Preview on your computer

From the repository folder:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## Publishing

The site is served by **GitHub Pages** from the `main` branch: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**. Every change committed to `main` goes live within a minute or two.

## Third-party components

- Typefaces: Instrument Serif, Inter, Noto Serif Devanagari and Noto Serif Gujarati, via Google Fonts ([SIL Open Font License 1.1](https://openfontlicense.org)).
- [GSAP](https://gsap.com) and ScrollTrigger 3.12.5 (GSAP Standard License).
- [Lenis](https://github.com/darkroomengineering/lenis) 1.1.13 smooth scrolling (MIT License).

The two libraries are unmodified copies kept in `js/vendor/` (licences in `js/vendor/LICENSES.txt`), so the page does not depend on an outside service to open.
