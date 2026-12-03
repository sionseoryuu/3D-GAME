/**
 * SURPRISE BIRTHDAY ADVENTURE - CORE ENGINE
 * Modular Vanilla JS Architecture:
 * 1. AudioEngine (Web Audio API Chiptune & SFX)
 * 2. StateManager & SaveSystem (localStorage)
 * 3. WorldMaps & Interactive Objects (4 Areas)
 * 4. DialogSystem (Visual Novel Typing)
 * 5. GameLoop, Physics & Renderer (2D Top-Down Canvas)
 */

// ==========================================
// 1. AUDIO ENGINE (Tanpa perlu file MP3 eksternal)
// ==========================================
class SoundSystem {
    constructor() {
        this.ctx = null;
        this.isMuted = false;
        this.volume = 0.5;
        this.bgmInterval = null;
        this.isPlayingBgm = false;
        this.mode = "explore"; // "explore" | "celebration"
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended") {
            this.ctx.resume();
        }
    }

    playTone(freq, duration, type = "sine", volScale = 0.2, delay = 0) {
        if (this.isMuted || !this.ctx) return;
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(this.volume * volScale, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    sfxStep() {
        this.playTone(140 + Math.random() * 30, 0.06, "triangle", 0.06);
    }

    sfxInteract() {
        this.playTone(523.25, 0.09, "sine", 0.25, 0);
        this.playTone(659.25, 0.12, "sine", 0.25, 0.07);
    }

    sfxItem() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => this.playTone(n, 0.18, "triangle", 0.3, i * 0.08));
    }

    sfxCardOpen() {
        const notes = [392.0, 493.88, 587.33, 783.99];
        notes.forEach((n, i) => this.playTone(n, 0.35, "sine", 0.3, i * 0.12));
    }

    sfxGiftOpen() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, i) => this.playTone(n, 0.3, "triangle", 0.35, i * 0.09));
    }

    startBgm(mode = "explore") {
        this.init();
        this.mode = mode;
        if (this.bgmInterval) clearInterval(this.bgmInterval);
        this.isPlayingBgm = true;

        let step = 0;
        // Melodi hangat untuk eksplorasi
        const exploreNotes = [261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 293.66, 349.23];
        // Melodi "Happy Birthday" sederhana untuk celebration
        const bdayNotes = [
            261.63, 261.63, 293.66, 261.63, 349.23, 329.63,
            261.63, 261.63, 293.66, 261.63, 392.00, 349.23,
            261.63, 261.63, 523.25, 440.00, 349.23, 329.63, 293.66,
            466.16, 466.16, 440.00, 349.23, 392.00, 349.23
        ];

        const intervalMs = mode === "celebration" ? 420 : 520;
        this.bgmInterval = setInterval(() => {
            if (this.isMuted || !this.isPlayingBgm) return;
            const seq = this.mode === "celebration" ? bdayNotes : exploreNotes;
            const note = seq[step % seq.length];
            this.playTone(note, 0.38, this.mode === "celebration" ? "triangle" : "sine", 0.11);
            step++;
        }, intervalMs);
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        return this.isMuted;
    }

    setVolume(val) {
        this.volume = parseFloat(val);
    }
}

const audio = new SoundSystem();

// ==========================================
// 2. STATE MANAGEMENT & LOCALSTORAGE
// ==========================================
const STORAGE_KEY = "birthday_adventure_save_v1";

const ITEM_CATALOG = {
    surat: { id: "surat", icon: "💌", name: "Surat Pertama", desc: "Surat dari kotak surat: 'Petunjuk ada di rak buku ruang tamu!'" },
    kunci: { id: "kunci", icon: "🗝️", name: "Kunci Rumah", desc: "Kunci berukir hangat. Membuka pintu masuk rumah." },
    pita: { id: "pita", icon: "🎀", name: "Pita Emas", desc: "Pita cantik yang dibutuhkan untuk membuka kotak rahasia." },
    token: { id: "token", icon: "💎", name: "Secret Token", desc: "Kristal bercahaya. Membuka portal menuju Secret Garden!" },
    kartu: { id: "kartu", icon: "🎂", name: "Birthday Card", desc: "Kartu ulang tahun spesial untukmu!" }
};

const QUEST_LIST = [
    { id: "q1", text: "Cari surat pertama di halaman" },
    { id: "q2", text: "Temukan kunci untuk masuk rumah" },
    { id: "q3", text: "Temukan clue di ruang tamu" },
    { id: "q4", text: "Buka kotak rahasia di kamar" },
    { id: "q5", text: "Temukan kartu ulang tahun" },
    { id: "q6", text: "Temukan hadiah utama di Secret Area" }
];

const defaultState = {
    area: "yard",
    player: { x: 460, y: 420 },
    inventory: [],
    questsCompleted: [],
    memoriesUnlocked: [],
    easterEggs: [],
    flags: {
        houseUnlocked: false,
        roomBoxOpened: false,
        secretUnlocked: false,
        cardFound: false,
        giftOpened: false,
        lampClicks: 0,
        plantClicks: 0,
        rugClicks: 0
    }
};

let gameState = JSON.parse(JSON.stringify(defaultState));

function saveGame() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
}

function loadGame() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    try {
        const parsed = JSON.parse(raw);
        gameState = {
            ...JSON.parse(JSON.stringify(defaultState)),
            ...parsed,
            flags: { ...defaultState.flags, ...(parsed.flags || {}) }
        };
        return true;
    } catch (e) {
        return false;
    }
}

function resetGameStorage() {
    localStorage.removeItem(STORAGE_KEY);
    gameState = JSON.parse(JSON.stringify(defaultState));
}

// ==========================================
// 3. SISTEM QUEST, INVENTORY, MEMORY & TOAST
// ==========================================
function showToast(msg) {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3100);
}

function addItem(itemId) {
    if (!gameState.inventory.includes(itemId)) {
        gameState.inventory.push(itemId);
        audio.sfxItem();
        const item = ITEM_CATALOG[itemId];
        showToast(`Item Didapat: ${item.icon} ${item.name}`);
        saveGame();
        updateHUD();
    }
}

function hasItem(itemId) {
    return gameState.inventory.includes(itemId);
}

function completeQuest(questId) {
    if (!gameState.questsCompleted.includes(questId)) {
        gameState.questsCompleted.push(questId);
        const q = QUEST_LIST.find(item => item.id === questId);
        if (q) showToast(`✅ Quest Selesai: ${q.text}`);
        saveGame();
        updateHUD();
    }
}

function unlockMemory(memKey) {
    const mem = birthdayConfig.memories[memKey];
    if (!mem) return;

    const isNew = !gameState.memoriesUnlocked.includes(memKey);
    if (isNew) {
        gameState.memoriesUnlocked.push(memKey);
        audio.sfxItem();
        saveGame();
    }

    // Tampilkan modal Memory Unlocked
    const frame = document.getElementById("unlock-photo-frame");
    frame.style.backgroundColor = mem.color || "#FFE0B2";
    frame.innerHTML = mem.image
        ? `<img src="${mem.image}" alt="${mem.title}">`
        : `<span>${mem.icon || "📸"}</span>`;

    document.getElementById("unlock-photo-title").textContent = mem.title;
    document.getElementById("unlock-photo-msg").textContent = `"${mem.message}"`;
    document.getElementById("modal-memory-unlock").classList.remove("hidden");
}

