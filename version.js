/* =========================================================================
   Business Data Stack — THE BUILD VERSION. This is the only place it is written down.

   Bump this string after ANY edit to index.html, styles.css, app.js,
   content/, or the icons. One edit here does all of the following:

     * index.html loads styles.css?v=<VERSION> and app.js?v=<VERSION>,
       so browsers cannot serve a stale stylesheet or script
     * app.js registers sw.js?v=<VERSION>, which is a different script URL
       from the previous build, so the browser always sees a new service
       worker and never sits on the old one
     * sw.js reads <VERSION> back off its own URL and uses it for the cache
       name, so activating the new worker deletes the whole old cache

   Use any string that changes: "9", "10", "2026-08-01", "2026-08-01b".
   ========================================================================= */
self.BUILD_VERSION = "3";
