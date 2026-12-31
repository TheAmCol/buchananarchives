/* The videos on the home page. They play in this order, one glitching into the next, then start over.
   To add one: put the .mp4 in the video/ folder, copy the block below, and change the details.

   src      the file
   poster   a still from it, shown while it loads
   start    second at which to begin (it glitches in from here)
   end      second at which to begin glitching out
   focus    which part to keep when the screen is a different shape: [across, down], 0 to 1
   sound    set to false if the file has no sound, which hides the sound button
   caption  the line shown under the picture
*/
window.HERO_VIDEOS = [
  {
    src: "video/1996-new-hampshire-sound.mp4",
    poster: "video/1996-new-hampshire.jpg",
    start: 0,
    end: 29.0,              // the posters go up here and cover his face
    sound: true,
    focus: [0.5, 0.3],
    caption: "Primary night in Manchester, New Hampshire, February 20, 1996"
  }
];