function updateHUD() {
    const count = gameState.questsCompleted.length;
    document.getElementById("quest-progress-text").textContent = `Quest: ${count}/${QUEST_LIST.length}`;

    const nextQuest = QUEST_LIST.find(q => !gameState.questsCompleted.includes(q.id));
    document.getElementById("current-objective-text").textContent = nextQuest
        ? nextQuest.text
        : "Semua misi selesai! 🎉";

    const areaNames = {
        yard: "Area 1: Halaman Rumah",
        living: "Area 2: Ruang Tamu",
        bedroom: "Area 3: Kamar Pribadi",
        secret: "Area 4: Secret Garden ✨"
    };
    document.getElementById("area-indicator").textContent = areaNames[gameState.area] || "";
}

// ==========================================
// 4. DIALOG SYSTEM (Visual Novel Typing)
// ==========================================
const dialogBox = document.getElementById("dialog-box");
const dialogSpeaker = document.getElementById("dialog-speaker");
const dialogText = document.getElementById("dialog-text");
const dialogNextBtn = document.getElementById("dialog-next-btn");

let dialogQueue = [];
let dialogCallback = null;
let isTyping = false;
let typingTimer = null;
let currentFullLine = "";

function startDialog(speaker, lines, onComplete = null) {
    audio.sfxInteract();
    dialogSpeaker.textContent = speaker;
    dialogQueue = Array.isArray(lines) ? [...lines] : [lines];
    dialogCallback = onComplete;
    dialogBox.classList.remove("hidden");
    showNextDialogLine();
}

function showNextDialogLine() {
    if (isTyping) {
        // Selesaikan ketikan seketika jika diklik saat sedang mengetik
        clearInterval(typingTimer);
        dialogText.textContent = currentFullLine;
        isTyping = false;
        return;
    }

    if (dialogQueue.length === 0) {
        dialogBox.classList.add("hidden");
        if (dialogCallback) {
            const cb = dialogCallback;
            dialogCallback = null;
            cb();
        }
        return;
    }

    currentFullLine = dialogQueue.shift();
    dialogText.textContent = "";
    isTyping = true;
    let idx = 0;

    typingTimer = setInterval(() => {
        dialogText.textContent += currentFullLine.charAt(idx);
        idx++;
        if (idx >= currentFullLine.length) {
            clearInterval(typingTimer);
            isTyping = false;
        }
    }, 24);
}

dialogNextBtn.addEventListener("click", showNextDialogLine);

