# Still · Zen Garden Control

Static GitHub Pages controller. Open the Garden, Patterns, Studio, Light and Connect tabs. Existing drawing, pause, home, smooth and LED request formats are preserved.

The Garden view loads `assets/garden.stl.gz` (losslessly compressed STL), the original uploaded as-built assembly (500,686 triangles). Three.js is vendored so the viewer does not depend on a third-party CDN. Orbit with a pointer/touch; zoom with scroll/pinch; arrow keys rotate; Reset view restores the camera. Sand surface can be hidden to inspect the mechanism. The sand and animated ball are overlays; the STL itself is an unsegmented assembly.

## ESP32 connection

Enter the existing device address in Connect. Commands use the existing POST endpoints with JSON bodies and `Content-Type: text/plain`. The device must provide CORS. HTTPS Pages to local HTTP also depends on browser local-network permissions. Hardware must be on the user's accessible network; a remote browser cannot verify it.

Live position polls `GET /api/status`, initially about twice per second, with backoff on errors. Supported examples:

```json
{"position_mm":{"x":54,"y":-27}}
```

Also accepts `position` or `ball` objects with `x_mm`/`y_mm` or `x`/`y`, or top-level `x_mm`/`y_mm`. Values must be finite numbers in millimeters, centered at the garden origin. Invalid or out-of-bounds data is rejected. Coordinates expire after 2.5 seconds. No coordinates means a clearly labeled preview, never a claim of measured motion. The site's existing 270 mm command radius is preserved; normalized coordinates map onto the STL's approximately 145 mm sand disk. Physical scale/orientation should be calibrated against firmware before relying on registration accuracy. No undocumented motor-step conversion is assumed.

## Environmental sound

Light → Enable microphone requests browser microphone permission. RMS audio level controls the glow. Audio is processed locally, never recorded/uploaded, and never connected to speaker output. Sensitivity adjusts response. Stop releases the microphone. Physical reactive lighting is a separate opt-in and sends solid-color brightness through the existing `/api/led` schema, at most four times per second with one request in flight. It restores selected lighting when stopped. It needs the page open and browser active; standalone operation requires a microphone wired to the ESP32 and matching firmware.

## Validation

`npm ci && npm test` runs DOM/command tests for tabs, pattern selection, ESP32 payload compatibility, telemetry validation, telemetry opt-out, microphone availability and pause commands. 3D rendering and device/microphone behavior also require browser checks and actual hardware.

Three.js license: `vendor/THREE-LICENSE.txt`.
