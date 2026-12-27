# Little Wonder World

A touch-first, ad-free family arcade for preschoolers, built with original art and music. Eight games: Sweetie Splash, Magic Art Studio, Feed the Dragon, Rainbow Racers, Little Pet Paradise, Rainbow Dress-Up, Little Wonder Bakery, and Little Ocean Adventure. The pet and dress-up studios are original, local-only creative playrooms. Up to six local player profiles keep stars, artwork, pets, outfits, bakery treats and ocean discoveries separate. The original profile retains existing saves. All progress stays on the device; no accounts, analytics or server.

## Play / deploy

Enable GitHub Pages in Settings → Pages → Deploy from a branch → main → / (root). Open the resulting HTTPS URL. To install on iPad, open Safari, tap Share → Add to Home Screen. Tap Enable tilt in Rainbow Racers and allow motion access if prompted; arrows are always available. The game is designed for both portrait and landscape. Audio starts on a user interaction; independent controls are in the header. Each adventure has an original music loop, with a home soundtrack. Offline play is available after the service worker finishes caching the initial visit.

## Developers

No build or package dependencies. Run `python3 -m http.server 8000` from the root for local preview. Browser motion access requires HTTPS (or a supported secure local origin). For future asset changes, update the service worker cache name. The web app stores progress and artwork in localStorage; clearing browser website data clears saved art and progress. Profiles are device-local, not synchronized between iPads.

## Ocean exploration and dress-up gestures (v19)

Explore three panoramic underwater habitats, discover twelve animated ocean friends, hunt for treasures, and personalize an aquarium. Existing ocean discoveries are preserved. Wave, blow a kiss and dance use distinct rendered poses across the twelve outfits, rather than reusing the idle bounce. Original audio effects and all new assets are available offline after caching.

### Boutique motion (v20)

The wave, kiss and dance now use an articulated textured body mesh with independent wrist, arm, lifted leg, head and garment movement. Eased pose transitions, a planted neutral dance beat, and independent expression animation replace abrupt pose switching. A WebGL mesh uses a single draw call with a Canvas 2D fallback.