// ==========================================
// 5. WORLD MAPS & INTERACTIVE OBJECTS
// ==========================================
const MAPS = {
    yard: {
        bgColor: "#7CB342",
        floorAccent: "#8BC34A",
        walls: [
            // Pagar keliling & dinding depan rumah
            { x: 0, y: 0, w: 960, h: 140, color: "#D7CCC8", label: "Dinding Rumah" },
            { x: 0, y: 0, w: 30, h: 540, color: "#5D4037" },
            { x: 930, y: 0, w: 30, h: 540, color: "#5D4037" },
            { x: 0, y: 510, w: 960, h: 30, color: "#5D4037" }
        ],
        decorations: [
            // Atap rumah
            { x: 180, y: 0, w: 600, h: 95, color: "#8D6E63", type: "roof" },
            // Jalan setapak menuju pintu
            { x: 430, y: 140, w: 100, h: 370, color: "#EFEBE9", type: "path" },
            // Jendela rumah
            { x: 270, y: 65, w: 70, h: 50, color: "#81D4FA", type: "window" },
            { x: 620, y: 65, w: 70, h: 50, color: "#81D4FA", type: "window" }
        ],
        objects: [
            {
                id: "house_door", x: 445, y: 115, w: 70, h: 40, solid: true,
                color: "#6D4C41", icon: "🚪", name: "Pintu Utama",
                interact: () => {
                    if (gameState.flags.houseUnlocked || hasItem("kunci")) {
                        gameState.flags.houseUnlocked = true;
                        saveGame();
                        changeArea("living", 460, 430);
                    } else {
                        startDialog("🚪 Pintu Rumah", [
                            "Pintunya terkunci rapat.",
                            "Sepertinya kamu harus memeriksa kotak surat dan sekitar halaman untuk menemukan kuncinya."
                        ]);
                    }
                }
            },
            {
                id: "mailbox", x: 565, y: 230, w: 44, h: 54, solid: true,
                color: "#E53935", icon: "📬", name: "Kotak Surat",
                interact: () => {
                    if (!hasItem("surat")) {
                        startDialog("📬 Kotak Surat", [
                            "Ada sebuah amplop berwarna krem di dalamnya!",
                            `Tertulis: 'Untuk ${birthdayConfig.birthdayPerson} — Kunci rumah kusimpan di balik pot bunga sebelah kiri. Masuklah!'`
                        ], () => {
                            addItem("surat");
                            completeQuest("q1");
                        });
                    } else {
                        startDialog("📬 Kotak Surat", "Isi suratnya: 'Kunci rumah ada di balik pot bunga sebelah kiri!'");
                    }
                }
            },
            {
                id: "flower_pot", x: 350, y: 155, w: 46, h: 46, solid: true,
                color: "#FF7043", icon: "🪴", name: "Pot Bunga",
                interact: () => {
                    if (!hasItem("surat")) {
                        startDialog("🪴 Pot Bunga", "Bunga matahari kecil yang tumbuh segar. Sepertinya ada sesuatu di bawahnya, tapi coba cek kotak surat dulu.");
                    } else if (!hasItem("kunci")) {
                        startDialog("🪴 Pot Bunga", [
                            "Kamu menggeser pot bunga perlahan...",
                            "Ting! Ada sebuah kunci mengkilap tersembunyi di bawahnya!"
                        ], () => {
                            addItem("kunci");
                            completeQuest("q2");
                        });
                    } else {
                        startDialog("🪴 Pot Bunga", "Pot bunga yang cantik. Kuncinya sudah kamu ambil.");
                    }
                }
            },
            {
                id: "yard_bench", x: 140, y: 310, w: 110, h: 50, solid: true,
                color: "#A1887F", icon: "🪑", name: "Bangku Taman",
                interact: () => {
                    startDialog("🪑 Bangku Taman", [
                        "Di atas bangku taman ini tertinggal sebuah foto polaroid lama!",
                        "Kamu menyimpannya ke dalam album kenangan."
                    ], () => unlockMemory("yardPhoto"));
                }
            },
            {
                id: "yard_tree", x: 750, y: 260, w: 90, h: 90, solid: true,
                color: "#2E7D32", icon: "🌳", name: "Pohon Rindang",
                interact: () => {
                    startDialog("🌳 Pohon Rindang", "Angin sepoi-sepoi bertiup melewati dedaunan. Rasanya hari ini akan menjadi hari yang menyenangkan.");
                }
            },
            {
                id: "garden_lamp", x: 365, y: 360, w: 36, h: 52, solid: true,
                color: "#FFD54F", icon: "🏮", name: "Lampu Taman",
                interact: () => {
                    gameState.flags.lampClicks++;
                    if (gameState.flags.lampClicks === 3) {
                        if (!gameState.easterEggs.includes("lamp_egg")) {
                            gameState.easterEggs.push("lamp_egg");
                            audio.sfxItem();
                            showToast("✨ Easter Egg #1: Rahasia Lampu Taman!");
                            saveGame();
                        }
                        startDialog("🏮 Lampu Taman", "Klik 3x! Lampu taman berkedip-kedip membentuk kode morse: 'H-B-D!' 💡");
                    } else {
                        startDialog("🏮 Lampu Taman", `Lampu taman menyala hangat. (Diketuk ${gameState.flags.lampClicks}x)`);
                    }
                }
            },
            {
                id: "sign_board", x: 565, y: 390, w: 48, h: 48, solid: true,
                color: "#8D6E63", icon: "🪧", name: "Papan Petunjuk",
                interact: () => {
                    startDialog("🪧 Papan Kayu", `Selamat datang di Rumah Kejutan ${birthdayConfig.birthdayPerson}! Jelajahi setiap sudut ruangan ya.`);
                }
            }
        ]
    },

    living: {
        bgColor: "#EFEBE9",
        floorAccent: "#D7CCC8",
        walls: [
            { x: 0, y: 0, w: 960, h: 70, color: "#6D4C41" },
            { x: 0, y: 0, w: 35, h: 540, color: "#6D4C41" },
            { x: 925, y: 0, w: 35, h: 540, color: "#6D4C41" },
            { x: 0, y: 505, w: 420, h: 35, color: "#6D4C41" },
            { x: 540, y: 505, w: 420, h: 35, color: "#6D4C41" }
        ],
        decorations: [
            { x: 320, y: 210, w: 320, h: 170, color: "#FFCCBC", type: "rug" }
        ],
        objects: [
            {
                id: "exit_yard", x: 430, y: 495, w: 100, h: 35, solid: false,
                color: "#8D6E63", icon: "⬇️", name: "Keluar ke Halaman",
                interact: () => changeArea("yard", 465, 175)
            },
            {
                id: "bedroom_door", x: 885, y: 220, w: 40, h: 90, solid: true,
                color: "#5D4037", icon: "🚪", name: "Pintu Kamar",
                interact: () => {
                    if (hasItem("pita")) {
                        changeArea("bedroom", 100, 260);
                    } else {
                        startDialog("🚪 Pintu Kamar", [
                            "Pintu kamar ini meminta kata sandi berupa sebuah benda.",
                            "Coba periksa rak buku di ruang tamu untuk mencari petunjuk!"
                        ]);
                    }
                }
            },
            {
                id: "bookshelf", x: 110, y: 75, w: 120, h: 55, solid: true,
                color: "#795548", icon: "📚", name: "Rak Buku",
                interact: () => {
                    if (!hasItem("pita")) {
                        startDialog("📚 Rak Buku", [
                            "Di sela-sela buku favoritmu, terselip sebuah catatan dan Pita Emas!",
                            "Catatan: 'Gunakan pita ini untuk membuka kotak kejutan di dalam kamar.'"
                        ], () => {
                            addItem("pita");
                            completeQuest("q3");
                        });
                    } else {
                        startDialog("📚 Rak Buku", "Rak buku yang rapi. Kamu sudah mengambil Pita Emas dari sini.");
                    }
                }
            },
            {
                id: "living_tv", x: 420, y: 75, w: 120, h: 50, solid: true,
                color: "#37474F", icon: "📺", name: "Televisi",
                interact: () => {
                    if (!gameState.easterEggs.includes("tv_egg")) {
                        gameState.easterEggs.push("tv_egg");
                        saveGame();
                    }
                    startDialog("📺 Layar TV", [
                        "Breaking News! Hari ini adalah hari ulang tahun paling spesial tahun ini!",
                        "Cuaca diprediksi cerah dengan hujan kebahagiaan sepanjang hari. ☀️🎉"
                    ]);
                }
            },
            {
                id: "living_sofa", x: 390, y: 240, w: 180, h: 65, solid: true,
                color: "#FF8A65", icon: "🛋️", name: "Sofa Hangat",
                interact: () => {
                    startDialog("🛋️ Sofa Empuk", "Sofa yang sangat nyaman untuk bersantai sambil menonton film.");
                }
            },
            {
                id: "living_photo", x: 680, y: 75, w: 60, h: 48, solid: true,
                color: "#FFD54F", icon: "🖼️", name: "Bingkai Foto",
                interact: () => {
                    startDialog("🖼️ Bingkai Foto Ruang Tamu", [
                        "Sebuah foto yang dipajang manis di dinding ruang tamu.",
                        "Kenangan ini tersimpan di galeri!"
                    ], () => unlockMemory("livingRoomPhoto"));
                }
            },
            {
                id: "living_plant", x: 70, y: 400, w: 54, h: 64, solid: true,
                color: "#66BB6A", icon: "🌿", name: "Tanaman Hias",
                interact: () => {
                    gameState.flags.plantClicks++;
                    saveGame();
                    if (gameState.flags.plantClicks === 3) {
                        if (!gameState.easterEggs.includes("plant_egg")) {
                            gameState.easterEggs.push("plant_egg");
                            audio.sfxItem();
                            showToast("✨ Easter Egg #2: Tanaman yang Bahagia!");
                            saveGame();
                        }
                        startDialog("🌿 Tanaman Hias", "Daunnya bergoyang-goyang seperti ikut menyanyikan lagu ulang tahun! 🎶");
                    } else {
                        startDialog("🌿 Tanaman Hias", `Tanamannya terlihat segar dan rajin disiram. (Disentuh ${gameState.flags.plantClicks}x)`);
                    }
                }
            },
            {
                id: "living_rug_spot", x: 560, y: 330, w: 64, h: 44, solid: false,
                color: "#FFAB91", icon: "🧶", name: "Karpet Lembut",
                interact: () => {
                    gameState.flags.rugClicks++;
                    saveGame();
                    if (gameState.flags.rugClicks === 3) {
                        if (!gameState.easterEggs.includes("rug_egg")) {
                            gameState.easterEggs.push("rug_egg");
                            audio.sfxItem();
                            showToast("✨ Easter Egg #3: Gulungan Benang Rahasia!");
                            saveGame();
                        }
                        startDialog("🧶 Karpet Lembut", "Ada gulungan benang yang membentuk tulisan kecil: 'Kamu hebat!' 💛");
                    } else {
                        startDialog("🧶 Karpet Lembut", `Karpetnya empuk sekali dan hangat di kaki. (Diinjak ${gameState.flags.rugClicks}x)`);
                    }
                }
            }
        ]
    },

    bedroom: {
        bgColor: "#F3E5F5",
        floorAccent: "#EBD7F0",
        walls: [
            { x: 0, y: 0, w: 960, h: 70, color: "#6A4C7D" },
            { x: 0, y: 0, w: 35, h: 540, color: "#6A4C7D" },
            { x: 925, y: 0, w: 35, h: 540, color: "#6A4C7D" },
            { x: 0, y: 505, w: 960, h: 35, color: "#6A4C7D" }
        ],
        decorations: [
            { x: 340, y: 250, w: 280, h: 190, color: "#CE93D8", type: "rug" }
        ],
        objects: [
            {
                id: "exit_living", x: 35, y: 210, w: 45, h: 100, solid: false,
                color: "#8D6E63", icon: "🚪", name: "Keluar ke Ruang Tamu",
                interact: () => changeArea("living", 840, 265)
            },
            {
                id: "bedroom_bed", x: 600, y: 85, w: 200, h: 110, solid: true,
                color: "#F8BBD0", icon: "🛏️", name: "Tempat Tidur",
                interact: () => {
                    startDialog("🛏️ Tempat Tidur", "Seprai yang rapi dan bantal yang empuk. Rasanya ingin rebahan sebentar... tapi petualangan belum selesai!");
                }
            },
            {
                id: "bedroom_desk", x: 120, y: 78, w: 150, h: 58, solid: true,
                color: "#8D6E63", icon: "📝", name: "Meja Belajar",
                interact: () => {
                    startDialog("📝 Meja Belajar", [
                        "Ada sebuah catatan kecil di atas meja:",
                        "'Kotak di tengah kamar hanya bisa dibuka dengan Pita Emas. Isinya akan membuka jalan menuju tempat rahasia.'"
                    ]);
                }
            },
            {
                id: "bedroom_photo", x: 420, y: 75, w: 60, h: 48, solid: true,
                color: "#FFD54F", icon: "🖼️", name: "Bingkai Foto",
                interact: () => {
                    startDialog("🖼️ Bingkai Foto Kamar", [
                        "Sebuah foto kecil terselip di bingkai dinding kamar.",
                        "Kenangan ini tersimpan di galeri!"
                    ], () => unlockMemory("bedroomPhoto"));
                }
            },
            {
                id: "bedroom_teddy", x: 90, y: 380, w: 54, h: 60, solid: true,
                color: "#BCAAA4", icon: "🧸", name: "Boneka Beruang",
                interact: () => {
                    startDialog("🧸 Boneka Beruang", "Boneka ini seperti tersenyum padamu. Seolah berkata: 'Selamat ulang tahun!' 🎉");
                }
            },
            {
                id: "mystery_box", x: 440, y: 310, w: 70, h: 60, solid: true,
                color: "#AB47BC", icon: "🎁", name: "Kotak Rahasia",
                interact: () => {
                    if (!hasItem("pita")) {
                        startDialog("🎁 Kotak Rahasia", [
                            "Sebuah kotak misterius dengan simpul kosong di bagian atasnya.",
                            "Sepertinya kamu butuh sebuah pita untuk membukanya."
                        ]);
                    } else if (!gameState.flags.roomBoxOpened) {
                        startDialog("🎁 Kotak Rahasia", [
                            "Kamu mengikatkan Pita Emas pada simpul kotak itu...",
                            "Klik! Kotaknya terbuka dan memunculkan sebuah kristal bercahaya.",
                            "Secret Token! Sepertinya ini kunci menuju portal di sisi kanan kamar."
                        ], () => {
                            gameState.flags.roomBoxOpened = true;
                            gameState.flags.secretUnlocked = true;
                            addItem("token");
                            completeQuest("q4");
                        });
                    } else {
                        startDialog("🎁 Kotak Rahasia", "Kotaknya sudah kosong. Secret Token sudah ada di tasmu.");
                    }
                }
            },
            {
                id: "secret_portal", x: 850, y: 230, w: 60, h: 100, solid: false,
                color: "#7E57C2", icon: "🌀", name: "Portal Secret Garden",
                interact: () => {
                    if (hasItem("token")) {
                        startDialog("🌀 Portal", [
                            "Secret Token di tasmu bersinar terang...",
                            "Portal berputar dan membawamu ke sebuah tempat yang ajaib!"
                        ], () => changeArea("secret", 140, 270));
                    } else {
                        startDialog("🌀 Portal", [
                            "Sebuah portal berpendar redup, tapi belum mau terbuka.",
                            "Sepertinya ia menunggu sebuah kristal. Coba buka kotak di tengah kamar!"
                        ]);
                    }
                }
            }
        ]
    },

    secret: {
        bgColor: "#1B3A2A",
        floorAccent: "#22492F",
        walls: [
            { x: 0, y: 0, w: 960, h: 40, color: "#14532D" },
            { x: 0, y: 0, w: 30, h: 540, color: "#14532D" },
            { x: 930, y: 0, w: 30, h: 540, color: "#14532D" },
            { x: 0, y: 510, w: 960, h: 30, color: "#14532D" }
        ],
        decorations: [
            { x: 380, y: 170, w: 200, h: 170, color: "#4FC3F7", type: "pond" }
        ],
        objects: [
            {
                id: "return_portal", x: 30, y: 215, w: 55, h: 110, solid: false,
                color: "#7E57C2", icon: "🌀", name: "Kembali ke Kamar",
                interact: () => changeArea("bedroom", 840, 270)
            },
            {
                id: "secret_fountain", x: 430, y: 200, w: 100, h: 100, solid: true,
                color: "#81D4FA", icon: "⛲", name: "Air Mancur",
                interact: () => {
                    startDialog("⛲ Air Mancur", "Airnya berkilau seperti taburan bintang. Suara gemericiknya terdengar seperti melodi lembut.");
                }
            },
            {
                id: "secret_tree_left", x: 150, y: 90, w: 90, h: 90, solid: true,
                color: "#2E7D32", icon: "🌳", name: "Pohon Ajaib",
                interact: () => {
                    startDialog("🌳 Pohon Ajaib", "Daun-daunnya bercahaya samar. Kunang-kunang beterbangan di sekitarnya.");
                }
            },
            {
                id: "secret_tree_right", x: 730, y: 90, w: 90, h: 90, solid: true,
                color: "#2E7D32", icon: "🌲", name: "Pohon Pinus",
                interact: () => {
                    startDialog("🌲 Pohon Pinus", "Dari atas dahan, terdengar suara burung kecil yang seperti bersiul 'selamat ulang tahun'.");
                }
            },
            {
                id: "secret_flower_left", x: 210, y: 380, w: 54, h: 54, solid: true,
                color: "#F48FB1", icon: "🌷", name: "Bunga Tulip",
                interact: () => {
                    startDialog("🌷 Bunga Tulip", "Kelopaknya mekar tepat saat kamu mendekat. Wangi sekali!");
                }
            },
            {
                id: "secret_flower_right", x: 700, y: 380, w: 54, h: 54, solid: true,
                color: "#FFCC80", icon: "🌻", name: "Bunga Matahari",
                interact: () => {
                    startDialog("🌻 Bunga Matahari", "Bunga ini selalu menghadap ke arahmu, seperti ingin ikut merayakan harimu.");
                }
            },
            {
                id: "firefly_jar", x: 320, y: 390, w: 40, h: 50, solid: true,
                color: "#FFF59D", icon: "🫙", name: "Toples Kunang-kunang",
                interact: () => {
                    gameState.flags.fireflyClicks = (gameState.flags.fireflyClicks || 0) + 1;
                    saveGame();
                    if (gameState.flags.fireflyClicks === 3) {
                        if (!gameState.easterEggs.includes("firefly_egg")) {
                            gameState.easterEggs.push("firefly_egg");
                            audio.sfxItem();
                            showToast("✨ Easter Egg #4: Kunang-kunang Rahasia!");
                            saveGame();
                        }
                        startDialog("🫙 Toples Kunang-kunang", "Cahayanya berkedip membentuk tulisan: 'Semoga semua harapanmu terkabul!' ✨");
                    } else {
                        startDialog("🫙 Toples Kunang-kunang", `Cahaya hangat berkedip pelan di dalam toples. (Diketuk ${gameState.flags.fireflyClicks}x)`);
                    }
                }
            },
            {
                id: "card_pedestal", x: 430, y: 80, w: 100, h: 70, solid: true,
                color: "#BCAAA4", icon: "🎂", name: "Altar Kartu",
                interact: () => {
                    if (!hasItem("kartu")) {
                        startDialog("🎂 Altar Kartu", [
                            "Di atas altar batu itu, sebuah kartu berkilau menunggumu...",
                            "Tertulis di depannya: 'Untuk ' dan namamu. Ini kartu ulang tahun spesial!"
                        ], () => {
                            addItem("kartu");
                            gameState.flags.cardFound = true;
                            completeQuest("q5");
                            saveGame();
                            showCard();
                        });
                    } else {
                        startDialog("🎂 Altar Kartu", "Kamu mengambil kartunya dan membacanya sekali lagi...", () => showCard());
                    }
                }
            }
        ]
    }
};

