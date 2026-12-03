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
// 6. ENGINE 3D (WebGL murni, tanpa library & tanpa CDN)
//    Data peta 2D di atas dipakai ulang sebagai denah dunia 3D.
// ==========================================
const U = 1 / 40;                  // 1 unit peta = 0.025 meter
const MAP_W = 960;
const MAP_H = 540;
const WORLD_W = MAP_W * U;         // 24 m
const WORLD_H = MAP_H * U;         // 13.5 m
const PLAYER_SPEED = 165;          // unit peta per detik (~4.1 m/s)
const INTERACT_RANGE = 38;
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

const canvas = document.getElementById("gameCanvas");
const gl = canvas.getContext("webgl", { antialias: true, alpha: false }) ||
           canvas.getContext("experimental-webgl");

function el(id) {
    return document.getElementById(id);
}

let gameActive = false;
let lastTime = 0;
let animTime = 0;
let fadeAlpha = 0;
let moving = false;
let facingAngle = Math.PI;
let walkSfxTimer = 0;
let saveTimer = 0;
let nearestObj = null;
let scene = null;

// Kamera orbit (third person)
let camYaw = Math.PI;
let camPitch = 0.62;
let camDist = 6.4;
let camT = 1;
let camOff = null;

const keys = {};
const joystick = { x: 0, y: 0, active: false };

// ------------------------------------------
// Matematika matriks (column-major)
// ------------------------------------------
function m4mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
            let s = 0;
            for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
            o[c * 4 + r] = s;
        }
    }
    return o;
}

function m4persp(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2);
    const o = new Float32Array(16);
    o[0] = t / asp;
    o[5] = t;
    o[10] = (f + n) / (n - f);
    o[11] = -1;
    o[14] = (2 * f * n) / (n - f);
    return o;
}

function m4lookAt(e, t, u) {
    let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
    let l = Math.hypot(zx, zy, zz);
    zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy;
    let xy = u[2] * zx - u[0] * zz;
    let xz = u[0] * zy - u[1] * zx;
    l = Math.hypot(xx, xy, xz);
    xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return {
        m: new Float32Array([
            xx, yx, zx, 0,
            xy, yy, zy, 0,
            xz, yz, zz, 0,
            -(xx * e[0] + xy * e[1] + xz * e[2]),
            -(yx * e[0] + yy * e[1] + yz * e[2]),
            -(zx * e[0] + zy * e[1] + zz * e[2]),
            1
        ]),
        right: [xx, xy, xz],
        up: [yx, yy, yz]
    };
}

function m4rotY(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}

function m4rotX(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}

