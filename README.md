# Colour studio

Hair colour try-on demo: shades, mixing, highlight styles, treatment suggestions and a client plan. Photos are processed on the device and are not uploaded.

Run locally: `python3 -m http.server 3000`, then open http://localhost:3000

- `data.js`: shades and treatments
- `engine.js`: colouring
- `app.js`: screens and buttons
- `lib/`: Google MediaPipe Tasks Vision 1.4.0 (Apache 2.0) and its hair segmentation model