// ==========================================
// 6. ENGINE: INPUT, FISIKA, PERPINDAHAN AREA
// ==========================================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;

const PLAYER_SPEED = 165; // px per detik
const INTERACT_RANGE = 38;

let gameActive = false;
let lastTime = 0;
let animTime = 0;
let fadeAlpha = 0;
let moving = false;
let facing = 1;
let walkSfxTimer = 0;
let saveTimer = 0;
let nearestObj = null;
let sparkles = [];

const keys = {};
const joystick = { x: 0, y: 0, active: false };

function el(id) {
    return document.getElementById(id);
}

function changeArea(area, x, y) {
    gameState.area = area;
    gameState.player.x = x;
    gameState.player.y = y;
    nearestObj = null;
    fadeAlpha = 1;
    if (area === "secret") initSparkles();
    saveGame();
    updateHUD();
}

function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function playerBox(px, py) {
    return { x: px - 11, y: py - 8, w: 22, h: 14 };
}

function getSolids() {
    const map = MAPS[gameState.area];
    return [...map.walls, ...map.objects.filter(o => o.solid)];
}

function collides(box, solids) {
    return solids.some(s => rectsOverlap(box, s));
}

function tryMove(dx, dy) {
    const p = gameState.player;
    const solids = getSolids();

    const nx = Math.min(Math.max(p.x + dx, 14), W - 14);
    if (!collides(playerBox(nx, p.y), solids)) p.x = nx;

    const ny = Math.min(Math.max(p.y + dy, 12), H - 8);
    if (!collides(playerBox(p.x, ny), solids)) p.y = ny;
}

