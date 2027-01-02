# The Pat Buchanan Archives

An independent archive on Patrick J. Buchanan. Plain HTML, CSS, and JavaScript with no build step: GitHub Pages serves these files as they are.

## Files

- `index.html` is the home page. `videos.js` lists its videos and `hero.js` plays them through the VHS filter.
- `photo.js` gives the photo, book covers, logos, and stars their VHS look and movement.
- `bars.js` plays the convention hall video behind the highlighted section on the home page.
- `contents.js` moves the marker in the Biography page's table of contents.
- `tabs.js` runs the tabs on the Speeches, Other Writings and Appearances, and On Buchanan pages. Each heading and entry there carries `data-tab` and `data-sub`.
- `search.js` runs the search box on the list pages.
- `speech-….html` and `writing-….html` pages hold full texts, linked from `speeches.html` and `writings.html` with “Read here” or “Read & watch here.”
- `tape.js` plays the speech videos kept in `video/` and highlights each word as it is spoken, using the times in the `.json` file beside each video.
- `player.js` shows C-SPAN’s player on speech pages and starts it at the chosen second.
- `books.js` turns the seven essential books on the home page.
- `book-….html` are the pages for each book.
- `about.html`, `biography.html`, `speeches.html`, `books.html`, `writings.html` and `on-buchanan.html` are the other pages.
- `styles.css` is the look of every page. `site.js` adds the film grain and the scroll effect.
- `images/logo.svg` is the logo in the top bar and `images/icon.svg` is the browser tab icon.

## Adding a video

1. Trim it and save it as an `.mp4` in `video/`, with a still from it as a `.jpg`. Keep it under about 10 MB.
2. In `videos.js`, copy the block, paste it after the last one with a comma between them, and change the details. `end` is the second at which it starts to glitch out.

Videos play in order, each glitching into the next, then start over.

## After editing styles.css or a .js file

Each page loads these with a tag such as `styles.css?v=1a2b3c4d`. Change the tag on every page that uses the file, so browsers fetch the new copy instead of a saved one.

## Adding a speech, book, or writing

Copy an `<article>` block on that page, paste it in date order, and change the details. Links to other sites carry `target="_blank" rel="noopener"`, so they open in a new tab.

## Viewing it on your computer

Run `python3 -m http.server` in this folder and open http://localhost:8000. Opened straight from disk, the video plays without the VHS filter.
