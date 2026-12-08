/* Gifted Minds Scholars — Scholar Zone
   Games: Word Balloons, Feed the Animal (fruit math), Letter Safari, Flashcards, Reading Log, My Zoo.
   Progress is stored only on this device (localStorage). No accounts, no tracking. */
(() => {
  'use strict';
  const app = document.getElementById('sz-app');
  if (!app) return;

  // ---------- storage ----------
  const KEY = 'gms-scholar-zone-v1';
  let memory = null;
  const load = () => {
    try { const v = localStorage.getItem(KEY); if (v) return JSON.parse(v); } catch (e) { /* storage blocked */ }
    return memory || { active: null, scholars: [] };
  };
  let S = load();
  const save = () => { memory = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* keep in memory */ } };
  const fix = (s) => {
    if (!s) return s;
    const d = { stars: 0, words: {}, wordRounds: 0, mathRounds: 0, popRounds: 0, safariRounds: 0, perfect: 0, bestCombo: 0, books: [], days: {}, badges: {}, zooSeen: 1 };
    Object.keys(d).forEach((k) => { if (s[k] === undefined) s[k] = d[k]; });
    return s;
  };

  // ---------- helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const cur = () => fix(S.scholars.find((s) => s.id === S.active));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const GRADES = [['prek', 'Pre-K'], ['k', 'Kindergarten'], ['1', '1st grade'], ['2', '2nd grade'], ['3', '3rd grade'], ['4', '4th grade'], ['5', '5th grade']];
  const gradeName = (g) => (GRADES.find((x) => x[0] === g) || [, ''])[1];
  const young = (g) => g === 'prek' || g === 'k';
  const AVATARS = ['🦉', '🦊', '🐻', '🐼', '🦁', '🐯', '🐸', '🐙', '🦄', '🐢', '🐝', '🚀'];

  // Dolch sight words by level, plus upper-elementary challenge words
  const W = {
    prePrimer: 'a and away big blue can come down find for funny go help here I in is it jump little look make me my not one play red run said see the three to two up we where yellow you',
    primer: 'all am are at ate be black brown but came did do eat four get good have he into like must new no now on our out please pretty ran ride saw say she so soon that there they this too under want was well went what white who will with yes',
    first: 'after again an any as ask by could every fly from give going had has her him his how just know let live may of old once open over put round some stop take thank them then think walk were when',
    second: "always around because been before best both buy call cold does don't fast first five found gave goes green its made many off or pull read right sing sit sleep tell their these those upon us use very wash which why wish work would write your",
    third: 'about better bring carry clean cut done draw drink eight fall far full got grow hold hot hurt if keep kind laugh light long much myself never only own pick seven shall show six small start ten today together try warm',
    challenge: 'although answer area become believe between brought built busy caught certain country decided different during early enough explain famous finally friend important island knowledge language measure minute notice ocean people question receive remember special straight thought through usually weather whole',
  };
  const split = (s) => s.split(' ');
  const WORDS = {
    prek: split(W.prePrimer), k: split(W.prePrimer + ' ' + W.primer), 1: split(W.primer + ' ' + W.first),
    2: split(W.second), 3: split(W.third), 4: split(W.third + ' ' + W.challenge), 5: split(W.challenge),
  };

  // Pictures for Letter Safari
  const ITEMS = [
    ['ant', '🐜'], ['bat', '🦇'], ['bear', '🐻'], ['bee', '🐝'], ['cat', '🐱'], ['cow', '🐮'], ['crab', '🦀'], ['deer', '🦌'], ['dog', '🐶'], ['duck', '🦆'],
    ['fish', '🐟'], ['fox', '🦊'], ['frog', '🐸'], ['goat', '🐐'], ['hen', '🐔'], ['lion', '🦁'], ['owl', '🦉'], ['pig', '🐷'], ['seal', '🦭'], ['wolf', '🐺'],
    ['snail', '🐌'], ['sheep', '🐑'], ['horse', '🐴'], ['mouse', '🐭'], ['panda', '🐼'], ['shark', '🦈'], ['snake', '🐍'], ['tiger', '🐯'], ['whale', '🐳'], ['zebra', '🦓'],
    ['koala', '🐨'], ['camel', '🐫'], ['hippo', '🦛'], ['llama', '🦙'], ['monkey', '🐵'], ['rabbit', '🐰'], ['turtle', '🐢'], ['parrot', '🦜'], ['penguin', '🐧'], ['dolphin', '🐬'],
    ['octopus', '🐙'], ['giraffe', '🦒'], ['unicorn', '🦄'], ['elephant', '🐘'], ['kangaroo', '🦘'], ['flamingo', '🦩'], ['butterfly', '🦋'], ['crocodile', '🐊'], ['dinosaur', '🦕'], ['ladybug', '🐞'],
    ['hedgehog', '🦔'], ['peacock', '🦚'], ['pear', '🍐'], ['kiwi', '🥝'], ['lemon', '🍋'], ['apple', '🍎'], ['mango', '🥭'], ['peach', '🍑'], ['grapes', '🍇'], ['melon', '🍈'],
    ['cherry', '🍒'], ['banana', '🍌'], ['orange', '🍊'], ['carrot', '🥕'], ['coconut', '🥥'], ['pineapple', '🍍'], ['strawberry', '🍓'], ['watermelon', '🍉'], ['corn', '🌽'], ['avocado', '🥑'],
    ['broccoli', '🥦'], ['tomato', '🍅'], ['potato', '🥔'], ['pumpkin', '🎃'], ['mushroom', '🍄'], ['nest', '🪺'], ['jam', '🍯'], ['van', '🚐'], ['yoyo', '🪀'], ['rocket', '🚀'],
  ].filter(([, e]) => e !== '🪺' && e !== '🍯'); // keep only widely supported, unambiguous pictures
  // pictures whose first sound matches the letter name (no sh/ch/wh, soft g, long u, "ow")
  const STARTS = ITEMS.filter(([w]) => !/^(sh|ch|wh|th)/.test(w) && !['giraffe', 'owl', 'unicorn', 'octopus', 'avocado', 'ant', 'elephant'].includes(w));

  // Hungry animals for Feed the Animal
  const EATERS = [
    { a: '🐵', name: 'Momo the Monkey', food: '🍌', foods: 'bananas', many: 'monkeys' },
    { a: '🐰', name: 'Bella the Bunny', food: '🥕', foods: 'carrots', many: 'bunnies' },
    { a: '🐘', name: 'Ellie the Elephant', food: '🍉', foods: 'watermelons', many: 'elephants' },
    { a: '🦜', name: 'Pip the Parrot', food: '🍒', foods: 'cherries', many: 'parrots' },
    { a: '🐻', name: 'Benny the Bear', food: '🍎', foods: 'apples', many: 'bears' },
    { a: '🐹', name: 'Hammy the Hamster', food: '🌽', foods: 'corn cobs', many: 'hamsters' },
    { a: '🦒', name: 'Gigi the Giraffe', food: '🍐', foods: 'pears', many: 'giraffes' },
    { a: '🐨', name: 'Kiki the Koala', food: '🍓', foods: 'strawberries', many: 'koalas' },
  ];

  // My Zoo: a new friend unlocks as stars grow
  const ZOO = [
    ['🐶', 'Puppy', 'Dogs can smell thousands of times better than people!'],
    ['🐱', 'Kitty', 'Cats spend about two-thirds of the day sleeping.'],
    ['🐰', 'Bunny', 'A rabbit’s teeth never stop growing!'],
    ['🐸', 'Frog', 'Frogs drink water through their skin.'],
    ['🐢', 'Turtle', 'Some tortoises can live more than 100 years!'],
    ['🦆', 'Duck', 'Ducks have waterproof feathers.'],
    ['🐷', 'Piggy', 'Pigs are very smart and can learn their own names.'],
    ['🐮', 'Cow', 'Cows like to stay close to their best friends.'],
    ['🐔', 'Hen', 'A hen can lay almost one egg every day.'],
    ['🐴', 'Horse', 'Horses can sleep standing up!'],
    ['🐑', 'Sheep', 'Sheep can remember the faces of their friends.'],
    ['🦊', 'Fox', 'Foxes curl their fluffy tails around them like a blanket.'],
    ['🐻', 'Bear', 'Bears can smell food from miles away.'],
    ['🐼', 'Panda', 'Pandas spend about half the day eating bamboo!'],
    ['🐨', 'Koala', 'Koalas can sleep up to 20 hours a day.'],
    ['🐵', 'Monkey', 'Monkeys use their tails to help them climb and balance.'],
    ['🦁', 'Lion', 'A lion’s roar can be heard 5 miles away!'],
    ['🐯', 'Tiger', 'No two tigers have the same stripes.'],
    ['🦓', 'Zebra', 'Baby zebras can walk less than an hour after they are born.'],
    ['🦒', 'Giraffe', 'Giraffes are the tallest animals on Earth.'],
    ['🐘', 'Elephant', 'Elephants use their trunks to smell, drink and say hello.'],
    ['🦛', 'Hippo', 'Hippos can hold their breath underwater for about 5 minutes.'],
    ['🐧', 'Penguin', 'Penguins can’t fly, but they are amazing swimmers.'],
    ['🐬', 'Dolphin', 'Dolphins call each other with special whistles, like names.'],
    ['🐳', 'Whale', 'The blue whale is the biggest animal that ever lived.'],
    ['🐙', 'Octopus', 'An octopus has three hearts and eight arms!'],
    ['🦋', 'Butterfly', 'Butterflies taste with their feet.'],
    ['🐝', 'Bee', 'Bees dance to show their friends where the flowers are.'],
    ['🐞', 'Ladybug', 'Ladybugs help gardens by eating tiny pests.'],
    ['🦉', 'Owl', 'Owls can turn their heads almost all the way around.'],
    ['🦜', 'Parrot', 'Some parrots can copy words that people say.'],
    ['🦩', 'Flamingo', 'Flamingos are pink because of the food they eat.'],
    ['🐊', 'Crocodile', 'Crocodiles lived at the same time as the dinosaurs.'],
    ['🦘', 'Kangaroo', 'Baby kangaroos, called joeys, ride in their mom’s pouch.'],
    ['🦔', 'Hedgehog', 'Hedgehogs roll into a spiky ball to stay safe.'],
    ['🦕', 'Dinosaur', 'Some dinosaurs were longer than two school buses!'],
    ['🦄', 'Unicorn', 'Unicorns are make-believe, but you can imagine anything!'],
  ];
  const zooAt = (i) => (i === 0 ? 0 : Math.round(10 * i + 2 * i * i));
  const zooCount = (s) => ZOO.filter((_, i) => s.stars >= zooAt(i)).length;

  // ---------- badges ----------
  const streak = (s) => {
    let n = 0; const d = new Date();
    const active = (k) => s.days[k] && (s.days[k].words || s.days[k].math || s.days[k].read);
    if (!active(dayKey(d))) d.setDate(d.getDate() - 1);
    while (active(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
  const mastered = (s) => Object.values(s.words).filter((c) => c >= 2).length;
  const BADGES = [
    { id: 'first', icon: '🌟', name: 'First Step', desc: 'Finish your first activity', test: (s) => s.wordRounds + s.mathRounds + s.popRounds + s.safariRounds + s.books.length >= 1 },
    { id: 'pop1', icon: '🎈', name: 'Balloon Popper', desc: 'Finish a Word Balloons game', test: (s) => s.popRounds >= 1 },
    { id: 'words1', icon: '🔤', name: 'Word Explorer', desc: 'Finish a flashcard round', test: (s) => s.wordRounds >= 1 },
    { id: 'safari1', icon: '🧭', name: 'Safari Explorer', desc: 'Finish a Letter Safari', test: (s) => s.safariRounds >= 1 },
    { id: 'words25', icon: '🧙', name: 'Word Wizard', desc: 'Master 25 sight words', test: (s) => mastered(s) >= 25 },
    { id: 'words50', icon: '👑', name: 'Word Royalty', desc: 'Master 50 sight words', test: (s) => mastered(s) >= 50 },
    { id: 'math1', icon: '🍌', name: 'Animal Feeder', desc: 'Finish a Feed the Animal game', test: (s) => s.mathRounds >= 1 },
    { id: 'perfect', icon: '💯', name: 'Perfect Score', desc: 'Get 10 out of 10 in math', test: (s) => s.perfect >= 1 },
    { id: 'math10', icon: '🧮', name: 'Math Star', desc: 'Finish 10 math games', test: (s) => s.mathRounds >= 10 },
    { id: 'combo5', icon: '⚡', name: 'Combo Champ', desc: 'Get 5 right in a row', test: (s) => s.bestCombo >= 5 },
    { id: 'book1', icon: '📖', name: 'Bookworm', desc: 'Log your first book', test: (s) => s.books.length >= 1 },
    { id: 'book5', icon: '📚', name: 'Page Turner', desc: 'Read 5 books', test: (s) => s.books.length >= 5 },
    { id: 'book10', icon: '🏅', name: 'Super Reader', desc: 'Read 10 books', test: (s) => s.books.length >= 10 },
    { id: 'book25', icon: '🏆', name: 'Reading Champion', desc: 'Read 25 books', test: (s) => s.books.length >= 25 },
    { id: 'book50', icon: '🎓', name: 'Gifted Reader', desc: 'Read 50 books', test: (s) => s.books.length >= 50 },
    { id: 'streak3', icon: '🔥', name: 'On Fire', desc: 'Practice 3 days in a row', test: (s) => streak(s) >= 3 },
    { id: 'streak7', icon: '🌈', name: 'Week Warrior', desc: 'Practice 7 days in a row', test: (s) => streak(s) >= 7 },
    { id: 'allthree', icon: '🦸', name: 'Super Scholar', desc: 'Do all 3 practices in one day', test: (s) => Object.values(s.days).some((d) => d.words && d.math && d.read) },
    { id: 'zoo10', icon: '🦒', name: 'Zookeeper', desc: 'Collect 10 zoo friends', test: (s) => zooCount(s) >= 10 },
    { id: 'stars100', icon: '✨', name: '100 Stars', desc: 'Collect 100 stars', test: (s) => s.stars >= 100 },
  ];

  // ---------- sound (synthesized, no files) ----------
  let AC = null;
  const ac = () => { if (S.mute) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } };
  const tone = (f, t = 0, dur = 0.15, type = 'sine', vol = 0.18, slide) => {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(); const g = c.createGain(); const at = c.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(c.destination); o.start(at); o.stop(at + dur + 0.05);
  };
  const noise = (dur = 0.12, vol = 0.25) => {
    const c = ac(); if (!c) return;
    const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const src = c.createBufferSource(); const g = c.createGain(); g.gain.value = vol; src.buffer = b; src.connect(g).connect(c.destination); src.start();
  };
  const sfx = {
    tap: () => tone(880, 0, 0.06, 'triangle', 0.08),
    right: () => { tone(660, 0, 0.12, 'triangle'); tone(990, 0.09, 0.2, 'triangle'); },
    wrong: () => tone(260, 0, 0.25, 'sine', 0.14, 150),
    pop: () => { noise(0.1, 0.3); tone(1200, 0, 0.08, 'square', 0.05, 2400); },
    chomp: () => { tone(180, 0, 0.07, 'square', 0.08); tone(150, 0.11, 0.07, 'square', 0.08); },
    combo: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.14, 'triangle', 0.12)),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, i === 5 ? 0.5 : 0.16, 'triangle', 0.14)),
    unlock: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.22, 'sine', 0.13)),
  };

  // ---------- speech ----------
  let voice = null;
  const pickVoice = () => {
    try {
      const vs = speechSynthesis.getVoices().filter((v) => /^en(-|_)/i.test(v.lang));
      voice = vs.find((v) => /samantha|google us english|aria|jenny|zira|female/i.test(v.name)) || vs.find((v) => /en-US/i.test(v.lang)) || vs[0] || null;
    } catch (e) { /* no voices */ }
  };
  const canSpeak = 'speechSynthesis' in window;
  if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  const say = (text, rate = 0.85) => {
    if (!canSpeak || S.mute) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = rate; u.pitch = 1.1; if (voice) u.voice = voice; speechSynthesis.speak(u); } catch (e) { /* no speech */ }
  };

  // ---------- effects ----------
  const confetti = () => {
    if (reduced) return;
    const box = document.createElement('div'); box.className = 'sz-confetti'; box.setAttribute('aria-hidden', 'true');
    const colors = ['#d9a63a', '#14245c', '#1f7a78', '#c4573a', '#6b4a8a', '#f1d48c', '#ff8fa3', '#7ed6a5'];
    for (let i = 0; i < 80; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + '%'; p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 0.4 + 's'; p.style.animationDuration = 1.6 + Math.random() * 1.2 + 's';
      if (i % 3 === 0) p.style.borderRadius = '50%';
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
  };
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const burst = (el, chars = ['⭐', '✨', '💛', '🌟']) => {
    if (reduced || !el) return;
    const [x, y] = center(el);
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('span'); p.className = 'sz-spark'; p.textContent = pick(chars); p.setAttribute('aria-hidden', 'true');
      p.style.left = x + 'px'; p.style.top = y + 'px'; document.body.appendChild(p);
      const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.5; const d = 60 + Math.random() * 60;
      p.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1.1)`, opacity: 0 }], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
    }
  };
  const fly = (char, from, to) => new Promise((res) => {
    if (reduced || !from || !to) return res();
    const [x1, y1] = center(from); const [x2, y2] = center(to);
    const el = document.createElement('span'); el.className = 'sz-fly'; el.textContent = char; el.setAttribute('aria-hidden', 'true');
    el.style.left = x1 + 'px'; el.style.top = y1 + 'px'; document.body.appendChild(el);
    const dx = x2 - x1; const dy = y2 - y1;
    el.animate([
      { transform: 'translate(-50%,-50%) scale(.8) rotate(0)' },
      { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 90}px)) scale(1.5) rotate(180deg)`, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.5) rotate(360deg)` },
    ], { duration: 700, easing: 'cubic-bezier(.45,0,.55,1)' }).onfinish = () => { el.remove(); res(); };
  });
  const bump = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const toast = (html) => {
    const t = document.createElement('div'); t.className = 'sz-toast'; t.setAttribute('role', 'status'); t.innerHTML = html;
    const n = document.querySelectorAll('.sz-toast').length; t.style.marginTop = n * 78 + 'px';
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('is-in'));
    setTimeout(() => { t.classList.remove('is-in'); setTimeout(() => t.remove(), 400); }, 3200);
  };

  // New zoo friends get a big reveal
  let unlocking = false;
  const showUnlocks = async (s) => {
    if (unlocking) return; unlocking = true;
    try { while (s.zooSeen < zooCount(s)) {
      const i = s.zooSeen; s.zooSeen++; save();
      const [e, name, fact] = ZOO[i];
      const m = document.createElement('div'); m.className = 'sz-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', `New zoo friend: ${name}`);
      m.innerHTML = `<div class="sz-modal-card"><p class="sz-kicker">New zoo friend!</p><div class="sz-unlock"><span class="sz-rays" aria-hidden="true"></span><span class="sz-unlock-ani">${e}</span></div>
        <h2 class="sz-h">Say hi to ${esc(name)}!</h2><p class="sz-sub">${esc(fact)}</p><button class="btn btn-gold" type="button">Yay! 🎉</button></div>`;
      document.body.appendChild(m); requestAnimationFrame(() => m.classList.add('is-in'));
      sfx.unlock(); confetti(); setTimeout(() => say(`New zoo friend! Say hi to ${name}! ${fact}`), 500);
      await new Promise((r) => { let shut = false; const close = () => { if (shut) return; shut = true; m.classList.remove('is-in'); setTimeout(() => { m.remove(); r(); }, 300); }; m.querySelector('button').addEventListener('click', close); m.addEventListener('click', (ev) => { if (ev.target === m) close(); }); m.querySelector('button').focus(); });
    } } finally { unlocking = false; }
  };
  const checkBadges = (s) => {
    const fresh = BADGES.filter((b) => !s.badges[b.id] && b.test(s));
    fresh.forEach((b) => { s.badges[b.id] = dayKey(); });
    save();
    fresh.forEach((b, i) => setTimeout(() => { toast(`<span class="sz-toast-ico">${b.icon}</span><span><strong>New badge!</strong>${esc(b.name)}</span>`); sfx.combo(); }, 900 + i * 1400));
  };
  const markDay = (s, kind) => { const k = dayKey(); s.days[k] = s.days[k] || {}; s.days[k][kind] = true; };

  // ---------- shared game frame ----------
  const PRAISE = ['Woohoo!', 'You’re a star!', 'Amazing!', 'Super smart!', 'Nailed it!', 'High five! 🖐️', 'Wow, great job!', 'You’re on fire!'];
  const TRY = ['Almost! Try again.', 'Ooh, so close!', 'You can do it!', 'Give it another try!'];
  let first = true;
  const go = (view, arg) => {
    if (canSpeak) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    app._handler = null; views[view](arg);
    if (first) { first = false; return; }
    window.scrollTo({ top: app.getBoundingClientRect().top + window.scrollY - 90, behavior: reduced ? 'auto' : 'smooth' });
  };
  const muteBtn = () => `<button class="sz-mute" type="button" data-mute aria-label="${S.mute ? 'Turn sound on' : 'Turn sound off'}">${S.mute ? '🔇' : '🔊'}</button>`;
  const top = (s, title) => `
    <div class="sz-bar">
      <button class="sz-back" type="button" data-go="home" aria-label="Back to my dashboard"><svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg></button>
      <h2 class="sz-bar-title">${title}</h2>
      ${muteBtn()}
      <span class="sz-stars" data-stars aria-label="${s.stars} stars"><b>⭐</b><span>${s.stars}</span></span>
    </div>`;
  // frame: title bar, trail with buddy walking, buddy with speech bubble, stage
  const frame = (s, title, n, theme, trailItem = '⭐') => {
    app.innerHTML = `${top(s, title)}
      <div class="sz-game ${theme}">
        <div class="sz-trail" aria-hidden="true"><div class="sz-track">${Array.from({ length: n }, (_, i) => `<i data-step="${i}">${trailItem}</i>`).join('')}<b class="sz-flag">🏁</b></div><span class="sz-walker" data-walker>${s.avatar}</span></div>
        <div class="sz-buddy"><span class="sz-buddy-ava" data-buddy>${s.avatar}</span><p class="sz-bubble" data-bubble aria-live="polite"></p><span class="sz-combo" data-combo hidden></span></div>
        <div class="sz-stage" data-stage></div>
      </div>`;
    const g = {
      stage: app.querySelector('[data-stage]'),
      talk: (txt, mood) => {
        const b = app.querySelector('[data-bubble]'); const a = app.querySelector('[data-buddy]'); if (!b) return;
        b.textContent = txt; bump(b, 'pop');
        if (mood) bump(a, mood);
      },
      step: (i, ok) => {
        const w = app.querySelector('[data-walker]'); if (!w) return;
        w.style.left = `calc(${(i / n) * 100}% - ${(i / n) * 34}px)`;
        if (i > 0) { const d = app.querySelector(`[data-step="${i - 1}"]`); if (d) d.className = ok === false ? 'miss' : 'got'; }
      },
      combo: (c) => {
        const el = app.querySelector('[data-combo]'); if (!el) return;
        if (c >= 3) { el.hidden = false; el.textContent = `🔥 ${c} in a row!`; bump(el, 'pop'); } else el.hidden = true;
      },
      star: (n2 = 1) => {
        const st = app.querySelector('[data-stars]'); s.stars += n2; save();
        if (st) { st.querySelector('span').textContent = s.stars; bump(st, 'bump'); }
      },
    };
    g.step(0);
    return g;
  };
  // combo bonus: every 3rd in a row gives an extra star and a cheer
  const comboTick = (s, g, c) => {
    g.combo(c);
    if (c > s.bestCombo) s.bestCombo = c;
    if (c >= 3 && c % 3 === 0) { g.star(1); sfx.combo(); g.talk(`${c} in a row! Bonus star! ⭐`, 'yay'); return true; }
    return false;
  };

  // ---------- views ----------
  const views = {
    who() {
      const list = S.scholars.map((s) => `<button class="sz-who-btn" type="button" data-pick="${s.id}"><span class="sz-ava sz-float">${s.avatar}</span><strong>${esc(s.name)}</strong><span>${gradeName(s.grade)}</span></button>`).join('');
      app.innerHTML = `
        <div class="sz-panel sz-center">
          <div class="sz-parade" aria-hidden="true">${['🦁', '🐵', '🍌', '🐘', '🍉', '🦒', '🍎', '🐸'].map((e, i) => `<span style="animation-delay:${i * 0.12}s">${e}</span>`).join('')}</div>
          <p class="sz-kicker">Scholar Zone</p>
          <h2 class="sz-h">${S.scholars.length ? 'Who’s playing today?' : 'Welcome, scholar!'}</h2>
          <p class="sz-sub">${S.scholars.length ? 'Tap your name to start.' : 'Let’s set up your Scholar Zone. It only takes a moment.'}</p>
          <div class="sz-who">${list}<button class="sz-who-btn sz-who-add" type="button" data-go="add"><span class="sz-ava">＋</span><strong>Add a scholar</strong><span>New player</span></button></div>
        </div>`;
    },

    add(edit) {
      const s = edit ? cur() : null;
      let grade = s ? s.grade : '1'; let avatar = s ? s.avatar : AVATARS[0];
      app.innerHTML = `
        <form class="sz-panel" data-form="profile" novalidate>
          <p class="sz-kicker">${s ? 'Edit scholar' : 'New scholar'}</p>
          <h2 class="sz-h">${s ? 'Update your profile' : 'Tell us about you!'}</h2>
          <label class="sz-label" for="sz-name">Your first name or nickname</label>
          <input class="sz-input" id="sz-name" name="name" maxlength="20" autocomplete="off" required value="${s ? esc(s.name) : ''}" placeholder="e.g. Maya">
          <p class="sz-label">What grade are you in?</p>
          <div class="sz-chips" data-group="grade">${GRADES.map(([g, n]) => `<button type="button" class="sz-chip${g === grade ? ' on' : ''}" data-val="${g}">${n}</button>`).join('')}</div>
          <p class="sz-label">Pick your buddy. They’ll play with you!</p>
          <div class="sz-avatars" data-group="avatar">${AVATARS.map((a) => `<button type="button" class="sz-ava-pick${a === avatar ? ' on' : ''}" data-val="${a}" aria-label="Buddy ${a}">${a}</button>`).join('')}</div>
          <p class="sz-error" data-err hidden>Please type your name first.</p>
          <div class="sz-actions"><button class="btn btn-gold" type="submit">${s ? 'Save' : 'Let’s go!'} <svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg></button>
          <button class="sz-link" type="button" data-go="${s ? 'home' : 'who'}">Cancel</button></div>
        </form>`;
      const form = app.querySelector('form');
      form.addEventListener('click', (e) => {
        const b = e.target.closest('[data-val]'); if (!b) return;
        const g = b.parentElement.dataset.group;
        b.parentElement.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.tap();
        if (g === 'grade') grade = b.dataset.val; else { avatar = b.dataset.val; bump(b, 'yay'); }
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = form.name.value.trim();
        if (!name) { form.querySelector('[data-err]').hidden = false; form.name.focus(); return; }
        if (s) { Object.assign(s, { name, grade, avatar }); }
        else {
          const id = Date.now().toString(36);
          S.scholars.push(fix({ id, name, grade, avatar }));
          S.active = id;
        }
        save(); go('home');
      });
    },

    home() {
      const s = cur(); if (!s) return go('who');
      const t = s.days[dayKey()] || {};
      const st = streak(s); const earned = BADGES.filter((b) => s.badges[b.id]);
      const zc = zooCount(s); const nextZ = ZOO[zc];
      const zPct = nextZ ? Math.round(((s.stars - zooAt(zc - 1)) / (zooAt(zc) - zooAt(zc - 1))) * 100) : 100;
      const tasks = [
        ['pop', '🎈', 'Word Balloons', 'Hear a word, pop the balloon!', 'sz-t-read', 'words'],
        ['math', EATERS[new Date().getDate() % EATERS.length].a, 'Feed the Animal', 'Solve math, feed a hungry friend', 'sz-t-math', 'math'],
        ['books', '📚', 'Reading Log', 'Read a book & log it', 'sz-t-book', 'read'],
      ];
      const doneCount = tasks.filter((x) => t[x[5]]).length;
      app.innerHTML = `
        <div class="sz-hello">
          <span class="sz-ava sz-ava-lg sz-float" data-buddy-home>${s.avatar}</span>
          <div><p class="sz-kicker">${gradeName(s.grade)}</p><h2 class="sz-h">Hi, ${esc(s.name)}!</h2>
          <p class="sz-sub">${doneCount === 3 ? 'You did all your practice today. Amazing! 🎉' : `You’ve done ${doneCount} of 3 practices today. Let’s play!`}</p></div>
          ${muteBtn()}
        </div>
        <div class="sz-stats">
          <div><b>⭐ ${s.stars}</b><span>Stars</span></div>
          <div><b>🔥 ${st}</b><span>Day streak</span></div>
          <div><b>🦁 ${zc}</b><span>Zoo friends</span></div>
          <div><b>🏅 ${earned.length}</b><span>Badges</span></div>
        </div>
        <h3 class="sz-h3">Today’s practice</h3>
        <div class="sz-tasks">${tasks.map(([v, ico, name, sub, cls, key]) => `
          <button class="sz-task ${cls}${t[key] ? ' done' : ''}" type="button" data-go="${v}">
            <span class="sz-task-ico">${ico}</span><strong>${name}</strong><span>${sub}</span>
            <em class="sz-task-check">${t[key] ? '✓ Done today' : 'Play ▶'}</em>
          </button>`).join('')}</div>
        <h3 class="sz-h3">More fun</h3>
        <div class="sz-more">
          <button class="sz-tile sz-tile-safari" type="button" data-go="safari"><span>🧭</span><strong>Letter Safari</strong><em>${young(s.grade) ? 'Letters & sounds' : s.grade === '1' ? 'Missing letters' : 'Spell the animals'}</em></button>
          <button class="sz-tile sz-tile-cards" type="button" data-go="cards"><span>🃏</span><strong>Flashcards</strong><em>Read the words</em></button>
          <button class="sz-tile sz-tile-zoo" type="button" data-go="zoo"><span>🦒</span><strong>My Zoo</strong><em>${zc} of ${ZOO.length} friends</em></button>
          <button class="sz-tile sz-tile-badges" type="button" data-go="badges"><span>🏅</span><strong>Badges</strong><em>${earned.length} of ${BADGES.length}</em></button>
        </div>
        ${nextZ ? `<button class="sz-zoo-next" type="button" data-go="zoo"><span class="sz-zoo-sil">${nextZ[0]}</span><div><strong>Next zoo friend at ${zooAt(zc)} ⭐</strong><span>${zooAt(zc) - s.stars} more stars to unlock a surprise animal!</span><i class="sz-zbar"><b style="width:${Math.max(5, zPct)}%"></b></i></div></button>` : ''}
        <div class="sz-badge-strip">${earned.slice(-6).reverse().map((b) => `<span class="sz-mini-badge" title="${esc(b.name)}">${b.icon}</span>`).join('')}</div>
        <div class="sz-foot">
          <button class="sz-link" type="button" data-go="who">Switch scholar</button>
          <button class="sz-link" type="button" data-go="parent">Grown-ups</button>
        </div>`;
      showUnlocks(s);
    },

    // ---- Word Balloons: hear a sight word, pop the right balloon ----
    pop() {
      const s = cur(); const pool = WORDS[s.grade] || WORDS[1];
      const N = 10; const nb = young(s.grade) ? 3 : 4;
      const weak = shuffle(pool.filter((w) => (s.words[w] || 0) < 2));
      const deck = (weak.length >= N ? weak : weak.concat(shuffle(pool.filter((w) => !weak.includes(w))))).slice(0, N);
      const g = frame(s, 'Word Balloons', N, 'sz-sky', '🎈');
      const colors = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#b197fc', '#ff922b', '#f783ac'];
      let i = 0; let right = 0; let combo = 0; let tries = 0; let busy = false;
      const ask = () => {
        const w = deck[i]; tries = 0; busy = false;
        const opts = shuffle([w, ...shuffle(pool.filter((x) => x !== w && x.toLowerCase() !== w.toLowerCase())).slice(0, nb - 1)]);
        g.stage.innerHTML = `
          <div class="sz-prompt"><button class="sz-hear sz-hear-big" type="button" data-say-w>🔊 Hear the word</button>
          <p class="sz-peek" data-peek ${canSpeak ? 'hidden' : ''}>Find: <strong>${esc(w)}</strong></p></div>
          <div class="sz-balloons n${nb}">${opts.map((o, k) => `<button class="sz-balloon" type="button" data-w="${esc(o)}" style="--c:${colors[(i + k) % colors.length]};--d:${(k * 0.35).toFixed(2)}s"><span>${esc(o)}</span></button>`).join('')}</div>`;
        g.talk(i === 0 ? 'Listen, then pop the word you hear!' : pick(['Here’s the next one!', 'Listen carefully…', 'Ready? Pop it!']));
        setTimeout(() => say(`Find the word. ${w}`), 350);
      };
      app._handler = async (e) => {
        if (e.target.closest('[data-say-w]')) { say(deck[i], 0.75); return; }
        const b = e.target.closest('[data-w]'); if (!b || busy || b.classList.contains('gone')) return;
        const w = deck[i];
        if (b.dataset.w === w) {
          busy = true; sfx.pop(); burst(b, ['🎉', '⭐', '✨', '🎈']); b.classList.add('popped');
          const firstTry = tries === 0;
          if (firstTry) { right++; combo++; s.words[w] = (s.words[w] || 0) + 1; g.star(1); if (!comboTick(s, g, combo)) g.talk(pick(PRAISE), 'yay'); }
          else { combo = 0; g.combo(0); s.words[w] = Math.max(0, (s.words[w] || 0) - 1); g.talk(`Yes! That says “${w}”.`, 'yay'); }
          say(w); i++; g.step(i, firstTry);
          await wait(1100);
          if (i < N) return ask();
          const bonus = 3 + (right === N ? 5 : 0); g.star(bonus); s.popRounds++; markDay(s, 'words'); save();
          done(s, 'Word Balloons', right === N ? 'Every balloon on the first try! <strong>10 out of 10!</strong>' : `You popped <strong>${right}</strong> of ${N} on the first try!`, right + bonus, 'pop', right === N);
        } else {
          tries++; sfx.wrong(); b.classList.add('gone'); g.talk(pick(TRY), 'hmm');
          if (tries === 1) { combo = 0; g.combo(0); setTimeout(() => say(w, 0.75), 500); }
          if (tries >= 2) { const pk = app.querySelector('[data-peek]'); if (pk) { pk.hidden = false; bump(pk, 'pop'); } }
        }
      };
      ask();
    },

    // ---- Flashcards: read the word (self-check) ----
    cards() {
      const s = cur(); const pool = WORDS[s.grade] || WORDS[1];
      const fresh = shuffle(pool.filter((w) => (s.words[w] || 0) < 2));
      const deck = (fresh.length >= 10 ? fresh : fresh.concat(shuffle(pool.filter((w) => !fresh.includes(w))))).slice(0, 10);
      const g = frame(s, 'Flashcards', 10, 'sz-meadow', '🃏');
      let i = 0; let known = 0; let combo = 0; let busy = false;
      const card = () => {
        busy = false;
        g.stage.innerHTML = `<div class="sz-card sz-flip"><p class="sz-card-hint">Can you read this word?</p><p class="sz-word">${esc(deck[i])}</p>
          <button class="sz-hear" type="button" data-say="${esc(deck[i])}">🔊 Hear it</button></div>
          <div class="sz-answer2"><button class="sz-big sz-yes" type="button" data-k="1">✓ I can read it!</button><button class="sz-big sz-no" type="button" data-k="0">Not yet</button></div>`;
        if (i === 0) g.talk('Read the word out loud. Then tap!');
      };
      app._handler = async (e) => {
        const b = e.target.closest('[data-k]'); if (!b || busy) return; busy = true;
        const w = deck[i]; const k = b.dataset.k === '1';
        if (k) { known++; combo++; s.words[w] = (s.words[w] || 0) + 1; g.star(1); sfx.right(); burst(b); if (!comboTick(s, g, combo)) g.talk(pick(PRAISE), 'yay'); }
        else { combo = 0; g.combo(0); s.words[w] = Math.max(0, (s.words[w] || 0) - 1); sfx.tap(); g.talk(`That’s “${w}”. We’ll see it again soon!`, 'hmm'); say(w); }
        i++; g.step(i, k);
        await wait(k ? 600 : 1300);
        if (i < deck.length) return card();
        g.star(3); s.wordRounds++; markDay(s, 'words'); save();
        done(s, 'Flashcards', `You read <strong>${known}</strong> of ${deck.length} words!`, known + 3, 'cards', known === 10);
      };
      card();
    },

    // ---- Feed the Animal: math with fruit pictures, arrays and word problems ----
    math() {
      const s = cur(); const gr = s.grade; const N = 10;
      const E = pick(EATERS); const F = E.food;
      const fruits = (n, crossed = 0) => `<span class="sz-fruits">${Array.from({ length: n }, (_, k) => `<i class="${k >= n - crossed ? 'x' : ''}" style="--k:${k}">${F}</i>`).join('')}</span>`;
      const make = () => {
        let a; let eq = ''; let vis = ''; let story = ''; let speak = '';
        const word = Math.random();
        if (gr === 'prek') { a = rnd(1, 10); vis = `<div class="sz-countbox" data-countbox>${Array.from({ length: a }, (_, k) => `<button type="button" class="sz-cf" data-cf style="--k:${k}">${F}</button>`).join('')}</div>`; story = `How many ${E.foods}? Tap each one to count!`; speak = `How many ${E.foods}? Tap to count.`; }
        else if (gr === 'k') {
          if (word < 0.6) { const x = rnd(1, 5); const y = rnd(1, 5); a = x + y; eq = `${x} + ${y}`; vis = `${fruits(x)}<b class="sz-op">+</b>${fruits(y)}`; story = `${x} ${E.foods} and ${y} more. How many in all?`; }
          else { const x = rnd(3, 10); const y = rnd(1, x - 1); a = x - y; eq = `${x} − ${y}`; vis = fruits(x, y); story = `There were ${x} ${E.foods}. ${y} got eaten! How many are left?`; }
        } else if (gr === '1') {
          if (word < 0.5) { const x = rnd(0, 10); const y = rnd(0, 10); a = x + y; eq = `${x} + ${y}`; if (a <= 12 && x && y) vis = `${fruits(x)}<b class="sz-op">+</b>${fruits(y)}`; }
          else { const x = rnd(5, 18); const y = rnd(0, Math.min(9, x)); a = x - y; eq = `${x} − ${y}`; if (x <= 10 && y) vis = fruits(x, y); }
          if (word > 0.8) { const x = rnd(3, 9); const y = rnd(2, 9); a = x + y; eq = ''; vis = ''; story = `${E.name} found ${x} ${E.foods} in the morning and ${y} in the afternoon. How many ${E.foods} in all?`; }
        } else if (gr === '2') {
          if (word < 0.4) { const x = rnd(10, 60); const y = rnd(5, 39); a = x + y; eq = `${x} + ${y}`; }
          else if (word < 0.75) { const x = rnd(20, 99); const y = rnd(5, x - 5); a = x - y; eq = `${x} − ${y}`; }
          else { const x = rnd(25, 80); const y = rnd(5, Math.min(24, x - 5)); a = x - y; story = `${E.name} had ${x} ${E.foods} and gave away ${y}. How many are left?`; }
        } else if (gr === '3') {
          const x = rnd(2, 10); const y = rnd(1, 10); a = x * y;
          if (word < 0.3 && x <= 6 && y <= 6 && y > 1) { eq = `${x} × ${y}`; vis = `<span class="sz-array" style="--cols:${y}">${Array.from({ length: x * y }, (_, k) => `<i style="--k:${k}">${F}</i>`).join('')}</span>`; story = `${x} rows of ${y}. How many ${E.foods}?`; }
          else if (word < 0.55) { story = `${x} ${E.many} each have ${y} ${E.foods}. How many ${E.foods} altogether?`; }
          else eq = `${x} × ${y}`;
        } else {
          const big = gr === '5' && word < 0.25;
          if (word < 0.5) { const x = big ? rnd(11, 25) : rnd(2, 12); const y = rnd(2, big ? 9 : 12); a = x * y; eq = `${x} × ${y}`; }
          else if (word < 0.78) { const y = rnd(2, 12); a = rnd(2, 12); eq = `${a * y} ÷ ${y}`; }
          else if (word < 0.9) { const y = rnd(2, 9); a = rnd(2, 12); story = `${a * y} ${E.foods} are shared equally by ${y} ${E.many}. How many does each one get?`; }
          else { const x = rnd(3, 9); const y = rnd(4, 12); a = x * y; story = `${x} baskets each hold ${y} ${E.foods}. How many ${E.foods} in all?`; }
        }
        const opts = new Set([a]); let t2 = 0; const k = gr === 'prek' ? 3 : 4;
        while (opts.size < k && t2++ < 60) { const d = a + rnd(-4, 4) * (a > 30 ? rnd(1, 3) : 1); if (d >= (gr === 'prek' || a > 0 && !eq.includes('−') ? 1 : 0) && d !== a) opts.add(d); }
        while (opts.size < k) opts.add(a + opts.size);
        return { a, eq, vis, story, speak: speak || story || (eq ? `What is ${eq.replace('−', 'minus').replace('×', 'times').replace('÷', 'divided by')}?` : ''), opts: shuffle([...opts]) };
      };
      const qs = Array.from({ length: N }, make);
      const g = frame(s, 'Feed the Animal', N, 'sz-jungle', F);
      g.stage.insertAdjacentHTML('beforebegin', `<div class="sz-eater"><span class="sz-eater-ani" data-eater>${E.a}</span><div class="sz-tummy"><span>${esc(E.name)}’s tummy</span><i class="sz-tbar"><b data-tummy style="width:0%"></b></i></div></div>`);
      let i = 0; let right = 0; let combo = 0; let tries = 0; let busy = false; let counted = 0;
      const show = () => {
        const q = qs[i]; tries = 0; busy = false; counted = 0;
        g.stage.innerHTML = `<div class="sz-card sz-mathcard sz-pop">
            ${q.story ? `<p class="sz-story">${esc(q.story)}</p>` : '<p class="sz-card-hint">What’s the answer?</p>'}
            ${q.vis ? `<div class="sz-vis">${q.vis}</div>` : ''}
            ${q.eq ? `<p class="sz-eq">${q.eq} = <span>?</span></p>` : ''}
            ${q.story || q.speak ? '<button class="sz-hear" type="button" data-say-q>🔊 Read it to me</button>' : ''}
          </div>
          <div class="sz-answer4 ${q.opts.length === 3 ? 'n3' : ''}">${q.opts.map((o) => `<button class="sz-big sz-opt sz-fruit-opt" type="button" data-a="${o}"><em>${F}</em>${o}</button>`).join('')}</div>`;
        if (i === 0) g.talk(`${E.name} is hungry! Answer to feed them.`);
        if (young(gr) && q.speak) setTimeout(() => say(q.speak), 400);
      };
      app._handler = async (e) => {
        if (e.target.closest('[data-say-q]')) { say(qs[i].speak); return; }
        const cf = e.target.closest('[data-cf]');
        if (cf) { if (!cf.classList.contains('on')) { counted++; cf.classList.add('on'); cf.dataset.n = counted; sfx.tap(); say(String(counted), 1); } return; }
        const b = e.target.closest('[data-a]'); if (!b || busy || b.classList.contains('wrong')) return;
        const q = qs[i];
        if (Number(b.dataset.a) === q.a) {
          busy = true; b.classList.add('right'); sfx.right();
          const firstTry = tries === 0;
          if (firstTry) { right++; combo++; g.star(1); if (!comboTick(s, g, combo)) g.talk(pick(PRAISE), 'yay'); } else { combo = 0; g.combo(0); g.talk(`Yes, it’s ${q.a}!`, 'yay'); }
          const eater = app.querySelector('[data-eater]');
          await fly(F, b, eater); sfx.chomp(); bump(eater, 'chomp'); burst(eater, [F, '💛', '✨']);
          if (firstTry) { const tb = app.querySelector('[data-tummy]'); if (tb) tb.style.width = `${(right / N) * 100}%`; }
          i++; g.step(i, firstTry);
          await wait(550);
          if (i < N) return show();
          const bonus = 3 + (right === N ? 5 : 0); if (right === N) s.perfect++;
          g.star(bonus); s.mathRounds++; markDay(s, 'math'); save();
          done(s, 'Feed the Animal', right === N ? `Perfect score! ${esc(E.name)} is SO full! <strong>10 out of 10!</strong>` : `You fed ${esc(E.name)} <strong>${right}</strong> ${E.foods}!`, right + bonus, 'math', right === N, E.a);
        } else {
          tries++; sfx.wrong(); b.classList.add('wrong'); combo = 0; g.combo(0);
          if (tries >= 2) {
            busy = true; app.querySelector(`[data-a="${q.a}"]`).classList.add('right'); g.talk(`The answer is ${q.a}. You’ll get the next one!`, 'hmm');
            say(`The answer is ${q.a}`);
            i++; g.step(i, false); await wait(1700); if (i < N) return show();
            const bonus = 3; g.star(bonus); s.mathRounds++; markDay(s, 'math'); save();
            done(s, 'Feed the Animal', `You fed ${esc(E.name)} <strong>${right}</strong> ${E.foods}!`, right + bonus, 'math', false, E.a);
          } else g.talk(young(gr) && q.vis ? 'Count the fruit again. You can do it!' : pick(TRY), 'hmm');
        }
      };
      show();
    },

    // ---- Letter Safari: letter sounds (Pre-K/K), missing letters (1st), spell the animal (2nd–5th) ----
    safari() {
      const s = cur(); const gr = s.grade; const N = 8;
      const mode = young(gr) ? 'starts' : gr === '1' ? 'missing' : 'build';
      const lens = { 2: [3, 5], 3: [4, 6], 4: [5, 8], 5: [6, 10] }[gr] || [3, 4];
      let bank;
      if (mode === 'starts') bank = shuffle(STARTS);
      else if (mode === 'missing') bank = shuffle(ITEMS.filter(([w]) => w.length >= 3 && w.length <= 5 && /[aeiou]/.test(w)));
      else bank = shuffle(ITEMS.filter(([w]) => w.length >= lens[0] && w.length <= lens[1]));
      const items = bank.slice(0, N);
      const g = frame(s, 'Letter Safari', N, 'sz-savanna', '🐾');
      let i = 0; let right = 0; let combo = 0; let tries = 0; let busy = false; let built = 0; let missIdx = 0;
      const finishItem = async (ok) => {
        busy = true; const [w, e] = items[i];
        if (ok && tries === 0) { right++; combo++; g.star(1); if (!comboTick(s, g, combo)) g.talk(pick(PRAISE), 'yay'); } else { combo = 0; g.combo(0); g.talk(`That’s ${w}! ${e}`, 'yay'); }
        sfx.right(); burst(app.querySelector('[data-pic]'), [e, '⭐', '✨']); bump(app.querySelector('[data-pic]'), 'yay');
        say(mode === 'starts' ? `${w} starts with ${w[0].toUpperCase()}!` : w);
        i++; g.step(i, ok && tries === 0);
        await wait(1500);
        if (i < N) return ask();
        const bonus = 3 + (right === N ? 4 : 0); g.star(bonus); s.safariRounds++; markDay(s, 'words'); save();
        done(s, 'Letter Safari', right === N ? 'You found every one on the first try! <strong>Explorer level: legend!</strong>' : `You got <strong>${right}</strong> of ${N} on the first try!`, right + bonus, 'safari', right === N);
      };
      const ask = () => {
        tries = 0; busy = false; built = 0; const [w, e] = items[i];
        if (mode === 'starts') {
          const L = w[0];
          const sameSound = { c: 'k', k: 'c' };
          const others = shuffle(STARTS.filter(([x]) => x[0] !== L && x[0] !== sameSound[L])).reduce((acc, it) => { if (!acc.some(([x]) => x[0] === it[0][0])) acc.push(it); return acc; }, []).slice(0, 2);
          const choices = shuffle([[w, e], ...others]);
          g.stage.innerHTML = `<div class="sz-card sz-pop"><p class="sz-card-hint">Which one starts with…</p><p class="sz-letter" data-pic>${L.toUpperCase()}<small>${L}</small></p>
            <button class="sz-hear" type="button" data-say-names>🔊 Hear the names</button></div>
            <div class="sz-pics">${choices.map(([x, em]) => `<button class="sz-pic" type="button" data-pw="${x}" aria-label="${x}"><span>${em}</span></button>`).join('')}</div>`;
          app._names = choices.map(([x]) => x).join(', ');
          g.talk(i === 0 ? 'Find the picture that starts with this letter!' : pick(['Next letter!', 'Look at this letter…', 'You’re a great explorer!']));
          setTimeout(() => say(`Which one starts with the letter ${L.toUpperCase()}?`), 350);
        } else if (mode === 'missing') {
          const vs = [...w].map((c, k) => (/[aeiou]/.test(c) ? k : -1)).filter((k) => k >= 0); missIdx = pick(vs);
          const opts = shuffle([w[missIdx], ...shuffle('aeiou'.split('').filter((c) => c !== w[missIdx])).slice(0, 2)]);
          g.stage.innerHTML = `<div class="sz-card sz-pop"><p class="sz-bigpic" data-pic>${e}</p>
            <p class="sz-spell">${[...w].map((c, k) => `<span class="${k === missIdx ? 'gap' : ''}" ${k === missIdx ? 'data-gap' : ''}>${k === missIdx ? '?' : c}</span>`).join('')}</p>
            <button class="sz-hear" type="button" data-say-word>🔊 Hear it</button></div>
            <div class="sz-tiles n3">${opts.map((c) => `<button class="sz-tile-l" type="button" data-l="${c}">${c}</button>`).join('')}</div>`;
          g.talk(i === 0 ? 'Which letter is missing?' : pick(['Find the missing letter!', 'What sound do you hear?']));
          setTimeout(() => say(w), 350);
        } else {
          let sc = shuffle([...w]); let guard = 0; while (sc.join('') === w && guard++ < 10) sc = shuffle([...w]);
          g.stage.innerHTML = `<div class="sz-card sz-pop"><p class="sz-bigpic" data-pic>${e}</p>
            <p class="sz-spell sz-slots">${[...w].map((_, k) => `<span class="slot" data-slot="${k}">${gr === '2' && k === 0 ? w[0] : ''}</span>`).join('')}</p>
            <button class="sz-hear" type="button" data-say-word>🔊 Hear it</button></div>
            <div class="sz-tiles">${sc.map((c, k) => `<button class="sz-tile-l" type="button" data-b="${c}" data-bi="${k}" style="--k:${k}">${c}</button>`).join('')}</div>`;
          if (gr === '2') { built = 1; const t0 = app.querySelector(`[data-b="${w[0]}"]`); if (t0) t0.classList.add('used'); }
          g.talk(i === 0 ? 'Tap the letters in order to spell it!' : pick(['Spell this one!', 'What’s this animal called?', 'Let’s spell it!']));
          setTimeout(() => say(`Spell ${w}`), 350);
        }
      };
      app._handler = (e) => {
        const [w] = items[i] || [];
        if (e.target.closest('[data-say-names]')) { say(app._names); return; }
        if (e.target.closest('[data-say-word]')) { say(w, 0.75); return; }
        if (busy) return;
        const p = e.target.closest('[data-pw]');
        if (p) {
          say(p.dataset.pw, 1);
          if (p.dataset.pw === w) { p.classList.add('right'); finishItem(true); }
          else { tries++; sfx.wrong(); p.classList.add('wrong'); g.talk(`That’s ${p.dataset.pw}. Try again!`, 'hmm'); }
          return;
        }
        const l = e.target.closest('[data-l]');
        if (l) {
          if (l.dataset.l === w[missIdx]) { const gp = app.querySelector('[data-gap]'); gp.textContent = w[missIdx]; gp.classList.add('filled'); l.classList.add('right'); finishItem(true); }
          else { tries++; sfx.wrong(); l.classList.add('wrong'); g.talk(pick(TRY), 'hmm'); }
          return;
        }
        const t = e.target.closest('[data-b]');
        if (t && !t.classList.contains('used')) {
          if (t.dataset.b === w[built]) {
            t.classList.add('used'); const slot = app.querySelector(`[data-slot="${built}"]`); slot.textContent = w[built]; bump(slot, 'pop'); sfx.tap(); built++;
            if (built === w.length) finishItem(true);
          } else { tries++; sfx.wrong(); bump(t, 'shake'); if (tries === 2) g.talk(`Hint: the next letter is “${w[built]}”.`, 'hmm'); else g.talk(pick(TRY), 'hmm'); }
        }
      };
      ask();
    },

    zoo() {
      const s = cur(); const zc = zooCount(s);
      app.innerHTML = `${top(s, 'My Zoo')}
        <div class="sz-zoo-head"><p class="sz-sub sz-center">You have <strong>${zc}</strong> of ${ZOO.length} zoo friends. Tap a friend to hear a fun fact!</p></div>
        <div class="sz-zoo">${ZOO.map(([e, name], k) => k < zc
          ? `<button class="sz-zoo-c got" type="button" data-z="${k}" style="--k:${k % 8}"><span>${e}</span><strong>${esc(name)}</strong></button>`
          : `<div class="sz-zoo-c"><span class="sz-zoo-sil">${e}</span><strong>⭐ ${zooAt(k)}</strong></div>`).join('')}</div>
        <p class="sz-fact" data-fact hidden></p>`;
      app._handler = (e) => {
        const b = e.target.closest('[data-z]'); if (!b) return;
        const [em, name, fact] = ZOO[Number(b.dataset.z)];
        bump(b, 'yay'); burst(b, [em, '💛', '✨']); sfx.right();
        const f = app.querySelector('[data-fact]'); f.hidden = false; f.innerHTML = `<span>${em}</span><span><strong>${esc(name)}</strong>${esc(fact)}</span>`; bump(f, 'pop');
        say(`${name}! ${fact}`);
      };
    },

    books() {
      const s = cur(); let rating = '🤩';
      const ms = [1, 5, 10, 25, 50, 100]; const n = s.books.length;
      const next = ms.find((m) => m > n) || n + 25; const prev = [...ms].reverse().find((m) => m <= n) || 0;
      const pct = Math.round(((n - prev) / (next - prev)) * 100);
      app.innerHTML = `${top(s, 'Reading Log')}
        <div class="sz-milestone">
          <div class="sz-ms-top"><strong>📚 ${n} book${n === 1 ? '' : 's'} read</strong><span>Next goal: ${next} books</span></div>
          <div class="sz-ms-bar"><i style="width:${Math.max(4, pct)}%"></i><span class="sz-ms-worm" style="left:${Math.max(4, pct)}%">🐛</span></div>
          <p>${next - n === 1 ? 'Just 1 more book to your next goal!' : `${next - n} more books to reach ${next}!`}</p>
        </div>
        <form class="sz-panel sz-book-form" data-form="book" novalidate>
          <h3 class="sz-h3" style="margin-top:0">I finished a book!</h3>
          <label class="sz-label" for="sz-title">Book title</label>
          <input class="sz-input" id="sz-title" name="title" maxlength="80" autocomplete="off" placeholder="e.g. The Cat in the Hat">
          <label class="sz-label" for="sz-author">Author <span class="sz-opt-label">(optional)</span></label>
          <input class="sz-input" id="sz-author" name="author" maxlength="60" autocomplete="off">
          <p class="sz-label">How did you like it?</p>
          <div class="sz-rate" data-group="rate">${['😐', '🙂', '🤩'].map((r) => `<button type="button" class="sz-rate-btn${r === rating ? ' on' : ''}" data-val="${r}" aria-label="${r === '😐' ? 'It was okay' : r === '🙂' ? 'I liked it' : 'I loved it'}">${r}</button>`).join('')}</div>
          <p class="sz-error" data-err hidden>Please type the book title.</p>
          <button class="btn btn-gold" type="submit">Add to my log (+5 ⭐)</button>
        </form>
        ${n ? `<h3 class="sz-h3">My bookshelf</h3><ul class="sz-books">${s.books.slice().reverse().map((b) => `<li><span class="sz-book-r">${b.rating}</span><div><strong>${esc(b.title)}</strong>${b.author ? `<span>by ${esc(b.author)}</span>` : ''}</div><time>${new Date(b.date + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time></li>`).join('')}</ul>` : ''}`;
      const form = app.querySelector('form');
      form.addEventListener('click', (e) => { const b = e.target.closest('[data-val]'); if (!b) return; form.querySelectorAll('.sz-rate-btn').forEach((x) => x.classList.remove('on')); b.classList.add('on'); bump(b, 'yay'); sfx.tap(); rating = b.dataset.val; });
      form.addEventListener('submit', (e) => {
        e.preventDefault(); const title = form.title.value.trim();
        if (!title) { form.querySelector('[data-err]').hidden = false; form.title.focus(); return; }
        s.books.push({ title, author: form.author.value.trim(), rating, date: dayKey() });
        s.stars += 5; markDay(s, 'read'); save();
        toast(`<span class="sz-toast-ico">📖</span><span><strong>+5 stars!</strong>Great reading, ${esc(s.name)}!</span>`);
        sfx.win(); confetti(); say(`Great reading, ${s.name}! Plus five stars!`); checkBadges(s); views.books(); showUnlocks(s);
      });
    },

    badges() {
      const s = cur();
      app.innerHTML = `${top(s, 'My Badges')}
        <p class="sz-sub sz-center">Every achievement counts! You’ve earned <strong>${BADGES.filter((b) => s.badges[b.id]).length}</strong> of ${BADGES.length} badges.</p>
        <div class="sz-badges">${BADGES.map((b) => `<div class="sz-badge${s.badges[b.id] ? ' got' : ''}"><span>${s.badges[b.id] ? b.icon : '🔒'}</span><strong>${b.name}</strong><em>${b.desc}</em></div>`).join('')}</div>`;
    },

    parent() {
      const s = cur();
      app.innerHTML = `${top(s, 'For grown-ups')}
        <div class="sz-panel">
          <h3 class="sz-h3" style="margin-top:0">About Scholar Zone</h3>
          <p>Every game is matched to the grade you chose:</p>
          <ul class="sz-plist">
            <li><strong>Word Balloons &amp; Flashcards:</strong> Dolch sight words (challenge words for 4th–5th). Words your child misses come back more often.</li>
            <li><strong>Feed the Animal:</strong> counting with pictures (Pre-K), adding and subtracting with fruit (K–2nd), multiplication arrays and division (3rd–5th), plus word problems.</li>
            <li><strong>Letter Safari:</strong> beginning letter sounds (Pre-K–K), missing vowels (1st), and spelling animal and fruit names (2nd–5th).</li>
          </ul>
          <p>Wrong answers get a second try and a gentle hint, so children learn instead of guessing. Sounds can be turned off with the 🔊 button.</p>
          <p><strong>Privacy:</strong> progress is saved only on this device and browser. Nothing is sent to us, and we only ask for a first name or nickname. Clearing your browser data will reset progress.</p>
          <p>${esc(s.name)} has mastered <strong>${mastered(s)}</strong> sight words, finished <strong>${s.mathRounds}</strong> math games, <strong>${s.popRounds + s.wordRounds}</strong> word games and <strong>${s.safariRounds}</strong> Letter Safaris, and read <strong>${s.books.length}</strong> books.</p>
          <div class="sz-actions">
            <button class="btn btn-navy btn-sm" type="button" data-go="add" data-edit="1">Change name, grade or buddy</button>
            <button class="sz-link sz-danger" type="button" data-del>Delete ${esc(s.name)}’s progress</button>
          </div>
          <p class="sz-sub" style="margin-top:22px">Want personalized help? <a href="/enroll/">Enroll with Mrs. Bonnick</a> for one-on-one tutoring.</p>
        </div>`;
      let armed = false;
      app.querySelector('[data-del]').addEventListener('click', (e) => {
        if (!armed) { armed = true; e.target.textContent = 'Tap again to delete for good'; return; }
        S.scholars = S.scholars.filter((x) => x.id !== s.id); S.active = null; save(); go('who');
      });
    },
  };

  // ---------- reward screen ----------
  const done = (s, title, line, stars, again, perfect, guest) => {
    app._handler = null;
    app.innerHTML = `${top(s, title)}
      <div class="sz-panel sz-center sz-done">
        <div class="sz-party" aria-hidden="true"><span class="sz-dance">${s.avatar}</span><span class="sz-trophy">${perfect ? '🏆' : '🎉'}</span>${guest ? `<span class="sz-dance d2">${guest}</span>` : ''}</div>
        <h2 class="sz-h">${perfect ? 'PERFECT' : 'Great job'}, ${esc(s.name)}!</h2>
        <p class="sz-sub">${line}</p>
        <p class="sz-earned">+<span data-count>0</span> ⭐</p>
        <div class="sz-actions sz-center-row">
          <button class="btn btn-gold" type="button" data-go="${again}">Play again ▶</button>
          <button class="btn btn-ghost" type="button" data-go="home">My dashboard</button>
        </div>
      </div>`;
    sfx.win(); confetti(); say(perfect ? `Perfect! Amazing job, ${s.name}!` : `Great job, ${s.name}! You earned ${stars} stars!`);
    const el = app.querySelector('[data-count]'); let n = 0;
    const tick = setInterval(() => { n++; if (el) el.textContent = n; if (n % 2 === 0) tone(700 + n * 25, 0, 0.05, 'triangle', 0.06); if (n >= stars) clearInterval(tick); }, Math.max(40, 900 / stars));
    checkBadges(s); setTimeout(() => showUnlocks(s), 1200);
  };

  // ---------- events ----------
  app.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mute]');
    if (m) { S.mute = !S.mute; save(); m.textContent = S.mute ? '🔇' : '🔊'; m.setAttribute('aria-label', S.mute ? 'Turn sound on' : 'Turn sound off'); if (S.mute && canSpeak) speechSynthesis.cancel(); else sfx.tap(); return; }
    const sayBtn = e.target.closest('[data-say]'); if (sayBtn) { say(sayBtn.dataset.say, 0.75); return; }
    const pk = e.target.closest('[data-pick]'); if (pk) { sfx.tap(); S.active = pk.dataset.pick; save(); go('home'); return; }
    const g = e.target.closest('[data-go]');
    if (g) { sfx.tap(); go(g.dataset.go, g.dataset.edit === '1'); return; }
    if (app._handler) app._handler(e);
  });

  app.classList.add('is-ready');
  go(cur() ? 'home' : 'who');
})();