function findNearestObject() {
    const map = MAPS[gameState.area];
    const p = gameState.player;
    let best = null;
    let bestDist = INTERACT_RANGE;
    map.objects.forEach(o => {
        const dx = Math.max(o.x - p.x, 0, p.x - (o.x + o.w));
        const dy = Math.max(o.y - p.y, 0, p.y - (o.y + o.h));
        const d = Math.hypot(dx, dy);
        if (d <= bestDist) {
            bestDist = d;
            best = o;
        }
    });
    return best;
}

function isDialogOpen() {
    return !dialogBox.classList.contains("hidden");
}

function anyModalOpen() {
    return [...document.querySelectorAll(".modal-backdrop")].some(m => !m.classList.contains("hidden"));
}

function anyOverlayOpen() {
    return ["opening-screen", "card-cinematic", "gift-ending-screen"]
        .some(id => !el(id).classList.contains("hidden"));
}

function uiBlocked() {
    return !gameActive || isDialogOpen() || anyModalOpen() || anyOverlayOpen();
}

function tryInteract() {
    if (isDialogOpen()) {
        showNextDialogLine();
        return;
    }
    if (uiBlocked() || !nearestObj) return;
    nearestObj.interact();
}

function updateInteractPrompt() {
    const prompt = el("interact-prompt");
    const mobileBtn = el("mobile-interact-btn");
    if (nearestObj && !uiBlocked()) {
        const noPrefix = /^(Keluar|Portal|Kembali)/.test(nearestObj.name);
        el("interact-label").textContent = noPrefix ? nearestObj.name : `Periksa ${nearestObj.name}`;
        prompt.classList.remove("hidden");
        mobileBtn.classList.remove("hidden");
    } else {
        prompt.classList.add("hidden");
        mobileBtn.classList.add("hidden");
    }
}

function update(dt) {
    const blocked = uiBlocked();
    let ix = 0;
    let iy = 0;

    if (!blocked) {
        if (keys["arrowleft"] || keys["a"]) ix -= 1;
        if (keys["arrowright"] || keys["d"]) ix += 1;
        if (keys["arrowup"] || keys["w"]) iy -= 1;
        if (keys["arrowdown"] || keys["s"]) iy += 1;
        if (joystick.active) {
            ix += joystick.x;
            iy += joystick.y;
        }
    }

    const len = Math.hypot(ix, iy);
    moving = len > 0.1;

    if (moving) {
        const scale = Math.min(len, 1) / len;
        const dx = ix * scale * PLAYER_SPEED * dt;
        const dy = iy * scale * PLAYER_SPEED * dt;
        if (Math.abs(ix) > 0.1) facing = ix > 0 ? 1 : -1;
        tryMove(dx, dy);

        walkSfxTimer -= dt;
        if (walkSfxTimer <= 0) {
            audio.sfxStep();
            walkSfxTimer = 0.3;
        }

        saveTimer += dt;
        if (saveTimer > 2) {
            saveGame();
            saveTimer = 0;
        }
    }

    nearestObj = blocked ? null : findNearestObject();
    updateInteractPrompt();
}

// ==========================================
// 7. RENDERER
// ==========================================
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

function roundedRect(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

function initSparkles() {
    sparkles = Array.from({ length: 55 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1 + Math.random() * 2.4,
        ph: Math.random() * Math.PI * 2,
        sp: 0.6 + Math.random() * 1.6
    }));
}

