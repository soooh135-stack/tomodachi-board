# TOMODACHI Mentor Board

Bilingual (한국어 / English) mentor board for the TOMODACHI apprenticeship. Static page on GitHub Pages, Google sign-in + Firestore via Firebase.

- `python3 build.py` assembles `index.html` from the `_*` parts.
- `config.js` holds the Firebase web config.
- No student data lives in this repo; it is stored in Firestore behind security rules.
