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
- Touch sensitivity: screen par `Touch:` button se relaxed, normal, ya sensitive chun sakte hain. Buttons ka size kam se kam 44 px hai.
- Settings: quality (low, medium, high), sound on ya off, less motion, aur touch sensitivity. Yeh saved rehti hain.

## Files kahan hain

- `index.html`: page ka dhancha aur script ka order.
- `css/style.css`: layout aur buttons ki shape.
- `js/rules.js`: game ke rules (gravity, speed, crash, coins). Yeh pure logic hai, is liye test karna aasan hai.
- `js/track.js`: track kaise bane, yeh seed aur row number se banta hai.
- `js/physics.js`: chhote physics helpers.
- `js/art.js`: 3D cheezein (ball, blocks, trees, coins, light) jo procedural tareeke se bani hain.
- `js/config.js`: sab tuning numbers ek hi object (`G3Config`) mein. Har group ke saath Hinglish note hai.
- `js/camera.js`: camera ball ke peeche chalta hai, damped follow, FOV aur bank ke saath.
- `js/feel.js`: squash, dust, coin pop, red flash aur speed lines. Sab pool mein bante hain.
- `js/input.js`: keyboard aur touch input, deadzone aur sensitivity ke saath.
- `js/audio.js`: chhoti awazein jo browser mein banti hain, koi audio file nahi.
- `js/loop.js`: fixed time step wala game loop, drawing ka blend, aur quality ka check.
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

## Smooth movement aur feel

- Game ki logic har 1/60 second par chalti hai. Drawing do steps ke beech blend karti hai, is liye ball aur camera ki harkat chikni dikhti hai.
- Camera ball ko damped tareeke se follow karta hai aur thoda aage dekhta hai. Speed badhne par FOV thoda chauda hota hai.
- Lane badalne par ball thoda jhukta hai aur camera thoda bank karta hai. Lane ek spring se aahista rukti hai, jhatke ke bina.
- Speed ek limit ke saath dheere badhti hai, achanak nahi.
- Jump mein coyote time hai (ledge se utarne ke baad thoda waqt) aur input buffer hai (jump thoda pehle dabaya ho to bhi chalta hai).
- Crash ka check thoda forgiving hai, to kinaron par chhoti takkar game over nahi karti.
- Coin uthane par pop aur awaaz, crash par red flash, aur bahut speed par speed lines dikhti hain. Ball utarne par chhoti squash bhi hoti hai.
- Less motion on ho to camera shake, speed lines aur flash bahut kam ho jaate hain. Camera shake sirf tab hota hai jab less motion off ho.
- Touch par joystick ka deadzone hai, taake chhoti halchal lane na badle. Sensitivity Touch button se badli ja sakti hai.
- Menus ka fade chhota hai, aur less motion par band ho jaata hai.

## Tuning values kahan hain

Sab tuning numbers `js/config.js` mein ek hi object `G3Config` ke andar hain. Har line ke saath Hinglish mein likha hai ki woh kya karti hai. Main groups:

- `loop`: logic step ka size, frame gap, aur quality kab kam ho.
- `rules`: gravity, jump, coyote time, input buffer, speed, lane spring, aur crash ka hitbox.
- `camera`: follow ki speed, aage dekhna, FOV, bank, aur shake.
- `feel`: tilt, squash, dust, coin pop, flash, speed lines, aur effect pool ka size.
- `input`: deadzone, drag ki doori, aur sensitivity ke levels.

Koi number badlein to `npm test` chalayein. Tests jaanchte hain ki game ki basic cheezein abhi bhi sahi chalti hain.

## Quality apne aap kam hoti hai

Agar frames lagatar 3 second tak slow rahein (40 fps se kam), to quality ek level kam ho jaati hai, aur yeh save ho jaati hai. Quality button se dobara badal sakte hain. Yeh check sirf game chalne ke dauran hota hai, pause ya game over par nahi.

## First-load size

Pehli baar page khulne par lagbhag 190 KB (gzip) download hota hai, jis mein three.js ki file lagbhag 168 KB hai. Yeh `node tests/check.js` se naap ke likha gaya hai, aur budget 256 KB gzip hai.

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

- Frame rate (fps) ka koi number naapa nahi gaya. Is liye koi fps number nahi likha ja sakta.
- Smooth movement, camera, flash, speed lines, aur quality ka automatic drop asli browser mein dekhe nahi gaye.
- Land ki awaaz asli speakers par suni nahi gayi.
- Headless browser is sandbox mein nahi chal paya, is liye screen par koi visual check nahi hua.

Tests jo chalte hain: rules, physics, track, save, loop, motion (spring, speed ramp, buffer, coyote, blend, frame gap, governor), aur ek smoke test jo game files ko sandbox mein chalata hai. Smoke test asli browser ki jagah nahi leta.

## Console warning

Browser console mein ek deprecation warning aa sakti hai jab three.js load hoti hai. Yeh three.js ki is version ki single-file build ki wajah se hai, aur game ko is se koi nuqsaan nahi hota. Details `vendor/README.txt` mein hain.

## Portal ke baare mein

Yeh repo sirf seekhne aur practice ke liye hai. Ise kisi game portal par submit nahi kiya gaya hai, aur jab tak aap khud nahi kehte, koi bhi live link nahi banaya gaya. Agar kisi portal par daalna ho, to pehle uske rules padhein, aur file size aur loading ki limits check karein.

## License

MIT. Dekhein `LICENSE` file.
