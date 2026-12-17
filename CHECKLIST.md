# Checklist: 3D performance aur phone

Har change ke baad yeh checks karein. Jo check ho gaya, us ke aage tick lagayein.

## Chalane se pehle

- [ ] `npm test` ya `node tests/run-all.js` pass hote hain.
- [ ] `node tests/check.js` pass hota hai (file size aur links).
- [ ] `python3 -m http.server 8000` se game khulti hai.

## Desktop browser

- [ ] Game shuru hoti hai, Space ya Enter se.
- [ ] Left, Right, Jump, Pause, aur Restart keys kaam karte hain.
- [ ] Console mein koi error nahi (deprecation warning ke alawa).
- [ ] Resize karne par game nahi tootti aur canvas theek bhar jata hai.
- [ ] Tab badal kar wapas aane par game pause rehti hai.

## Performance

- [ ] Low quality par frame rate stable hai.
- [ ] High quality par bhi frame rate jitna mumkin ho utna smooth hai.
- [ ] 2 minute chalane ke baad memory nahi badhti (browser ke performance tab mein dekhein).
- [ ] Har frame mein naya mesh ya material nahi bana (code review).
- [ ] Shadows sirf medium aur high par on hain.
- [ ] Pixel ratio quality ki cap ke andar hai.

## Phone

- [ ] Portrait mode mein layout theek hai.
- [ ] Joystick neeche bayein taraf dikhta hai aur sahi chalta hai.
- [ ] Tap se jump aur start hota hai.
- [ ] Page scroll nahi hota jab game chal rahi ho.
- [ ] Phone ko lock karne par game pause hoti hai.
- [ ] Battery aur garmi: 5 minute chalane ke baad phone zyada garam nahi hota.

## Smooth movement

- [ ] Ball aur camera ki harkat chikni lagti hai (dhire sheeshe mein, rukaawat ke bina).
- [ ] Lane badalne par ball jhukta hai aur wapas seedha hota hai.
- [ ] Speed dheere badhti hai, achanak nahi.
- [ ] Coyote time: ledge se utarne ke baad thoda der tak jump chalta hai.
- [ ] Input buffer: jump thoda pehle dabane par bhi chalta hai.
- [ ] Coin par pop aur awaaz, crash par red flash.
- [ ] Bahut speed par speed lines dikhti hain.
- [ ] Lagatar slow frames par quality ek level kam hoti hai, aur Quality button par dikhta hai.
- [ ] Touch: Touch button se sensitivity badalti hai, aur joystick ka deadzone theek hai.
- [ ] Buttons kam se kam 44 px ke hain (phone par touch karke dekhein).

## Reduced motion

- [ ] Settings mein less motion on karne par camera ki halchal kam hoti hai.
- [ ] Less motion on hone par camera shake nahi hota, aur speed lines band hote hain.
- [ ] Menus ka fade band hota hai.

## Sound

- [ ] Sound on karne par pehla tap awaaz shuru karta hai (browser ki rule).
- [ ] Land par chhoti thud awaaz aati hai.
- [ ] Sound off karne par koi awaaz nahi aati.

## Release se pehle

- [ ] Kisi bhi file mein secret, token ya personal data nahi hai.
- [ ] Koi external link ya CDN nahi (vendor ki file ke alawa).
- [ ] README ka "Kya test nahi hua" wala hissa update hua hai.
