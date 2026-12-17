# Web 3D Game Starter (Lane Runner)

Yeh ek chhota 3D web game ka starter hai. Ball lanes mein bhaagti hai, blocks se bachna hota hai, aur coins ikattha karne hain. Yeh sirf seekhne ke liye hai. Ise kisi game portal par submit nahi kiya gaya.

Game browser mein chalti hai. Iske liye koi server ya install ki zarurat nahi, bas ek chhota local server chahiye.

## Kaise chalayein

1. Is folder mein terminal kholen.
2. Yeh command chalayein:

```
python3 -m http.server 8000
```

3. Browser mein `http://localhost:8000` kholen.
4. Space dabayein, ya phone par screen par tap karein, to game shuru ho jayegi.

Agar `npm` installed hai to `npm start` bhi same kaam karta hai. Tests chalane ke liye `npm test` likhein.

## Controls

- Left aur Right: Arrow keys, ya A aur D.
- Jump: Space, Arrow Up, ya W.
- Pause: P ya Escape.
- Restart: R.
- Phone par: screen ke neeche bayein taraf joystick se lane badlein, aur baaki screen par tap karke jump karein.
- Settings: quality (low, medium, high), sound on ya off, aur less motion. Yeh saved rehti hain.

## Files kahan hain

- `index.html`: page ka dhancha aur script ka order.
- `css/style.css`: layout aur buttons ki shape.
- `js/rules.js`: game ke rules (gravity, speed, crash, coins). Yeh pure logic hai, is liye test karna aasan hai.
- `js/track.js`: track kaise bane, yeh seed aur row number se banta hai.
- `js/physics.js`: chhote physics helpers.
- `js/art.js`: 3D cheezein (ball, blocks, trees, coins, light) jo procedural tareeke se bani hain.
- `js/camera.js`: camera ball ke peeche chalta hai.
- `js/input.js`: keyboard aur touch input.
- `js/audio.js`: chhoti awazein jo browser mein banti hain, koi audio file nahi.
- `js/loop.js`: fixed time step wala game loop.
- `js/save.js`: best score aur settings ko browser storage mein rakhna.
- `js/platform.js`: khaali stubs. Yahan portal ke functions baad mein lag sakte hain.
- `js/main.js`: sab ko jodne wali file.
- `vendor/three.min.js`: three.js library ki ek hi file. Iska version aur note `vendor/README.txt` mein hai.
- `docs/PLAN.md`: 3 game ideas aur first pick ka plan.
- `CHECKLIST.md`: 3D performance aur phone ke checks.

## Naya scene, level, ya model kaise add karein

- Naya level: `js/track.js` mein row ka rule badlein. Blocks aur coins ka pattern wahin banta hai. Tests `tests/track.test.js` mein hain, un ko chalayein.
- Naya model: `js/art.js` mein naya mesh function banayein, phir us ko `build` ke andar scene mein add karein. Chhoti shapes (box, sphere, cone) use karein, kyunki yeh game ke liye kaafi hain.
- Naya scene: abhi ek hi scene hai. Naya scene banane ke liye `js/main.js` ke state flow (ready, running, paused, over) mein nayi state add karein aur `js/rules.js` mein uske rules likhein.

## Performance ke niyam

- Har frame mein naya mesh ya material na banayein. Art file mein pool use hota hai, isi tarah rakhein.
- Shadows aur pixel ratio quality setting se chalte hain. Naya kuch add karein to low quality par bhi check karein.
- Geometry aur material dobara use karein.
- Game logic ko fixed step mein rakhein, taake frame rate ke saath game ki speed na badle.

## Kya test nahi hua

Yeh cheezein abhi tak test nahi hui hain. Inhe khud check karna hoga:

- Asli browser mein (Chrome, Firefox, Safari ke alag alag versions).
- Asli GPU par, khaaskar purane laptops par.
- Asli phone par, touch joystick aur screen size ke saath.
- Lamba time (10 minute ya zyada) chalane par memory aur frame rate.

Tests jo chalte hain: rules, physics, track, save, loop, aur ek smoke test jo game files ko sandbox mein chalata hai. Smoke test asli browser ki jagah nahi leta.

## Console warning

Browser console mein ek deprecation warning aa sakti hai jab three.js load hoti hai. Yeh three.js ki is version ki single-file build ki wajah se hai, aur game ko is se koi nuqsaan nahi hota. Details `vendor/README.txt` mein hain.

## Portal ke baare mein

Yeh repo sirf seekhne aur practice ke liye hai. Ise kisi game portal par submit nahi kiya gaya hai, aur jab tak aap khud nahi kehte, koi bhi live link nahi banaya gaya. Agar kisi portal par daalna ho, to pehle uske rules padhein, aur file size aur loading ki limits check karein.

## License

MIT. Dekhein `LICENSE` file.