function drawDecoration(d) {
    ctx.save();
    if (d.type === "roof") {
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        for (let ry = d.y + 14; ry < d.y + d.h; ry += 18) {
            ctx.fillRect(d.x, ry, d.w, 3);
        }
    } else if (d.type === "path") {
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.fillStyle = "rgba(141,110,99,0.25)";
        for (let py = d.y + 10; py < d.y + d.h; py += 36) {
            roundedRect(d.x + 12, py, d.w - 24, 22, 8);
            ctx.fill();
        }
    } else if (d.type === "window") {
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = "#5D4037";
        ctx.lineWidth = 4;
        ctx.strokeRect(d.x, d.y, d.w, d.h);
        ctx.beginPath();
        ctx.moveTo(d.x + d.w / 2, d.y);
        ctx.lineTo(d.x + d.w / 2, d.y + d.h);
        ctx.moveTo(d.x, d.y + d.h / 2);
        ctx.lineTo(d.x + d.w, d.y + d.h / 2);
        ctx.stroke();
    } else if (d.type === "rug") {
        ctx.fillStyle = d.color;
        roundedRect(d.x, d.y, d.w, d.h, 18);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        roundedRect(d.x + 12, d.y + 12, d.w - 24, d.h - 24, 12);
        ctx.stroke();
    } else if (d.type === "pond") {
        const grad = ctx.createRadialGradient(
            d.x + d.w / 2, d.y + d.h / 2, 10,
            d.x + d.w / 2, d.y + d.h / 2, d.w / 2
        );
        grad.addColorStop(0, "rgba(129,212,250,0.95)");
        grad.addColorStop(1, "rgba(2,119,189,0.75)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(d.x + d.w / 2, d.y + d.h / 2, d.w / 2, d.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x, d.y, d.w, d.h);
    }
    ctx.restore();
}

function drawObject(o) {
    ctx.save();

    if (o.solid) {
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h - 2, o.w / 2, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = o.solid ? 0.92 : 0.55;
    ctx.fillStyle = o.color;
    roundedRect(o.x, o.y, o.w, o.h, 10);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (o === nearestObj) {
        const pulse = 0.6 + 0.4 * Math.sin(animTime * 6);
        ctx.strokeStyle = `rgba(255,255,255,${pulse})`;
        ctx.lineWidth = 3;
        roundedRect(o.x - 3, o.y - 3, o.w + 6, o.h + 6, 12);
        ctx.stroke();
    }

    if (o.icon) {
        const size = Math.max(22, Math.min(62, Math.min(o.w, o.h) * 0.78));
        ctx.font = `${size}px ${EMOJI_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#000";
        ctx.fillText(o.icon, o.x + o.w / 2, o.y + o.h / 2 + 2);
    }
    ctx.restore();
}

function drawPlayer() {
    const p = gameState.player;
    const bob = moving ? Math.sin(animTime * 14) * 2 : 0;
    const step = moving ? Math.sin(animTime * 14) * 4 : 0;

    ctx.save();

    // Bayangan
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 6, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kaki
    ctx.fillStyle = "#5D4037";
    ctx.fillRect(p.x - 8 + step, p.y - 4, 6, 10);
    ctx.fillRect(p.x + 2 - step, p.y - 4, 6, 10);

    // Badan
    ctx.fillStyle = "#FF7043";
    roundedRect(p.x - 11, p.y - 26 + bob, 22, 24, 7);
    ctx.fill();

    // Kepala
    ctx.fillStyle = "#FFCC80";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 35 + bob, 11, 0, Math.PI * 2);
    ctx.fill();

    // Rambut
    ctx.fillStyle = "#4E342E";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 37 + bob, 11, Math.PI, Math.PI * 2);
    ctx.fill();

    // Mata
    ctx.fillStyle = "#3E2723";
    ctx.beginPath();
    ctx.arc(p.x - 4 + facing * 1.5, p.y - 34 + bob, 1.8, 0, Math.PI * 2);
    ctx.arc(p.x + 4 + facing * 1.5, p.y - 34 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Pipi
    ctx.fillStyle = "rgba(255,138,101,0.55)";
    ctx.beginPath();
    ctx.arc(p.x - 7 + facing * 1.5, p.y - 31 + bob, 2.4, 0, Math.PI * 2);
    ctx.arc(p.x + 7 + facing * 1.5, p.y - 31 + bob, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Topi pesta kecil
    ctx.fillStyle = "#FFB300";
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 44 + bob);
    ctx.lineTo(p.x + 6, p.y - 44 + bob);
    ctx.lineTo(p.x, p.y - 58 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#E53935";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 58 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawLabel(text, cx, y) {
    ctx.save();
    ctx.font = "bold 14px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(text).width + 20;
    const x = Math.min(Math.max(cx - tw / 2, 6), W - tw - 6);
    const ly = Math.max(y, 6);
    ctx.fillStyle = "rgba(62,39,35,0.92)";
    roundedRect(x, ly, tw, 24, 12);
    ctx.fill();
    ctx.strokeStyle = "#FFB300";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#FFF8F0";
    ctx.fillText(text, x + tw / 2, ly + 12.5);
    ctx.restore();
}

function render() {
    const map = MAPS[gameState.area];
    if (!map) return;

    ctx.clearRect(0, 0, W, H);

    // Lantai
    ctx.fillStyle = map.bgColor;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = map.floorAccent;
    for (let ty = 0; ty < H; ty += 60) {
        for (let tx = 0; tx < W; tx += 60) {
            if ((tx / 60 + ty / 60) % 2 === 0) ctx.fillRect(tx, ty, 60, 60);
        }
    }

    // Dinding
    map.walls.forEach(w => {
        ctx.fillStyle = w.color;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = "rgba(0,0,0,0.14)";
        ctx.fillRect(w.x, w.y + w.h - 6, w.w, 6);
    });

    // Dekorasi
    map.decorations.forEach(drawDecoration);

    // Objek + pemain (diurutkan berdasarkan kedalaman)
    const entities = map.objects.map(o => ({
        y: o.solid ? o.y + o.h : o.y,
        draw: () => drawObject(o)
    }));
    entities.push({ y: gameState.player.y + 6, draw: drawPlayer });
    entities.sort((a, b) => a.y - b.y);
    entities.forEach(e => e.draw());

    // Label objek terdekat
    if (nearestObj && !uiBlocked()) {
        drawLabel(nearestObj.name, nearestObj.x + nearestObj.w / 2, nearestObj.y - 32);
    }

    // Kilauan Secret Garden
    if (gameState.area === "secret") {
        if (sparkles.length === 0) initSparkles();
        sparkles.forEach(s => {
            const a = 0.35 + 0.65 * Math.abs(Math.sin(animTime * s.sp + s.ph));
            ctx.fillStyle = `rgba(255,236,130,${a})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y - ((animTime * 6 * s.sp) % 24), s.r, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    // Efek fade saat pindah area
    if (fadeAlpha > 0) {
        ctx.fillStyle = `rgba(0,0,0,${fadeAlpha})`;
        ctx.fillRect(0, 0, W, H);
    }
}

function loop(ts) {
    const dt = Math.min((ts - lastTime) / 1000 || 0, 0.05);
    lastTime = ts;
    animTime += dt;
    if (fadeAlpha > 0) fadeAlpha = Math.max(0, fadeAlpha - dt * 2.8);
    if (gameActive) {
        update(dt);
        render();
    }
    requestAnimationFrame(loop);
}

// ==========================================
// 8. INPUT: KEYBOARD, JOYSTICK, TOMBOL
// ==========================================
window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    const typingInInput = e.target && e.target.tagName === "INPUT";

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k) && !typingInInput) {
        e.preventDefault();
    }

    if (k === "escape") {
        document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.add("hidden"));
        return;
    }

    if ((k === "e" || k === " " || k === "enter") && !typingInInput) {
        if (!e.repeat) tryInteract();
        return;
    }

    keys[k] = true;
});

