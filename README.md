# Atheef dan Matematik 🧟🎯 (Atheef and Math)

A first-person shooter for practising primary-school maths (KSSR Standard 1–6), in **English and Bahasa Melayu**.

Permainan tembak orang-pertama untuk belajar matematik sekolah rendah (KSSR Tahun 1–6), dalam **Bahasa Inggeris dan Bahasa Melayu**.

## How to play / Cara bermain
- A question appears at the top. Numbered targets float ahead. **Shoot the right answer.**
- Shoot a **wrong** answer and that target becomes a **zombie** with a health bar. Zombies get more health at higher levels. Some zombies (orange shirt 🏃) **run**.
- Every 5 correct answers you reach a new **level**. A cutscene plays and the world changes: Graveyard → Kampung → Desert → Snow → City → Volcano.
- Atheef is your host. He talks in a speech bubble and can read lines aloud.

## Coins, weapons, rewards / Duit, senjata, ganjaran
- **Streak ×3** (3 right answers in a row) gives coins: 10, then 20, 30 … up to 50. Killing a zombie also gives coins.
- **Weapon shop:** Pistol (free), Bubble Gun 40, Bow 80, SMG 150, Laser Gun 260, Sniper 400, Bomb 600.
  - Bubble slows zombies. Laser pierces through every zombie in a line. Bomb explodes on a whole group.
- **Daily login streak:** coins for days 1–6, and a free weapon on day 7.
- **High scores:** top 10, saved on the phone.

## Topics / Topik
Multiply, divide, add, subtract, fractions, or a mix of all, matched to the chosen Standard (1–6).
Difficulty: Easy (no timer), Medium, Hard.

## Controls / Kawalan
- **Phone:** tilt the phone (gyro) or swipe to aim, and press **FIRE**. Use the weapon button to switch guns. ⌖ re-centres the view.
- **Computer:** click the screen, use the mouse to aim, and click or press Space to fire. Press Q or 1–7 to change weapon, and Esc or P to pause.
- **⚙ Settings:** language, sensitivity, gyro, invert axes, aim assist, sound, Atheef's voice, and read questions aloud.

## Install on Android
Every push builds `AtheefMatematik.apk` in GitHub Actions and attaches it to the **apk-latest** release.
A fixed signing key (`android-debug.keystore`) lets new versions install over old ones.

## Code
- `www/index.html`: screens and styles
- `www/js/main.js`: game loop, cutscenes, shop, scores, daily reward
- `www/js/i18n.js`: all English and Malay text
- `www/js/questions.js`: question generators
- `www/js/data.js`: weapons, prices, zombie health, rewards
- `www/js/world.js`: the six worlds
- `www/js/weapons3d.js`: weapon models

## Run locally
```
python3 -m http.server -d www 8000
# open http://localhost:8000
```
