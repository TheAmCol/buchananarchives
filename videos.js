/* The videos on the home page. They play in this order, fading one into the next, then start over.
   To add one: put the .mp4 in the video/ folder, copy the block below, and change the details.

   src      the file
   poster   a still from it, shown while it loads
   start    second at which to begin (it fades in from here)
   end      second at which to begin fading out
   focus    which part to keep when the screen is a different shape: [across, down], 0 to 1
   caption  the line shown under the picture
*/
window.HERO_VIDEOS = [
  {
    src: "video/1996-new-hampshire.mp4",
    poster: "video/1996-new-hampshire.jpg",
    start: 0,
    end: 29.0,              // the posters go up here and cover his face
    focus: [0.5, 0.3],
    caption: "Primary night in Manchester, New Hampshire, February 20, 1996"
  }
];