window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    Object.keys(keys).forEach(k => (keys[k] = false));
    joystick.active = false;
    joystick.x = 0;
    joystick.y = 0;
});

(function setupJoystick() {
    const zone = el("joystick-zone");
    const stick = el("joystick-stick");
    const MAX_RADIUS = 40;
    let pointerId = null;

    function updateStick(e) {
        const rect = zone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > MAX_RADIUS) {
            dx = (dx / dist) * MAX_RADIUS;
            dy = (dy / dist) * MAX_RADIUS;
        }
        stick.style.transform = `translate(${dx}px, ${dy}px)`;
        const nx = dx / MAX_RADIUS;
        const ny = dy / MAX_RADIUS;
        joystick.active = Math.hypot(nx, ny) > 0.2;
        joystick.x = nx;
        joystick.y = ny;
    }

    function resetStick() {
        pointerId = null;
        joystick.active = false;
        joystick.x = 0;
        joystick.y = 0;
        stick.style.transform = "translate(0, 0)";
    }

    zone.addEventListener("pointerdown", e => {
        pointerId = e.pointerId;
        zone.setPointerCapture(e.pointerId);
        updateStick(e);
    });
    zone.addEventListener("pointermove", e => {
        if (e.pointerId === pointerId) updateStick(e);
    });
    zone.addEventListener("pointerup", e => {
        if (e.pointerId === pointerId) resetStick();
    });
    zone.addEventListener("pointercancel", resetStick);
})();

el("mobile-interact-btn").addEventListener("click", tryInteract);

// ==========================================
// 9. MODAL, INVENTORY, MEMORIES, MENU
// ==========================================
function openModal(id) {
    const m = el(id);
    m.style.zIndex = "60"; // di atas layar cinematic agar bisa dibuka dari Ending
    m.classList.remove("hidden");
}

function closeModal(id) {
    el(id).classList.add("hidden");
}

document.addEventListener("click", e => {
    const closer = e.target.closest("[data-close]");
    if (closer) closeModal(closer.getAttribute("data-close"));
});

function renderInventory() {
    const grid = el("inventory-grid");
    const descBox = el("item-desc-box");
    grid.innerHTML = "";
    descBox.textContent = "Pilih item untuk melihat kegunaannya.";

    if (gameState.inventory.length === 0) {
        const empty = document.createElement("p");
        empty.className = "item-desc";
        empty.style.gridColumn = "1 / -1";
        empty.textContent = "Tasmu masih kosong. Mulailah menjelajah!";
        grid.appendChild(empty);
    }

    gameState.inventory.forEach(id => {
        const item = ITEM_CATALOG[id];
        if (!item) return;
        const slot = document.createElement("div");
        slot.className = "inv-slot";
        slot.innerHTML = `<span class="icon">${item.icon}</span><span class="name">${item.name}</span>`;
        slot.addEventListener("click", () => {
            grid.querySelectorAll(".inv-slot").forEach(s => s.classList.remove("selected"));
            slot.classList.add("selected");
            descBox.textContent = item.desc;
        });
        grid.appendChild(slot);
    });

    const list = el("quest-list");
    list.innerHTML = "";
    QUEST_LIST.forEach(q => {
        const li = document.createElement("li");
        const done = gameState.questsCompleted.includes(q.id);
        if (done) li.classList.add("done");
        li.textContent = `${done ? "✅" : "⬜"} ${q.text}`;
        list.appendChild(li);
    });
    el("modal-quest-count").textContent = `${gameState.questsCompleted.length}/${QUEST_LIST.length}`;
}

function renderMemories() {
    const grid = el("memories-grid");
    grid.innerHTML = "";

    Object.keys(birthdayConfig.memories).forEach(key => {
        const mem = birthdayConfig.memories[key];
        const unlocked = gameState.memoriesUnlocked.includes(key);
        const card = document.createElement("div");
        card.className = "polaroid-card";

        const frame = document.createElement("div");
        frame.className = "polaroid-frame";

        const title = document.createElement("strong");
        const caption = document.createElement("p");
        caption.className = "polaroid-caption";

        if (unlocked) {
            frame.style.backgroundColor = mem.color || "#FFE0B2";
            if (mem.image) {
                const img = document.createElement("img");
                img.src = mem.image;
                img.alt = mem.title;
                frame.appendChild(img);
            } else {
                frame.textContent = mem.icon || "📸";
            }
            title.textContent = mem.title;
            caption.textContent = mem.message;
        } else {
            frame.textContent = "🔒";
            title.textContent = "???";
            caption.textContent = "Kenangan ini belum ditemukan.";
        }

        card.append(frame, title, caption);
        grid.appendChild(card);
    });
}

el("btn-inventory").addEventListener("click", () => { renderInventory(); openModal("modal-inventory"); });
el("quest-hud-btn").addEventListener("click", () => { renderInventory(); openModal("modal-inventory"); });
el("btn-memories").addEventListener("click", () => { renderMemories(); openModal("modal-memories"); });
el("btn-menu").addEventListener("click", () => openModal("modal-menu"));

el("btn-audio").addEventListener("click", () => {
    audio.init();
    const muted = audio.toggleMute();
    el("btn-audio").textContent = muted ? "🔇" : "🔊";
});

el("volume-slider").addEventListener("input", e => audio.setVolume(e.target.value));

el("btn-reset-game").addEventListener("click", () => {
    if (window.confirm("Yakin ingin mengulang game dari awal? Semua progres akan terhapus.")) {
        resetGameStorage();
        location.reload();
    }
});

// ==========================================
// 10. CINEMATIC: KARTU, HADIAH, CONFETTI
// ==========================================
const confettiCanvas = el("confettiCanvas");
const confettiCtx = confettiCanvas.getContext("2d");
const CONFETTI_COLORS = ["#FF8A65", "#FFB300", "#F06292", "#4FC3F7", "#AED581", "#BA68C8", "#FFF176"];
let confettiParticles = [];
let confettiRunning = false;
let confettiTrickle = false;

function resizeConfetti() {
    const rect = confettiCanvas.parentElement.getBoundingClientRect();
    confettiCanvas.width = Math.max(rect.width, 1);
    confettiCanvas.height = Math.max(rect.height, 1);
}

