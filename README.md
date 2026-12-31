# NEXOR AIR

## Run locally
    python3 -m http.server 8000
Open http://localhost:8000. Phones need HTTPS, so use GitHub Pages.

## Deploy to GitHub Pages
1. Create a repository and upload these files to its root.
2. Settings > Pages > Deploy from a branch > main, /(root) > Save.
3. Open the https://USERNAME.github.io/REPO/ link.

## Gestures
- Motion: open palm shows the sculpture, fist hides it, spread thumb and index to scale, rotate wrist, two hands to resize.
- Control (this page only): index moves, pinch clicks, two fingers scroll, pinch with both hands to zoom.

## Sign mode limits
It is a nearest-example matcher, not Arabic Sign Language translation. No dataset, facial or body features, or trained model is included.
Before real use: get a licensed, documented dataset, train and validate a temporal model, and test with Deaf signers.

## Privacy
Video is processed on the device and never uploaded. Libraries and the model download from jsDelivr and Google.
Speech recognition may use the browser vendor's servers.
