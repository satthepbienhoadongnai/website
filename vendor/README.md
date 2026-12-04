# Vendor libraries

This version intentionally uses native CSS animations, IntersectionObserver, and vanilla JavaScript.
GSAP, ScrollTrigger, and Lenis are not required for the included `js/main.js`, so no fake or empty library files are included.

If you later decide to use the original GSAP/Lenis implementation, add the official minified distributions here and update `index.html` to load them before `js/main.js`.