function spawnConfetti(count) {
    for (let i = 0; i < count; i++) {
        confettiParticles.push({
            x: Math.random() * confettiCanvas.width,
            y: -10 - Math.random() * confettiCanvas.height * 0.4,
            vx: (Math.random() - 0.5) * 2.4,
            vy: 2 + Math.random() * 3.2,
            size: 6 + Math.random() * 7,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.25,
            color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
            round: Math.random() > 0.65
        });
    }
}

function confettiLoop() {
    if (!confettiRunning) return;
    const cw = confettiCanvas.width;
    const ch = confettiCanvas.height;
    confettiCtx.clearRect(0, 0, cw, ch);

    if (confettiTrickle && Math.random() < 0.35) spawnConfetti(2);

    confettiParticles = confettiParticles.filter(p => p.y < ch + 20);
    confettiParticles.forEach(p => {
        p.x += p.vx + Math.sin(p.y * 0.02) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        confettiCtx.save();
        confettiCtx.translate(p.x, p.y);
        confettiCtx.rotate(p.rot);
        confettiCtx.fillStyle = p.color;
        if (p.round) {
            confettiCtx.beginPath();
            confettiCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
            confettiCtx.fill();
        } else {
            confettiCtx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        confettiCtx.restore();
    });

    if (confettiParticles.length === 0 && !confettiTrickle) {
        confettiRunning = false;
        confettiCtx.clearRect(0, 0, cw, ch);
        return;
    }
    requestAnimationFrame(confettiLoop);
}

function burstConfetti(count = 150) {
    resizeConfetti();
    spawnConfetti(count);
    if (!confettiRunning) {
        confettiRunning = true;
        requestAnimationFrame(confettiLoop);
    }
}

function stopConfetti() {
    confettiTrickle = false;
    confettiRunning = false;
    confettiParticles = [];
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
}

function showCard() {
    const name = birthdayConfig.birthdayPerson;
    el("card-recipient-label").textContent = `Untuk: ${name}`;
    el("card-inside-to").textContent = `Untuk: ${name}`;
    el("card-inside-body").textContent = birthdayConfig.greeting;
    el("birthday-card").classList.remove("opened");
    el("card-cinematic").classList.remove("hidden");
    audio.startBgm("celebration");
}

(function setupCard() {
    const card = el("birthday-card");
    card.querySelector(".card-front").addEventListener("click", () => {
        if (!card.classList.contains("opened")) {
            card.classList.add("opened");
            audio.sfxCardOpen();
        }
    });
    el("btn-proceed-gift").addEventListener("click", () => {
        el("card-cinematic").classList.add("hidden");
        showGiftStage();
    });
})();

let giftOpening = false;

function showGiftStage() {
    giftOpening = false;
    stopConfetti();
    el("gift-ending-screen").classList.remove("hidden");
    el("gift-box-stage").classList.remove("hidden");
    el("final-ending-stage").classList.add("hidden");
    el("interactive-gift-box").classList.remove("opened");
    el("gift-instruction").textContent = "Klik kotak hadiah untuk membukanya!";
    resizeConfetti();
}

function openGiftBox() {
    if (giftOpening) return;
    giftOpening = true;
    el("interactive-gift-box").classList.add("opened");
    el("gift-instruction").textContent = "✨ ✨ ✨";
    audio.sfxGiftOpen();
    burstConfetti(180);
    setTimeout(showFinalEnding, 1100);
}

function showFinalEnding() {
    const gift = birthdayConfig.gift;

    el("gift-box-stage").classList.add("hidden");
    el("final-ending-stage").classList.remove("hidden");

    const media = el("gift-media-container");
    media.innerHTML = "";
    if (gift.image) {
        const img = document.createElement("img");
        img.src = gift.image;
        img.alt = gift.title;
        media.appendChild(img);
    } else {
        const art = document.createElement("div");
        art.className = "gift-placeholder-art";
        art.textContent = "🎁";
        media.appendChild(art);
    }

    el("gift-reveal-title").textContent = gift.title;
    el("gift-reveal-msg").textContent = gift.message;

    const link = el("gift-reveal-link");
    if (gift.link) {
        link.href = gift.link;
        link.textContent = gift.linkText || "Buka Kejutan";
        link.classList.remove("hidden");
    } else {
        link.classList.add("hidden");
    }

    el("ending-personal-quote").textContent = birthdayConfig.endingMessage;
    el("ending-sender").textContent = `❤️ From ${birthdayConfig.senderName}`;

    gameState.flags.giftOpened = true;
    completeQuest("q6");
    saveGame();

    confettiTrickle = true;
    burstConfetti(120);
}

el("interactive-gift-box").addEventListener("click", openGiftBox);

el("btn-ending-memories").addEventListener("click", () => {
    renderMemories();
    openModal("modal-memories");
});

el("btn-ending-replay").addEventListener("click", () => {
    resetGameStorage();
    location.reload();
});

// ==========================================
// 11. OPENING & START GAME
// ==========================================
function startGame(isNew) {
    audio.init();
    el("opening-screen").classList.add("hidden");
    el("hud").classList.remove("hidden");

    if (!MAPS[gameState.area]) {
        gameState.area = "yard";
        gameState.player = { ...defaultState.player };
    }
    if (typeof gameState.player.x !== "number" || typeof gameState.player.y !== "number") {
        gameState.player = { ...defaultState.player };
    }

    if (gameState.area === "secret") initSparkles();

    gameActive = true;
    fadeAlpha = 1;
    updateHUD();
    audio.startBgm("explore");

    if (isNew) {
        startDialog("✨ Petualangan Dimulai", [
            `Selamat ulang tahun, ${birthdayConfig.birthdayPerson}! 🎉`,
            "Ada kejutan yang menunggumu di rumah ini. Jelajahi setiap sudut dan kumpulkan petunjuknya.",
            "Mulailah dengan memeriksa kotak surat di halaman. Gunakan WASD / panah untuk berjalan dan E untuk berinteraksi."
        ]);
    }
}

(function setupOpening() {
    const screen = el("opening-screen");
    const t1 = el("opening-text-1");
    const t2 = el("opening-text-2");
    const actions = el("opening-actions");
    const timers = [];

    if (localStorage.getItem(STORAGE_KEY)) {
        el("btn-continue").classList.remove("hidden");
    }

    timers.push(setTimeout(() => {
        t1.classList.add("hidden");
        t2.classList.remove("hidden");
    }, 2600));
    timers.push(setTimeout(() => actions.classList.remove("hidden"), 5600));

    // Klik di layar untuk melewati animasi pembuka
    screen.addEventListener("click", () => {
        if (actions.classList.contains("hidden")) {
            timers.forEach(clearTimeout);
            t1.classList.add("hidden");
            t2.classList.remove("hidden");
            actions.classList.remove("hidden");
        }
    });

    el("btn-start-new").addEventListener("click", e => {
        e.stopPropagation();
        resetGameStorage();
        startGame(true);
    });

    el("btn-continue").addEventListener("click", e => {
        e.stopPropagation();
        if (loadGame()) {
            startGame(false);
        } else {
            resetGameStorage();
            startGame(true);
        }
    });
})();

requestAnimationFrame(loop);