function hex(c) {
    if (Array.isArray(c)) return c;
    const n = parseInt(c.replace("#", ""), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function shade(c, f) {
    const a = hex(c);
    return [Math.min(a[0] * f, 1), Math.min(a[1] * f, 1), Math.min(a[2] * f, 1)];
}

// ------------------------------------------
// Shader & mesh
// ------------------------------------------
const SOLID_VS = `
attribute vec3 aPos;
attribute vec3 aNor;
uniform mat4 uVP;
uniform mat4 uM;
uniform mat3 uN;
varying vec3 vN;
varying vec3 vW;
void main() {
    vec4 w = uM * vec4(aPos, 1.0);
    vW = w.xyz;
    vN = normalize(uN * aNor);
    gl_Position = uVP * w;
}`;

const SOLID_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN;
varying vec3 vW;
uniform vec3 uColor;
uniform vec3 uColor2;
uniform float uCheck;
uniform float uAlpha;
uniform float uEmis;
uniform vec3 uLightDir;
uniform vec3 uLightCol;
uniform vec3 uAmb;
uniform vec3 uFogCol;
uniform vec2 uFog;
uniform vec3 uCam;
void main() {
    vec3 base = uColor;
    if (uCheck > 0.0) {
        float c = mod(floor(vW.x / uCheck) + floor(vW.z / uCheck), 2.0);
        base = mix(uColor, uColor2, c);
    }
    vec3 n = normalize(vN);
    float d = max(dot(n, uLightDir), 0.0);
    float hemi = 0.65 + 0.35 * n.y;
    vec3 lit = base * (uAmb * hemi + uLightCol * d);
    lit = mix(lit, base, uEmis);
    float f = clamp((length(vW - uCam) - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
    gl_FragColor = vec4(mix(lit, uFogCol, f), uAlpha);
}`;

const SPRITE_VS = `
attribute vec2 aPos;
attribute vec2 aUV;
uniform mat4 uVP;
uniform vec3 uCenter;
uniform vec2 uSize;
uniform vec3 uRight;
uniform vec3 uUp;
varying vec2 vUV;
void main() {
    vec3 p = uCenter + uRight * aPos.x * uSize.x + uUp * aPos.y * uSize.y;
    vUV = aUV;
    gl_Position = uVP * vec4(p, 1.0);
}`;

const SPRITE_FS = `
precision mediump float;
varying vec2 vUV;
uniform sampler2D uTex;
uniform float uAlpha;
void main() {
    vec4 t = texture2D(uTex, vUV);
    gl_FragColor = vec4(t.rgb, t.a * uAlpha);
}`;

let solidProg = null;
let spriteProg = null;
const meshes = {};
let quadMesh = null;

function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error("Shader error: " + gl.getShaderInfoLog(s));
    }
    return s;
}

function makeProgram(vs, fs, uniformNames, attribNames) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error("Link error: " + gl.getProgramInfoLog(p));
    }
    const info = { p, u: {}, a: {} };
    uniformNames.forEach(n => (info.u[n] = gl.getUniformLocation(p, n)));
    attribNames.forEach(n => (info.a[n] = gl.getAttribLocation(p, n)));
    return info;
}

function makeMesh(verts, idx) {
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vbo, ibo, count: idx.length };
}

function buildCube() {
    const v = [];
    const idx = [];
    const faces = [
        { n: [0, 0, 1],  u: [1, 0, 0],  w: [0, 1, 0] },
        { n: [0, 0, -1], u: [-1, 0, 0], w: [0, 1, 0] },
        { n: [1, 0, 0],  u: [0, 0, -1], w: [0, 1, 0] },
        { n: [-1, 0, 0], u: [0, 0, 1],  w: [0, 1, 0] },
        { n: [0, 1, 0],  u: [1, 0, 0],  w: [0, 0, -1] },
        { n: [0, -1, 0], u: [1, 0, 0],  w: [0, 0, 1] }
    ];
    faces.forEach((f, i) => {
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => {
            v.push(
                (f.n[0] + f.u[0] * a + f.w[0] * b) * 0.5,
                (f.n[1] + f.u[1] * a + f.w[1] * b) * 0.5,
                (f.n[2] + f.u[2] * a + f.w[2] * b) * 0.5,
                f.n[0], f.n[1], f.n[2]
            );
        });
        const o = i * 4;
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    return makeMesh(v, idx);
}

function buildSphere(lat = 14, lon = 22) {
    const v = [];
    const idx = [];
    for (let i = 0; i <= lat; i++) {
        const th = (i / lat) * Math.PI;
        for (let j = 0; j <= lon; j++) {
            const ph = (j / lon) * Math.PI * 2;
            const x = Math.sin(th) * Math.cos(ph);
            const y = Math.cos(th);
            const z = Math.sin(th) * Math.sin(ph);
            v.push(x * 0.5, y * 0.5, z * 0.5, x, y, z);
        }
    }
    for (let i = 0; i < lat; i++) {
        for (let j = 0; j < lon; j++) {
            const a = i * (lon + 1) + j;
            const b = a + lon + 1;
            idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
    }
    return makeMesh(v, idx);
}

function buildCylinder(topRadius, seg = 28) {
    const v = [];
    const idx = [];
    const slope = 0.5 - topRadius; // 0 untuk silinder, 0.5 untuk kerucut
    for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        const c = Math.cos(a), s = Math.sin(a);
        const nl = Math.hypot(1, slope) || 1;
        const nx = c / nl, ny = slope / nl, nz = s / nl;
        v.push(c * 0.5, -0.5, s * 0.5, nx, ny, nz);
        v.push(c * topRadius, 0.5, s * topRadius, nx, ny, nz);
    }
    for (let j = 0; j < seg; j++) {
        const a = j * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    // tutup bawah
    let base = v.length / 6;
    v.push(0, -0.5, 0, 0, -1, 0);
    for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        v.push(Math.cos(a) * 0.5, -0.5, Math.sin(a) * 0.5, 0, -1, 0);
    }
    for (let j = 0; j < seg; j++) idx.push(base, base + j + 1, base + j + 2);
    // tutup atas
    if (topRadius > 0) {
        base = v.length / 6;
        v.push(0, 0.5, 0, 0, 1, 0);
        for (let j = 0; j <= seg; j++) {
            const a = (j / seg) * Math.PI * 2;
            v.push(Math.cos(a) * topRadius, 0.5, Math.sin(a) * topRadius, 0, 1, 0);
        }
        for (let j = 0; j < seg; j++) idx.push(base, base + j + 2, base + j + 1);
    }
    return makeMesh(v, idx);
}

function initGL() {
    solidProg = makeProgram(SOLID_VS, SOLID_FS,
        ["uVP", "uM", "uN", "uColor", "uColor2", "uCheck", "uAlpha", "uEmis",
         "uLightDir", "uLightCol", "uAmb", "uFogCol", "uFog", "uCam"],
        ["aPos", "aNor"]);
    spriteProg = makeProgram(SPRITE_VS, SPRITE_FS,
        ["uVP", "uCenter", "uSize", "uRight", "uUp", "uTex", "uAlpha"],
        ["aPos", "aUV"]);

    meshes.cube = buildCube();
    meshes.sph = buildSphere();
    meshes.cyl = buildCylinder(0.5);
    meshes.cone = buildCylinder(0);

    const q = [-0.5, -0.5, 0, 1, 0.5, -0.5, 1, 1, 0.5, 0.5, 1, 0, -0.5, 0.5, 0, 0];
    quadMesh = makeMesh(q, [0, 1, 2, 0, 2, 3]);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

const emojiTex = {};
function getEmojiTex(ch) {
    if (emojiTex[ch]) return emojiTex[ch];
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.font = `92px ${EMOJI_FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(ch, 64, 70);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    emojiTex[ch] = t;
    return t;
}

// ------------------------------------------
// Pencahayaan & suasana tiap area
// ------------------------------------------
function norm3(v) {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
}

const ENV = {
    yard: {
        sky: [0.53, 0.81, 0.96], fog: [0.66, 0.86, 0.95], fogRange: [20, 60],
        amb: [0.55, 0.58, 0.64], sun: [0.95, 0.88, 0.72], dir: norm3([-0.4, 0.9, 0.5])
    },
    living: {
        sky: [0.10, 0.07, 0.06], fog: [0.10, 0.07, 0.06], fogRange: [28, 70],
        amb: [0.55, 0.50, 0.47], sun: [0.85, 0.72, 0.55], dir: norm3([0.2, 1, 0.5])
    },
    bedroom: {
        sky: [0.10, 0.07, 0.14], fog: [0.10, 0.07, 0.14], fogRange: [28, 70],
        amb: [0.52, 0.46, 0.58], sun: [0.80, 0.72, 0.92], dir: norm3([0.2, 1, 0.5])
    },
    secret: {
        sky: [0.02, 0.06, 0.09], fog: [0.03, 0.08, 0.11], fogRange: [14, 48],
        amb: [0.34, 0.42, 0.55], sun: [0.50, 0.62, 0.95], dir: norm3([-0.3, 1, 0.3])
    }
};

// ------------------------------------------
// Pembangun model (primitif 3D) untuk objek peta
// ------------------------------------------
function modelBuilder(sc, cx, cz) {
    const api = {
        top: 0,
        add(shape, ox, y0, oz, sx, sy, sz, col, o = {}) {
            const cy = shape === "sph" ? y0 : y0 + sy / 2;
            const it = {
                shape, x: cx + ox, y: cy, z: cz + oz, sx, sy, sz,
                ry: o.ry || 0, rx: o.rx || 0, col: hex(col),
                a: o.a === undefined ? 1 : o.a, emis: o.emis || 0,
                anim: o.anim, vis: o.vis
            };
            sc.items.push(it);
            if (!o.notop) api.top = Math.max(api.top, shape === "sph" ? y0 + sy / 2 : y0 + sy);
            return it;
        },
        B(ox, y0, oz, w, h, d, col, o) { return api.add("cube", ox, y0, oz, w, h, d, col, o); },
        C(ox, y0, oz, dia, h, col, o) { return api.add("cyl", ox, y0, oz, dia, h, dia, col, o); },
        K(ox, y0, oz, dia, h, col, o) { return api.add("cone", ox, y0, oz, dia, h, dia, col, o); },
        P(ox, cy, oz, dia, col, o) { return api.add("sph", ox, cy, oz, dia, dia, dia, col, o); }
    };
    return api;
}

function bobAnim(amp, speed, phase = 0) {
    return (t, p) => { p.y += Math.sin(t * speed + phase) * amp; };
}

function buildObjectModel(o, m, ow, od) {
    const col = o.color;
    switch (o.id) {
        case "house_door":
            m.B(0, 0, 0, 1.95, 2.75, 0.3, "#4E342E");
            m.B(0, 0, 0.2, 1.6, 2.5, 0.12, "#6D4C41");
            m.B(0, 0.2, 0.28, 1.1, 0.9, 0.04, "#5D4037");
            m.B(0, 1.35, 0.28, 1.1, 0.9, 0.04, "#5D4037");
            m.P(0.55, 1.2, 0.3, 0.14, "#FFC107");
            m.B(0, 2.5, 0.0, 2.2, 0.18, 0.5, "#3E2723");
            break;
        case "mailbox":
            m.C(0, 0, 0, 0.14, 1.0, "#6D4C41");
            m.B(0, 1.0, 0, 0.75, 0.45, 0.5, "#E53935");
            m.C(0, 1.2, 0, 0.45, 0.76, "#C62828", { rx: Math.PI / 2, notop: true });
            m.B(0.42, 1.15, 0, 0.05, 0.35, 0.05, "#FFC107",
                { vis: () => !hasItem("surat") });
            break;
        case "flower_pot":
            m.K(0, 0, 0, 0.8, 0.6, "#FF7043", { rx: Math.PI });
            m.C(0, 0.55, 0, 0.82, 0.12, "#E64A19");
            m.C(0, 0.6, 0, 0.1, 0.5, "#2E7D32");
            m.P(0, 1.15, 0, 0.7, "#66BB6A");
            m.P(0, 1.35, 0.1, 0.38, "#FFC107");
            m.P(0, 1.38, 0.22, 0.14, "#6D4C41");
            break;
        case "yard_bench":
            m.B(0, 0.5, 0, 2.6, 0.12, 0.9, "#A1887F");
            m.B(0, 0.95, -0.4, 2.6, 0.6, 0.1, "#8D6E63");
            [-1.1, 1.1].forEach(x => [-0.3, 0.3].forEach(z => m.B(x, 0, z, 0.12, 0.5, 0.12, "#5D4037")));
            break;
        case "yard_tree":
            m.C(0, 0, 0, 0.5, 2.3, "#6D4C41");
            m.P(0, 3.2, 0, 2.7, "#2E7D32");
            m.P(0.5, 3.8, 0.2, 1.8, "#388E3C");
            m.P(-0.6, 3.5, -0.2, 1.5, "#43A047");
            break;
        case "garden_lamp":
            m.C(0, 0, 0, 0.14, 1.9, "#37474F");
            m.P(0, 2.05, 0, 0.55, "#FFD54F", { emis: 1 });
            m.K(0, 2.3, 0, 0.7, 0.3, "#37474F");
            break;
        case "sign_board":
            m.C(0, 0, 0, 0.12, 1.2, "#6D4C41");
            m.B(0, 1.0, 0.05, 1.15, 0.65, 0.08, "#A1887F");
            m.B(0, 1.13, 0.1, 0.9, 0.05, 0.02, "#5D4037");
            m.B(0, 1.28, 0.1, 0.7, 0.05, 0.02, "#5D4037");
            break;

        case "bookshelf": {
            m.B(0, 0, 0, ow, 2.6, od, "#795548");
            const pal = ["#E53935", "#1E88E5", "#43A047", "#FDD835", "#8E24AA", "#FB8C00", "#00ACC1"];
            [0.25, 0.95, 1.65].forEach((y0, r) => {
                for (let i = 0; i < 12; i++) {
                    m.B(-1.3 + i * 0.235, y0, od / 2 - 0.05, 0.2, 0.5 + ((i * 7 + r * 3) % 3) * 0.06, 0.16,
                        pal[(i + r * 2) % pal.length], { notop: true });
                }
            });
            break;
        }
        case "living_tv":
            m.B(0, 0, 0, 2.8, 0.6, 0.9, "#5D4037");
            m.B(0, 0.7, 0, 2.5, 1.4, 0.12, "#212121");
            m.B(0, 0.8, 0.07, 2.3, 1.2, 0.02, "#4FC3F7",
                { emis: 0.85, anim: (t, p) => { p.emis = 0.7 + Math.sin(t * 2) * 0.12; } });
            break;
        case "living_sofa":
            m.B(0, 0, 0, 4.5, 0.6, 1.6, "#FF8A65");
            m.B(0, 0.6, -0.6, 4.5, 0.95, 0.4, "#F4511E");
            m.B(-2.1, 0.6, 0.1, 0.4, 0.55, 1.4, "#E64A19");
            m.B(2.1, 0.6, 0.1, 0.4, 0.55, 1.4, "#E64A19");
            m.B(-0.95, 0.6, 0.15, 1.9, 0.22, 1.1, "#FFAB91");
            m.B(0.95, 0.6, 0.15, 1.9, 0.22, 1.1, "#FFAB91");
            break;
        case "living_photo":
        case "bedroom_photo":
            m.B(0, 0, 0, ow, 0.9, od, "#8D6E63");
            m.B(0, 0.9, 0, 0.95, 0.75, 0.08, "#FFD54F", { rx: -0.25 });
            m.B(0, 0.98, 0.02, 0.75, 0.55, 0.06, col === "#FFD54F" ? "#81D4FA" : "#B39DDB", { rx: -0.25, notop: true });
            break;
        case "living_plant":
            m.C(0, 0, 0, 0.9, 0.7, "#BF6B4B");
            m.P(0, 1.1, 0, 0.9, "#43A047");
            m.P(0.3, 1.45, 0.1, 0.7, "#66BB6A");
            m.P(-0.25, 1.35, -0.1, 0.65, "#388E3C");
            m.P(0, 1.75, 0, 0.5, "#81C784");
            break;
        case "living_rug_spot":
            m.P(0, 0.25, 0, 0.5, "#FF7043", { anim: bobAnim(0.06, 3) });
            m.P(0.28, 0.12, 0.2, 0.28, "#FFAB91");
            break;

        case "bedroom_door":
            m.B(0, 0, 0, 0.35, 2.75, 2.1, "#4E342E");
            m.B(-0.12, 0, 0, 0.1, 2.5, 1.8, "#6D4C41");
            m.P(-0.22, 1.2, 0.7, 0.14, "#FFC107");
            break;
        case "bedroom_bed":
            m.B(0, 0, 0, 5, 0.5, 2.75, "#6D4C41");
            m.B(0, 0.5, 0.05, 4.8, 0.4, 2.5, "#F8BBD0");
            m.B(0, 0.5, -1.3, 5, 1.3, 0.15, "#5D4037");
            m.B(-1.2, 0.9, -0.8, 1.5, 0.28, 0.65, "#FFFFFF");
            m.B(1.2, 0.9, -0.8, 1.5, 0.28, 0.65, "#FFFFFF");
            m.B(0, 0.9, 0.45, 4.8, 0.14, 1.55, "#CE93D8");
            break;
        case "bedroom_desk":
            m.B(0, 0.9, 0, ow, 0.12, od, "#8D6E63");
            [-1.7, 1.7].forEach(x => [-0.55, 0.55].forEach(z => m.B(x, 0, z, 0.14, 0.9, 0.14, "#5D4037")));
            m.B(0.5, 1.02, 0.1, 0.85, 0.03, 0.6, "#FFFFFF");
            m.C(-1.3, 1.02, -0.3, 0.3, 0.1, "#37474F");
            m.C(-1.3, 1.1, -0.3, 0.07, 0.5, "#37474F");
            m.P(-1.3, 1.7, -0.3, 0.32, "#FFE082", { emis: 1 });
            break;
        case "bedroom_teddy":
            m.P(0, 0.5, 0, 0.9, "#BCAAA4");
            m.P(0, 1.2, 0.05, 0.7, "#BCAAA4");
            m.P(-0.27, 1.5, 0, 0.26, "#A1887F");
            m.P(0.27, 1.5, 0, 0.26, "#A1887F");
            m.P(0, 1.12, 0.33, 0.3, "#D7CCC8");
            m.P(-0.12, 1.28, 0.3, 0.07, "#212121");
            m.P(0.12, 1.28, 0.3, 0.07, "#212121");
            m.P(0, 1.16, 0.46, 0.08, "#3E2723");
            break;
        case "mystery_box":
            m.B(0, 0, 0, 1.2, 0.8, 1.2, "#AB47BC",
                { anim: (t, p) => { p.emis = (hasItem("pita") && !gameState.flags.roomBoxOpened) ? 0.35 + Math.sin(t * 4) * 0.2 : 0; } });
            m.B(0, 0.8, 0, 1.32, 0.26, 1.32, "#CE93D8", { vis: () => !gameState.flags.roomBoxOpened });
            m.B(0, 0, 0, 0.2, 1.06, 1.24, "#FFC107", { vis: () => !gameState.flags.roomBoxOpened });
            m.B(0, 0, 0, 1.24, 1.06, 0.2, "#FFC107", { vis: () => !gameState.flags.roomBoxOpened });
            m.B(0, 0.8, 0, 1.0, 0.04, 1.0, "#4A148C", { vis: () => gameState.flags.roomBoxOpened });
            break;
        case "secret_portal":
        case "return_portal": {
            const w = Math.min(ow, od) * 0.95;
            const h = Math.max(ow, od) * 0.9;
            const active = () => o.id === "return_portal" || hasItem("token");
            const mk = (sw, sh, c, a, ph, emis) => m.add("cyl", 0, 1.35, 0, sw, 0.1, sh, c, {
                ry: Math.PI / 2, rx: Math.PI / 2, a, emis, notop: true,
                anim: (t, p) => {
                    const k = active() ? 1 : 0.45;
                    const pulse = 1 + Math.sin(t * 3 + ph) * 0.06;
                    p.sx = sw * pulse * k;
                    p.sz = sh * pulse * (0.4 + 0.6 * k);
                }
            });
            mk(w * 1.15, h * 1.05, "#5E35B1", 0.65, 0, 1);
            mk(w * 0.85, h * 0.78, "#9575DE", 0.7, 1.5, 1);
            mk(w * 0.5, h * 0.48, "#E1BEE7", 0.8, 3, 1);
            for (let i = 0; i < 6; i++) {
                m.P(0, 1.35, 0, 0.14, "#FFF59D", {
                    emis: 1, a: 0.95, notop: true,
                    anim: (t, p) => {
                        const ang = t * 1.6 + i * (Math.PI / 3);
                        p.z += Math.cos(ang) * w * 0.62;
                        p.y += Math.sin(ang) * h * 0.55;
                    }
                });
            }
            m.top = 2.6;
            break;
        }

        case "secret_fountain":
            m.C(0, 0, 0, 2.5, 0.6, "#B0BEC5");
            m.C(0, 0.52, 0, 2.15, 0.1, "#4FC3F7", { emis: 0.4 });
            m.C(0, 0.5, 0, 0.4, 1.4, "#CFD8DC");
            m.C(0, 1.8, 0, 1.2, 0.18, "#B0BEC5");
            m.P(0, 2.25, 0, 0.5, "#81D4FA", { emis: 0.8, a: 0.85, anim: bobAnim(0.08, 4) });
            break;
        case "secret_tree_left":
            m.C(0, 0, 0, 0.5, 2.2, "#5D4037");
            m.P(0, 3.1, 0, 2.7, "#2E7D32");
            m.P(0.5, 3.8, 0.2, 1.7, "#388E3C");
            break;
        case "secret_tree_right":
            m.C(0, 0, 0, 0.45, 1.4, "#5D4037");
            m.K(0, 1.1, 0, 2.4, 1.6, "#1B5E20");
            m.K(0, 2.2, 0, 1.9, 1.5, "#2E7D32");
            m.K(0, 3.2, 0, 1.3, 1.3, "#388E3C");
            break;
        case "secret_flower_left":
        case "secret_flower_right": {
            m.C(0, 0, 0, 0.09, 0.95, "#2E7D32");
            m.P(0.18, 0.5, 0, 0.3, "#43A047");
            const petal = col;
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                m.P(Math.cos(a) * 0.26, 1.05, Math.sin(a) * 0.26, 0.3, petal);
            }
            m.P(0, 1.05, 0, 0.3, o.id === "secret_flower_right" ? "#6D4C41" : "#FFEB3B");
            break;
        }
        case "firefly_jar":
            m.C(0, 0, 0, 0.8, 1.0, "#FFF9C4", { a: 0.32 });
            m.P(0, 0.5, 0, 0.36, "#FFF59D",
                { emis: 1, anim: (t, p) => { p.sx = p.sy = p.sz = 0.36 + Math.sin(t * 3) * 0.06; } });
            m.C(0, 1.0, 0, 0.85, 0.12, "#8D6E63");
            break;
        case "card_pedestal":
            m.C(0, 0, 0, 2.0, 0.95, "#BCAAA4");
            m.C(0, 0.95, 0, 2.3, 0.15, "#D7CCC8");
            m.C(0, 1.1, 0, 1.0, 0.36, "#F8BBD0", { vis: () => !hasItem("kartu") });
            m.C(0, 1.46, 0, 0.7, 0.3, "#FFF3E0", { vis: () => !hasItem("kartu") });
            m.C(0, 1.76, 0, 0.06, 0.3, "#E53935", { vis: () => !hasItem("kartu") });
            m.P(0, 2.12, 0, 0.16, "#FFEB3B",
                { emis: 1, vis: () => !hasItem("kartu"), anim: bobAnim(0.03, 8) });
            break;

        default:
            if (!o.solid) {
                m.B(0, 0, 0, ow, 0.05, od, col, { emis: 0.6, a: 0.8 });
            } else {
                m.B(0, 0, 0, ow, 1.0, od, col);
            }
    }
}

function wallHeight(key, i) {
    if (key === "yard") return i === 0 ? 4.2 : 1.3;
    if (key === "secret") return 2.4;
    return 3.2;
}

function buildScene(key) {
    const map = MAPS[key];
    const sc = { key, env: ENV[key], items: [], objs: [], walls: [], opaque: [], trans: [] };

    // Lantai bermotif kotak
    sc.items.push({
        shape: "cube", x: WORLD_W / 2, y: -0.1, z: WORLD_H / 2,
        sx: WORLD_W, sy: 0.2, sz: WORLD_H, col: hex(map.bgColor),
        col2: hex(map.floorAccent), check: 60 * U, a: 1, emis: 0
    });

    // Dinding / pagar
    map.walls.forEach((w, i) => {
        const h = wallHeight(key, i);
        const cx = (w.x + w.w / 2) * U, cz = (w.y + w.h / 2) * U;
        sc.items.push({
            shape: "cube", x: cx, y: h / 2, z: cz, sx: w.w * U, sy: h, sz: w.h * U,
            col: hex(w.color), a: 1, emis: 0
        });
        sc.items.push({
            shape: "cube", x: cx, y: h + 0.06, z: cz, sx: w.w * U + 0.04, sy: 0.12, sz: w.h * U + 0.04,
            col: shade(w.color, 1.18), a: 1, emis: 0
        });
        sc.walls.push({ x0: w.x * U, x1: (w.x + w.w) * U, z0: w.y * U, z1: (w.y + w.h) * U, h });
    });

    // Dekorasi lantai / dinding
    map.decorations.forEach(d => {
        const cx = (d.x + d.w / 2) * U, cz = (d.y + d.h / 2) * U;
        if (d.type === "roof") {
            const rw = d.w * U + 1.2, rd = 140 * U + 0.9;
            sc.items.push({ shape: "cube", x: cx, y: 4.2 + 0.25, z: rd / 2 - 0.1, sx: rw, sy: 0.5, sz: rd, col: hex(d.color), a: 1, emis: 0 });
            sc.items.push({ shape: "cube", x: cx, y: 4.2 + 0.75, z: rd / 2 - 0.1, sx: rw * 0.82, sy: 0.5, sz: rd * 0.62, col: shade(d.color, 0.82), a: 1, emis: 0 });
            sc.items.push({ shape: "cube", x: cx + rw * 0.28, y: 5.5, z: 1.0, sx: 0.7, sy: 1.6, sz: 0.7, col: hex("#8D6E63"), a: 1, emis: 0 });
        } else if (d.type === "path") {
            sc.items.push({ shape: "cube", x: cx, y: 0.015, z: cz, sx: d.w * U, sy: 0.03, sz: d.h * U, col: hex(d.color), a: 1, emis: 0 });
            for (let py = d.y + 10; py < d.y + d.h; py += 36) {
                sc.items.push({
                    shape: "cube", x: cx, y: 0.025, z: (py + 11) * U, sx: (d.w - 24) * U, sy: 0.03, sz: 22 * U,
                    col: shade("#D7CCC8", 0.95), a: 1, emis: 0
                });
            }
        } else if (d.type === "window") {
            sc.items.push({ shape: "cube", x: cx, y: 2.3, z: 140 * U + 0.03, sx: d.w * U + 0.2, sy: 1.5, sz: 0.08, col: hex("#5D4037"), a: 1, emis: 0 });
            sc.items.push({ shape: "cube", x: cx, y: 2.3, z: 140 * U + 0.08, sx: d.w * U, sy: 1.3, sz: 0.04, col: hex(d.color), a: 1, emis: 0.5 });
            sc.items.push({ shape: "cube", x: cx, y: 2.3, z: 140 * U + 0.11, sx: 0.07, sy: 1.3, sz: 0.04, col: hex("#5D4037"), a: 1, emis: 0 });
            sc.items.push({ shape: "cube", x: cx, y: 2.3, z: 140 * U + 0.11, sx: d.w * U, sy: 0.07, sz: 0.04, col: hex("#5D4037"), a: 1, emis: 0 });
        } else if (d.type === "rug") {
            sc.items.push({ shape: "cube", x: cx, y: 0.015, z: cz, sx: d.w * U, sy: 0.03, sz: d.h * U, col: hex(d.color), a: 1, emis: 0 });
            sc.items.push({ shape: "cube", x: cx, y: 0.02, z: cz, sx: (d.w - 50) * U, sy: 0.03, sz: (d.h - 50) * U, col: shade(d.color, 1.12), a: 1, emis: 0 });
        } else if (d.type === "pond") {
            sc.items.push({ shape: "cyl", x: cx, y: 0.03, z: cz, sx: d.w * U + 0.5, sy: 0.06, sz: d.h * U + 0.5, col: hex("#CFD8DC"), a: 1, emis: 0 });
            sc.items.push({
                shape: "cyl", x: cx, y: 0.06, z: cz, sx: d.w * U, sy: 0.05, sz: d.h * U, col: hex(d.color), a: 0.85, emis: 0.3,
                anim: (t, p) => { p.emis = 0.25 + Math.sin(t * 1.5) * 0.1; }
            });
        }
    });

    // Objek interaktif
    map.objects.forEach(o => {
        const ow = o.w * U, od = o.h * U;
        const cx = (o.x + o.w / 2) * U, cz = (o.y + o.h / 2) * U;
        if (o.solid) {
            sc.items.push({
                shape: "cyl", x: cx, y: 0.03, z: cz, sx: ow * 1.12, sy: 0.01, sz: od * 1.12,
                col: [0, 0, 0], a: 0.22, emis: 1
            });
        }
        const m = modelBuilder(sc, cx, cz);
        buildObjectModel(o, m, ow, od);
        sc.objs.push({ obj: o, cx, cz, ow, od, top: m.top || 1 });
    });

    // Kunang-kunang di Secret Garden
    if (key === "secret") {
        for (let i = 0; i < 38; i++) {
            const r1 = Math.abs(Math.sin(i * 91.7)), r2 = Math.abs(Math.sin(i * 47.3)), r3 = Math.abs(Math.sin(i * 13.1));
            const bx = 1.5 + r1 * (WORLD_W - 3), bz = 1.5 + r2 * (WORLD_H - 3), by = 0.6 + r3 * 2.4;
            sc.items.push({
                shape: "sph", x: bx, y: by, z: bz, sx: 0.12, sy: 0.12, sz: 0.12,
                col: hex("#FFF59D"), a: 0.9, emis: 1,
                anim: (t, p) => {
                    p.x += Math.sin(t * 0.6 + i) * 0.7;
                    p.z += Math.cos(t * 0.5 + i * 2) * 0.7;
                    p.y += Math.sin(t * 1.3 + i * 3) * 0.35;
                    const k = 0.09 + Math.abs(Math.sin(t * 2 + i)) * 0.08;
                    p.sx = p.sy = p.sz = k;
                }
            });
        }
    }

    sc.items.forEach(it => ((it.a < 1 || it.shape === "sprite") ? sc.trans : sc.opaque).push(it));
    return sc;
}

const ENTER_YAW = {
    "yard>living": Math.PI,           // masuk rumah, menghadap utara
    "living>yard": 0,                 // keluar rumah, menghadap selatan
    "living>bedroom": Math.PI / 2,    // masuk kamar, menghadap timur
    "bedroom>living": -Math.PI / 2,   // kembali ke ruang tamu, menghadap barat
    "bedroom>secret": Math.PI / 2,
    "secret>bedroom": -Math.PI / 2
};

const DEFAULT_YAW = { yard: Math.PI, living: Math.PI, bedroom: Math.PI / 2, secret: Math.PI / 2 };

function loadScene(area, yaw) {
    scene = buildScene(area);
    camYaw = yaw !== undefined ? yaw : DEFAULT_YAW[area];
    facingAngle = camYaw;
    camOff = null;
}

function changeArea(area, x, y) {
    const from = gameState.area;
    gameState.area = area;
    gameState.player.x = x;
    gameState.player.y = y;
    nearestObj = null;
    fadeAlpha = 1;
    const yaw = ENTER_YAW[`${from}>${area}`];
    loadScene(area, yaw);
    saveGame();
    updateHUD();
}

// ------------------------------------------
// Fisika sederhana (tabrakan 2D pada denah)
// ------------------------------------------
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
    const nx = Math.min(Math.max(p.x + dx, 14), MAP_W - 14);
    if (!collides(playerBox(nx, p.y), solids)) p.x = nx;
    const ny = Math.min(Math.max(p.y + dy, 12), MAP_H - 8);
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
        if (keys["a"]) ix -= 1;
        if (keys["d"]) ix += 1;
        if (keys["w"] || keys["arrowup"]) iy -= 1;
        if (keys["s"] || keys["arrowdown"]) iy += 1;
        if (keys["arrowleft"]) camYaw += 1.9 * dt;
        if (keys["arrowright"]) camYaw -= 1.9 * dt;
        if (joystick.active) {
            ix += joystick.x;
            iy += joystick.y;
        }
    }

    const len = Math.hypot(ix, iy);
    moving = len > 0.1;

    if (moving) {
        const k = Math.min(len, 1) / len;
        ix *= k;
        iy *= k;
        // gerak relatif terhadap arah kamera
        const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
        const wx = -fz * ix + fx * -iy;
        const wz = fx * ix + fz * -iy;
        tryMove(wx * PLAYER_SPEED * dt, wz * PLAYER_SPEED * dt);

        const target = Math.atan2(wx, wz);
        const TAU = Math.PI * 2;
        const diff = ((((target - facingAngle + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
        facingAngle += diff * Math.min(1, dt * 14);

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

// ------------------------------------------
// Renderer
// ------------------------------------------
const tmpItem = {};
function resolveItem(it) {
    if (!it.anim) return it;
    Object.assign(tmpItem, it);
    it.anim(animTime, tmpItem);
    return tmpItem;
}

function setCommonUniforms(prog, env, camPos, vp) {
    gl.uniformMatrix4fv(prog.u.uVP, false, vp);
    gl.uniform3fv(prog.u.uLightDir, env.dir);
    gl.uniform3fv(prog.u.uLightCol, env.sun);
    gl.uniform3fv(prog.u.uAmb, env.amb);
    gl.uniform3fv(prog.u.uFogCol, env.fog);
    gl.uniform2fv(prog.u.uFog, env.fogRange);
    gl.uniform3fv(prog.u.uCam, camPos);
}

let boundMesh = null;
function disableAllAttribs() {
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
}

function useSolid(env, eye, vp) {
    disableAllAttribs();
    gl.useProgram(solidProg.p);
    gl.enableVertexAttribArray(solidProg.a.aPos);
    gl.enableVertexAttribArray(solidProg.a.aNor);
    boundMesh = null;
    setCommonUniforms(solidProg, env, eye, vp);
}

function bindSolidMesh(mesh) {
    if (boundMesh === mesh) return;
    boundMesh = mesh;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
    gl.vertexAttribPointer(solidProg.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(solidProg.a.aNor, 3, gl.FLOAT, false, 24, 12);
}

function drawSolid(it) {
    const mesh = meshes[it.shape];
    bindSolidMesh(mesh);
    const R = m4mul(m4rotY(it.ry || 0), m4rotX(it.rx || 0));
    const M = new Float32Array(R);
    const sx = it.sx, sy = it.sy, sz = it.sz;
    M[0] *= sx; M[1] *= sx; M[2] *= sx;
    M[4] *= sy; M[5] *= sy; M[6] *= sy;
    M[8] *= sz; M[9] *= sz; M[10] *= sz;
    M[12] = it.x; M[13] = it.y; M[14] = it.z;
    const N = new Float32Array([
        R[0] / sx, R[1] / sx, R[2] / sx,
        R[4] / sy, R[5] / sy, R[6] / sy,
        R[8] / sz, R[9] / sz, R[10] / sz
    ]);
    const u = solidProg.u;
    gl.uniformMatrix4fv(u.uM, false, M);
    gl.uniformMatrix3fv(u.uN, false, N);
    gl.uniform3fv(u.uColor, it.col);
    gl.uniform3fv(u.uColor2, it.col2 || it.col);
    gl.uniform1f(u.uCheck, it.check || 0);
    gl.uniform1f(u.uAlpha, it.a);
    gl.uniform1f(u.uEmis, it.emis || 0);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
}

function drawSprite(s, cam) {
    const u = spriteProg.u;
    gl.uniform3f(u.uCenter, s.x, s.y, s.z);
    gl.uniform2f(u.uSize, s.w, s.h);
    gl.uniform3fv(u.uRight, cam.right);
    gl.uniform3fv(u.uUp, cam.up);
    gl.uniform1f(u.uAlpha, s.a);
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.drawElements(gl.TRIANGLES, quadMesh.count, gl.UNSIGNED_SHORT, 0);
}

function playerItems(out) {
    const p = gameState.player;
    const px = p.x * U, pz = p.y * U;
    const t = animTime;
    const swing = moving ? Math.sin(t * 10) * 0.75 : 0;
    const bob = moving ? Math.abs(Math.sin(t * 10)) * 0.05 : Math.sin(t * 2) * 0.01;
    const c = Math.cos(facingAngle), s = Math.sin(facingAngle);
    const place = (ox, oy, oz) => [px + ox * c + oz * s, oy, pz - ox * s + oz * c];
    const add = (shape, ox, oy, oz, sx, sy, sz, col, rx = 0, emis = 0) => {
        const w = place(ox, oy, oz);
        out.push({ shape, x: w[0], y: w[1], z: w[2], sx, sy, sz, ry: facingAngle, rx, col: hex(col), a: 1, emis });
    };
    const limb = (ox, hipY, w, L, th, col) => {
        add("cube", ox, hipY - (L / 2) * Math.cos(th) + bob, -(L / 2) * Math.sin(th), w, L, w, col, th);
    };

    limb(-0.14, 0.5, 0.2, 0.5, swing, "#5D4037");
    limb(0.14, 0.5, 0.2, 0.5, -swing, "#5D4037");
    add("cube", 0, 0.78 + bob, 0, 0.56, 0.56, 0.34, "#FF7043");
    limb(-0.37, 1.02, 0.15, 0.46, -swing, "#FFCC80");
    limb(0.37, 1.02, 0.15, 0.46, swing, "#FFCC80");
    add("sph", 0, 1.32 + bob, 0, 0.56, 0.56, 0.56, "#FFCC80");
    add("sph", 0, 1.39 + bob, -0.08, 0.6, 0.6, 0.6, "#4E342E");
    add("sph", -0.1, 1.33 + bob, 0.25, 0.07, 0.09, 0.05, "#3E2723");
    add("sph", 0.1, 1.33 + bob, 0.25, 0.07, 0.09, 0.05, "#3E2723");
    add("sph", -0.18, 1.24 + bob, 0.22, 0.09, 0.06, 0.04, "#FF8A65");
    add("sph", 0.18, 1.24 + bob, 0.22, 0.09, 0.06, 0.04, "#FF8A65");
    add("cone", 0, 1.84 + bob, -0.02, 0.34, 0.46, 0.34, "#FFB300");
    add("sph", 0, 2.1 + bob, -0.02, 0.1, 0.1, 0.1, "#E53935");
    out.push({
        shape: "cyl", x: px, y: 0.04, z: pz, sx: 0.75, sy: 0.01, sz: 0.55,
        col: [0, 0, 0], a: 0.3, emis: 1
    });
}

function camBlocked(x, y, z) {
    if (x < -12 || x > WORLD_W + 12 || z < -12 || z > WORLD_H + 12) return true;
    for (const w of scene.walls) {
        if (y < w.h + 0.25 && x > w.x0 - 0.3 && x < w.x1 + 0.3 && z > w.z0 - 0.3 && z < w.z1 + 0.3) return true;
    }
    return false;
}

function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(Math.floor(canvas.clientWidth * dpr), 2);
    const h = Math.max(Math.floor(canvas.clientHeight * dpr), 2);
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
}

function render(dt) {
    if (!scene || !gl) return;
    resizeCanvas();
    const env = scene.env;
    const asp = canvas.width / canvas.height;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(env.sky[0], env.sky[1], env.sky[2], 1);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Kamera orbit di belakang pemain
    const pp = gameState.player;
    const tx = pp.x * U, ty = 1.15, tz = pp.y * U;
    // Cari posisi kamera: kalau terhalang dinding, naikkan sudut pandang dulu
    // (seperti kamera "dollhouse"), baru dekatkan jarak jika masih terhalang.
    const sweep = pitch => {
        const hd = camDist * Math.cos(pitch);
        const vx = -Math.sin(camYaw) * hd;
        const vz = -Math.cos(camYaw) * hd;
        const vy = camDist * Math.sin(pitch);
        let ok = 0.35;
        for (let t = 0.35; t <= 1.0001; t += 0.04) {
            if (camBlocked(tx + vx * t, ty + vy * t, tz + vz * t)) break;
            ok = t;
        }
        return { ok, dx: vx, dy: vy, dz: vz };
    };
    let best = sweep(camPitch);
    for (let pitch = camPitch + 0.12; best.ok < 0.97 && pitch <= 1.3; pitch += 0.12) {
        const r = sweep(pitch);
        if (r.ok > best.ok) best = r;
    }
    const goal = [best.dx * best.ok, best.dy * best.ok, best.dz * best.ok];
    if (!camOff) camOff = goal.slice();
    const k = 1 - Math.exp(-dt * 12);
    for (let i = 0; i < 3; i++) camOff[i] += (goal[i] - camOff[i]) * k;
    const eye = [tx + camOff[0], ty + camOff[1], tz + camOff[2]];
    const cam = m4lookAt(eye, [tx, ty, tz], [0, 1, 0]);
    const fov = (asp < 1.2 ? 66 : 52) * Math.PI / 180;
    const vp = m4mul(m4persp(fov, asp, 0.2, 120), cam.m);

    // --- Pass opaque ---
    useSolid(env, eye, vp);

    scene.opaque.forEach(it => {
        if (it.vis && !it.vis()) return;
        drawSolid(resolveItem(it));
    });
    const pItems = [];
    playerItems(pItems);
    const pOpaque = pItems.filter(i => i.a >= 1);
    pOpaque.forEach(drawSolid);

    // --- Pass transparan (urut dari jauh ke dekat) ---
    const list = [];
    const dist2 = (x, y, z) => (x - eye[0]) ** 2 + (y - eye[1]) ** 2 + (z - eye[2]) ** 2;

    scene.trans.forEach(it => {
        if (it.vis && !it.vis()) return;
        const r = resolveItem(it);
        list.push({ d: dist2(r.x, r.y, r.z), solid: Object.assign({}, r) });
    });
    pItems.filter(i => i.a < 1).forEach(i => list.push({ d: dist2(i.x, i.y, i.z), solid: i }));

    if (nearestObj) {
        const so = scene.objs.find(s => s.obj === nearestObj);
        if (so) {
            const pulse = 0.25 + 0.2 * Math.sin(animTime * 6);
            list.push({
                d: dist2(so.cx, 0.05, so.cz) + 4,
                solid: {
                    shape: "cube", x: so.cx, y: 0.05, z: so.cz, sx: so.ow + 0.5, sy: 0.02, sz: so.od + 0.5,
                    col: [1, 0.95, 0.6], a: pulse, emis: 1, ry: 0, rx: 0
                }
            });
        }
    }

    scene.objs.forEach(so => {
        const o = so.obj;
        const near = nearestObj === o;
        const dist = Math.hypot(so.cx - tx, so.cz - tz);
        const bob = Math.sin(animTime * 2.4 + so.cx) * 0.08;
        list.push({
            d: dist2(so.cx, so.top + 0.6, so.cz) - 0.5,
            sprite: {
                tex: getEmojiTex(o.icon), x: so.cx, y: so.top + 0.65 + bob + (near ? 0.12 : 0), z: so.cz,
                w: near ? 0.95 : 0.7, h: near ? 0.95 : 0.7,
                a: near ? 1 : (dist < 9 ? 0.9 : 0.55)
            }
        });
    });

    list.sort((a, b) => b.d - a.d);

    gl.enable(gl.BLEND);
    gl.depthMask(false);
    let mode = "solid";
    list.forEach(e => {
        if (e.solid) {
            if (mode !== "solid") {
                useSolid(env, eye, vp);
                mode = "solid";
            }
            drawSolid(e.solid);
        } else {
            if (mode !== "sprite") {
                disableAllAttribs();
                gl.useProgram(spriteProg.p);
                gl.uniformMatrix4fv(spriteProg.u.uVP, false, vp);
                gl.uniform1i(spriteProg.u.uTex, 0);
                gl.bindBuffer(gl.ARRAY_BUFFER, quadMesh.vbo);
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadMesh.ibo);
                gl.enableVertexAttribArray(spriteProg.a.aPos);
                gl.enableVertexAttribArray(spriteProg.a.aUV);
                gl.vertexAttribPointer(spriteProg.a.aPos, 2, gl.FLOAT, false, 16, 0);
                gl.vertexAttribPointer(spriteProg.a.aUV, 2, gl.FLOAT, false, 16, 8);
                boundMesh = null;
                mode = "sprite";
            }
            drawSprite(e.sprite, cam);
        }
    });
    gl.depthMask(true);
    gl.disable(gl.BLEND);
}

function loop(ts) {
    const dt = Math.min((ts - lastTime) / 1000 || 0, 0.05);
    lastTime = ts;
    animTime += dt;
    if (fadeAlpha > 0) fadeAlpha = Math.max(0, fadeAlpha - dt * 2.5);
    canvas.style.opacity = String(1 - fadeAlpha);
    if (gameActive) {
        update(dt);
        render(dt);
    }
    requestAnimationFrame(loop);
}

// ==========================================
// 8. INPUT: KEYBOARD, MOUSE, SENTUH, JOYSTICK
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

// Putar kamera: geser mouse / jari pada layar game
(function setupCameraDrag() {
    let dragId = null;
    let lx = 0;
    let ly = 0;
    canvas.addEventListener("pointerdown", e => {
        if (dragId !== null || uiBlocked()) return;
        dragId = e.pointerId;
        lx = e.clientX;
        ly = e.clientY;
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = "grabbing";
    });
    canvas.addEventListener("pointermove", e => {
        if (e.pointerId !== dragId) return;
        const dx = e.clientX - lx;
        const dy = e.clientY - ly;
        lx = e.clientX;
        ly = e.clientY;
        camYaw -= dx * 0.0065;
        camPitch = Math.min(1.25, Math.max(0.2, camPitch + dy * 0.004));
    });
    const end = e => {
        if (e.pointerId === dragId) {
            dragId = null;
            canvas.style.cursor = "grab";
        }
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("wheel", e => {
        e.preventDefault();
        camDist = Math.min(10, Math.max(3.6, camDist + e.deltaY * 0.006));
    }, { passive: false });
})();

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

try {
    if (!gl) throw new Error("WebGL tidak tersedia");
    initGL();
} catch (err) {
    console.error(err);
    window.addEventListener("load", () => {
        alert("Browser kamu belum mendukung WebGL, jadi game 3D tidak bisa dijalankan. Coba buka dengan Chrome atau Safari terbaru.");
    });
}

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

    loadScene(gameState.area);

    gameActive = true;
    fadeAlpha = 1;
    updateHUD();
    audio.startBgm("explore");

    if (isNew) {
        startDialog("✨ Petualangan Dimulai", [
            `Selamat ulang tahun, ${birthdayConfig.birthdayPerson}! 🎉`,
            "Ada kejutan yang menunggumu di rumah ini. Jelajahi setiap sudut dan kumpulkan petunjuknya.",
            "Mulailah dengan memeriksa kotak surat di halaman. Gunakan WASD untuk berjalan, geser mouse/layar untuk memutar kamera, dan E untuk berinteraksi."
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
