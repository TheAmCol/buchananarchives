# The Pat Buchanan Archives

A sourced reference site on Patrick J. Buchanan. Plain HTML, CSS and JavaScript with no build step: GitHub Pages serves these files as they are.

## Files

- `index.html` is the home page. `videos.js` lists its videos and `hero.js` plays them through the VHS filter.
- `photo.js` pixelates the photo and book covers on the home page and makes them glitch now and then.
- `books.js` turns the three books on the home page.
- `about.html`, `biography.html`, `speeches.html`, `books.html` and `writings.html` are the other pages.
- `styles.css` is the look of every page. `site.js` adds the film grain and the scroll effect.
- `images/logo.svg` is the logo in the top bar and `images/icon.svg` is the browser tab icon.

## Adding a video

1. Trim it, remove the sound, and save it as an `.mp4` in `video/`, with a still from it as a `.jpg`. Keep it under about 10 MB.
2. In `videos.js`, copy the block, paste it after the last one with a comma between them, and change the details. `end` is the second at which it starts to fade out.

Videos play in order, each fading into the next, then start over.

## After editing styles.css or a .js file

Each page loads these with a tag such as `styles.css?v=1a2b3c4d`. Change the tag on every page that uses the file, so browsers fetch the new copy instead of a saved one.

## Adding a speech, book or writing

Copy an `<article class="entry">` block on that page, paste it in date order, and change the details.

## Viewing it on your computer

Run `python3 -m http.server` in this folder and open http://localhost:8000. Opened straight from disk, the video plays without the VHS filter.
