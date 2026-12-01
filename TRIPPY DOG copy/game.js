// ==========================================
// 1. NOMI DEI TUOI FILE (ADATTATI AI FILE CARICATI)
// ==========================================
const PERCORSI_IMMAGINI = {
    sfondoNormale: "mappa bozza.jpg",                           // Mappa base[cite: 8]
    sfondoViola:   "mappa_viola.png",                           // Mappa viola con Sniff
    camminata:     "camminata spritesheet perro definitiva.png", // Spritesheet camminata[cite: 3]
    salto:         "salto spritesheet perro.png",               // Spritesheet salto[cite: 4]
    corsa:         "corsa spritesheet perro.png",               // Spritesheet corsa[cite: 5]
    piattaforma:   "piattaforma.png",                           // Pavimento / piattaforme normali
    supportoViola: "supporto_sniff.png",                        // Supporti sopra il fossato (Sniff)
    sporcoViola:   "sporco_viola.png",                          // Sporcizia / interazioni (Sniff)
    checkpointOff: "checkpoint_rosso.png",                      // Puntino rosso (dimensioni intatte)[cite: 8]
    checkpointOn:  "checkpoint_rosso.png",                      // Puntino rosso attivo (dimensioni intatte)[cite: 8]
    finePalazzo:   "porta_finale.png"                           // Fine del palazzo
};

// Dimensioni del mondo e frame
const MONDO_W = 3840;
const MONDO_H = 720;
let worldH = MONDO_H;

const ANIM_CFG = {
    camminata: { frameW: 96, frameH: 64, frames: 10, fps: 14, animName: "cammina" },
    salto:     { frameW: 96, frameH: 64, frames: 6,  fps: 12, animName: "salto"     },
    corsa:     { frameW: 96, frameH: 64, frames: 6,  fps: 16, animName: "corsa"     }
};

// ==========================================
// 2. STATO DEL GIOCO E COSTANTI (1280x720)
// ==========================================
const CANVAS_W = 1280;
const CANVAS_H = 720;
const GRAVITA_Y = 1250;

const CORSA_AUTOMATICA = true;
const VEL_CAMMINATA = 280;
const VEL_CORSA     = 450;
const VEL_SALTO     = -650;
const DRAG_TERRA    = 2600;
const DRAG_ARIA     = 600;
const COYOTE_FRAMES = 7;

const stato = {
    sniffAttivo: false,
    respawn: { x: 120, y: 580 },
    vittoria: false,
    animCorrente: "",
    coyoteTimer: 0
};

let lost = null;
let sheetAsset = {
    camminata: null,
    salto: null,
    corsa: null
};

let layerNormale = null;
let layerSniff = null;
let layerUI = null;
let testoStato = null;
let testoMessaggio = null;

let piattaformeNormali = [];
let supportiFossato = [];
let collidersSupporti = [];
let checkpoints = [];
let puntiInterazione = [];
let uscita = null;

// ==========================================
// 3. HELPER ASSET E ANIMAZIONI
// ==========================================
function caricaImmagineSicura(s, path, coloreHex, w, h) {
    if (typeof path === "string" && path.trim() !== "") {
        return PP.assets.image.load(s, path); //[cite: 1]
    }
    return PP.assets.image.load_color(s, coloreHex, w, h); //[cite: 1]
}

function caricaSheetSicuro(s, path, cfg, fallbackColors) {
    if (typeof path === "string" && path.trim() !== "") {
        return PP.assets.sprite.load_spritesheet(s, path, cfg.frameW, cfg.frameH); //[cite: 1]
    }
    return PP.assets.sprite.load_color_spritesheet(s, fallbackColors, cfg.frameW, cfg.frameH); //[cite: 1]
}

function scalaSicura(obj, targetW, targetH) {
    const dw = obj.geometry.display_width;
    const dh = obj.geometry.display_height;
    if (typeof dw === "number" && dw > 0) {
        obj.geometry.scale_x = targetW / dw;
    }
    if (typeof dh === "number" && dh > 0) {
        obj.geometry.scale_y = targetH / dh;
    }
}

function registraAnimazioniSuLost(s, sheets) {
    const keys = ["camminata", "salto", "corsa"];
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const cfg = ANIM_CFG[k];
        const sh = sheets[k];
        if (!sh || !sh.id || !s.textures.exists(sh.id)) continue;

        const tex = s.textures.get(sh.id);
        const totalFrames = (tex && typeof tex.frameTotal === "number" && tex.frameTotal > 0)
            ? tex.frameTotal
            : cfg.frames;
        const endFrame = Math.max(0, totalFrames - 1);

        if (!lost.ph_obj.anims.exists(cfg.animName)) {
            lost.ph_obj.anims.create({
                key: cfg.animName,
                frames: lost.ph_obj.anims.generateFrameNumbers(sh.id, {
                    start: 0,
                    end: endFrame
                }),
                frameRate: cfg.fps,
                repeat: -1
            });
            lost.list_of_animations.push(cfg.animName);
        }
    }
}

function aggiornaAnimazioneLost(velX, aTerra, staCorrendo) {
    if (!lost || !lost.ph_obj || !lost.ph_obj.anims) return;

    const inMovimento = Math.abs(velX) > 15;
    let targetAnim = "fermo";

    if (!aTerra) {
        targetAnim = ANIM_CFG.salto.animName;
    } else if (inMovimento && staCorrendo) {
        targetAnim = ANIM_CFG.corsa.animName;
    } else if (inMovimento) {
        targetAnim = ANIM_CFG.camminata.animName;
    } else {
        targetAnim = "fermo";
    }

    if (stato.animCorrente === targetAnim) {
        return;
    }

    stato.animCorrente = targetAnim;

    if (targetAnim === "fermo") {
        PP.assets.sprite.animation_stop(lost); //[cite: 1]
        lost.ph_obj.setFrame(0);
    } else if (lost.ph_obj.anims.exists(targetAnim)) {
        PP.assets.sprite.animation_play(lost, targetAnim); //[cite: 1]
    }
}

function mostraMessaggio(msg) {
    if (testoMessaggio && typeof msg === "string") {
        PP.shapes.text_change(testoMessaggio, msg); //[cite: 1]
    }
}

// ==========================================
// 4. PRELOAD, CREATE, UPDATE, DESTROY
// ==========================================
function preload(s) {
    s.load.on("loaderror", function (file) {
        console.warn("Asset non trovato o non caricato:", file.src);
    });

    caricaImmagineSicura(s, PERCORSI_IMMAGINI.sfondoNormale, "0x87CEEB", MONDO_W, MONDO_H);
    caricaImmagineSicura(s, PERCORSI_IMMAGINI.sfondoViola,   "0x2A0845", MONDO_W, MONDO_H);
    caricaImmagineSicura(s, PERCORSI_IMMAGINI.piattaforma,   "0x4A4A4A", 120, 30);
    caricaImmagineSicura(s, PERCORSI_IMMAGINI.supportoViola, "0xD500F9", 110, 24);
    caricaImmagineSicura(s, PERCORSI_IMMAGINI.sporcoViola,   "0x76FF03", 48, 48);
    caricaImmagineSicura(s, PERCORSI_IMMAGINI.checkpointOff, "0xFF1744", 16, 16);
    caricaImmagineSicura(s, PERCORSI_IMMAGINI.checkpointOn,  "0xFF1744", 16, 16);
    caricaImmagineSicura(s, PERCORSI_IMMAGINI.finePalazzo,   "0xFF6D00", 70, 110);

    sheetAsset.camminata = caricaSheetSicuro(s, PERCORSI_IMMAGINI.camminata, ANIM_CFG.camminata, ["0x9E9E9E", "0x757575"]);
    sheetAsset.salto     = caricaSheetSicuro(s, PERCORSI_IMMAGINI.salto,     ANIM_CFG.salto,     ["0x8D6E63", "0x6D4C41"]);
    sheetAsset.corsa     = caricaSheetSicuro(s, PERCORSI_IMMAGINI.corsa,     ANIM_CFG.corsa,     ["0xD2691E", "0xA0522D"]);
}

function create(s) {
    stato.sniffAttivo = false;
    stato.vittoria = false;
    stato.respawn = { x: 120, y: 580 };
    stato.animCorrente = "";
    stato.coyoteTimer = 0;

    piattaformeNormali = [];
    supportiFossato = [];
    collidersSupporti = [];
    checkpoints = [];
    puntiInterazione = [];

    layerNormale = PP.layers.create(s); //[cite: 1]
    layerSniff   = PP.layers.create(s); //[cite: 1]
    layerUI      = PP.layers.create(s); //[cite: 1]

    PP.layers.set_z_index(layerNormale, 1); //[cite: 1]
    PP.layers.set_z_index(layerSniff, 2); //[cite: 1]
    PP.layers.set_z_index(layerUI, 10); //[cite: 1]

    layerSniff.visibility.hidden = true;

    const imgSfondoNorm  = caricaImmagineSicura(s, PERCORSI_IMMAGINI.sfondoNormale, "0x87CEEB", MONDO_W, MONDO_H);
    const imgSfondoViola = caricaImmagineSicura(s, PERCORSI_IMMAGINI.sfondoViola,   "0x2A0845", MONDO_W, MONDO_H);
    const imgPiattaforma = caricaImmagineSicura(s, PERCORSI_IMMAGINI.piattaforma,   "0x4A4A4A", 120, 30);
    const imgSupporto    = caricaImmagineSicura(s, PERCORSI_IMMAGINI.supportoViola, "0xD500F9", 110, 24);
    const imgSporco      = caricaImmagineSicura(s, PERCORSI_IMMAGINI.sporcoViola,   "0x76FF03", 48, 48);
    const imgCpOff       = caricaImmagineSicura(s, PERCORSI_IMMAGINI.checkpointOff, "0xFF1744", 16, 16);
    const imgCpOn        = caricaImmagineSicura(s, PERCORSI_IMMAGINI.checkpointOn,  "0xFF1744", 16, 16);
    const imgUscita      = caricaImmagineSicura(s, PERCORSI_IMMAGINI.finePalazzo,   "0xFF6D00", 70, 110);

    // Due mappe (Normale e Viola con Sniff)
    const bgNorm  = PP.assets.image.add(s, imgSfondoNorm, 0, 0, 0, 0); //[cite: 1]
    const bgViola = PP.assets.image.add(s, imgSfondoViola, 0, 0, 0, 0); //[cite: 1]
    PP.layers.add_to_layer(layerNormale, bgNorm); //[cite: 1]
    PP.layers.add_to_layer(layerSniff, bgViola); //[cite: 1]

    const dwBg = bgNorm.geometry.display_width;
    const dhBg = bgNorm.geometry.display_height;
    const worldW = (typeof dwBg === "number" && dwBg > 0) ? Math.max(MONDO_W, dwBg) : MONDO_W;
    worldH = (typeof dhBg === "number" && dhBg > 0) ? Math.max(MONDO_H, dhBg) : MONDO_H;

    PP.physics.set_world_bounds(s, 0, 0, worldW, worldH); //[cite: 1]
    PP.camera.set_bounds(s, 0, 0, worldW, worldH); //[cite: 1]

    // Piattaforme normali con fossato centrale superabile con Sniff
    const datiPiattaforme = [
        { x: 0,    y: 580, w: 1550, h: 140 },
        { x: 420,  y: 460, w: 260,  h: 28  },
        { x: 2050, y: 580, w: Math.max(200, worldW - 2050), h: 140 }
    ];

    for (let i = 0; i < datiPiattaforme.length; i++) {
        const d = datiPiattaforme[i];
        const p = PP.assets.image.add(s, imgPiattaforma, d.x, d.y, 0, 0); //[cite: 1]
        scalaSicura(p, d.w, d.h);
        PP.physics.add(s, p, PP.physics.type.STATIC); //[cite: 1]
        PP.layers.add_to_layer(layerNormale, p); //[cite: 1]
        piattaformeNormali.push(p);
    }

    // Supporti sopra il fossato (appaiono e diventano solidi con Sniff)
    const datiSupporti = [
        { x: 1620, y: 555, w: 110, h: 24 },
        { x: 1810, y: 525, w: 110, h: 24 }
    ];

    for (let i = 0; i < datiSupporti.length; i++) {
        const d = datiSupporti[i];
        const sup = PP.assets.image.add(s, imgSupporto, d.x, d.y, 0, 0); //[cite: 1]
        scalaSicura(sup, d.w, d.h);
        PP.physics.add(s, sup, PP.physics.type.STATIC); //[cite: 1]
        PP.layers.add_to_layer(layerSniff, sup); //[cite: 1]
        supportiFossato.push(sup);
    }

    // Checkpoint (puntini rossi): dimensioni originali mantenute intatte (nessuna scala applicata)[cite: 8]
    const datiCheckpoint = [
        { id: 1, x: 120,  y: 560, attiva: true  },
        { id: 2, x: 1460, y: 560, attiva: false },
        { id: 3, x: 2650, y: 560, attiva: false }
    ];

    for (let i = 0; i < datiCheckpoint.length; i++) {
        const d = datiCheckpoint[i];
        const imgCp = d.attiva ? imgCpOn : imgCpOff;
        const cpObj = PP.assets.image.add(s, imgCp, d.x, d.y, 0.5, 0.5); //[cite: 1]
        PP.physics.add(s, cpObj, PP.physics.type.STATIC); //[cite: 1]
        PP.layers.add_to_layer(layerNormale, cpObj); //[cite: 1]

        checkpoints.push({
            id: d.id,
            x: d.x,
            y: d.y,
            attiva: d.attiva,
            obj: cpObj,
            imgOff: imgCpOff,
            imgOn: imgCpOn
        });
    }

    // Punti di interazione / sporcizia visibile con Sniff
    const datiInterazioni = [
        { x: 520,  y: 412, testo: "Sniff... L'unguento rivela una macchia sospetta qui!" },
        { x: 1510, y: 532, testo: "Sniff! Compaiono i supporti per attraversare il fossato!" },
        { x: 2740, y: 532, testo: "Sniff... L'aria è più fresca, la fine del palazzo è vicina!" }
    ];

    for (let i = 0; i < datiInterazioni.length; i++) {
        const d = datiInterazioni[i];
        const indizio = PP.assets.image.add(s, imgSporco, d.x, d.y, 0, 0); //[cite: 1]
        PP.physics.add(s, indizio, PP.physics.type.STATIC); //[cite: 1]
        PP.layers.add_to_layer(layerSniff, indizio); //[cite: 1]

        puntiInterazione.push({
            obj: indizio,
            testo: d.testo,
            usato: false
        });
    }

    // Fine del palazzo
    uscita = PP.assets.image.add(s, imgUscita, worldW - 140, 470, 0, 0); //[cite: 1]
    PP.physics.add(s, uscita, PP.physics.type.STATIC); //[cite: 1]
    PP.layers.add_to_layer(layerNormale, uscita); //[cite: 1]

    // Sprite di Lost + camera follow
    lost = PP.assets.sprite.add(s, sheetAsset.camminata, stato.respawn.x, stato.respawn.y, 0.5, 1); //[cite: 1]
    PP.physics.add(s, lost, PP.physics.type.DYNAMIC); //[cite: 1]
    PP.physics.set_collide_world_bounds(lost, false); //[cite: 1]
    PP.physics.set_drag_x(lost, DRAG_TERRA); //[cite: 1]
    registraAnimazioniSuLost(s, sheetAsset);

    PP.camera.start_follow(s, lost, 0, 0); //[cite: 1]
    PP.camera.set_deadzone(s, 220, 120); //[cite: 1]

    for (let i = 0; i < piattaformeNormali.length; i++) {
        PP.physics.add_collider(s, lost, piattaformeNormali[i]); //[cite: 1]
    }

    for (let i = 0; i < checkpoints.length; i++) {
        const cp = checkpoints[i];
        PP.physics.add_overlap_f(s, lost, cp.obj, function (sc) { //[cite: 1]
            if (!cp.attiva) {
                cp.attiva = true;
                stato.respawn = { x: cp.x, y: 580 };
                PP.assets.destroy(cp.obj); //[cite: 1]
                const nuovoCp = PP.assets.image.add(sc, cp.imgOn, cp.x, cp.y, 0.5, 0.5); //[cite: 1]
                PP.physics.add(sc, nuovoCp, PP.physics.type.STATIC); //[cite: 1]
                PP.layers.add_to_layer(layerNormale, nuovoCp); //[cite: 1]
                cp.obj = nuovoCp;
                mostraMessaggio("Checkpoint " + cp.id + " salvato!");
            }
        });
    }

    PP.physics.add_overlap_f(s, lost, uscita, function () { //[cite: 1]
        if (!stato.vittoria) {
            stato.vittoria = true;
            PP.physics.set_velocity_x(lost, 0); //[cite: 1]
            mostraMessaggio("Hai raggiunto la fine del palazzo! (F5 per rigiocare)");
        }
    });

    // UI fissa sulla camera
    const barra = PP.shapes.rectangle_add(s, 640, 38, 1250, 44, "0x000000", 0.7); //[cite: 1]
    testoStato = PP.shapes.text_styled_add(
        s, 30, 27, "MODALITÀ: NORMALE", 18, "Arial", "bold", "0xFFFFFF", null, 0, 0 //[cite: 1]
    );
    testoMessaggio = PP.shapes.text_styled_add(
        s, 340, 27, "Frecce/AD: Muovi | Spazio/W: Salta | E: Sniff", 18, "Arial", "bold", "0xFFEB3B", null, 0, 0 //[cite: 1]
    );
    barra.ph_obj.setScrollFactor(0);
    testoStato.ph_obj.setScrollFactor(0);
    testoMessaggio.ph_obj.setScrollFactor(0);

    PP.layers.add_to_layer(layerUI, barra); //[cite: 1]
    PP.layers.add_to_layer(layerUI, testoStato); //[cite: 1]
    PP.layers.add_to_layer(layerUI, testoMessaggio); //[cite: 1]

    aggiornaAnimazioneLost(0, true, false);
}

function toggleSniff(s) {
    stato.sniffAttivo = !stato.sniffAttivo;
    layerSniff.visibility.hidden = !stato.sniffAttivo;

    if (stato.sniffAttivo) {
        PP.shapes.text_change(testoStato, "MODALITÀ: SNIFF (VIOLA)"); //[cite: 1]

        rimuoviCollidersSupporti(s);
        for (let i = 0; i < supportiFossato.length; i++) {
            collidersSupporti.push(PP.physics.add_collider(s, lost, supportiFossato[i])); //[cite: 1]
        }

        let trovato = false;
        for (let i = 0; i < puntiInterazione.length; i++) {
            const p = puntiInterazione[i];
            const dx = Math.abs(lost.geometry.x - p.obj.geometry.x);
            const dy = Math.abs(lost.geometry.y - p.obj.geometry.y);
            if (dx < 90 && dy < 90) {
                p.usato = true;
                mostraMessaggio(p.testo);
                trovato = true;
                break;
            }
        }

        if (!trovato) {
            mostraMessaggio("Unguento attivo: mappa viola e supporti visibili!");
        }
    } else {
        PP.shapes.text_change(testoStato, "MODALITÀ: NORMALE"); //[cite: 1]
        rimuoviCollidersSupporti(s);
        mostraMessaggio("Visione normale ripristinata.");
    }
}

function rimuoviCollidersSupporti(s) {
    for (let i = 0; i < collidersSupporti.length; i++) {
        PP.physics.remove_collider_or_overlap(s, collidersSupporti[i]); //[cite: 1]
    }
    collidersSupporti = [];
}

function respawnLost(s) {
    stato.sniffAttivo = false;
    layerSniff.visibility.hidden = true;
    rimuoviCollidersSupporti(s);
    PP.shapes.text_change(testoStato, "MODALITÀ: NORMALE"); //[cite: 1]

    lost.geometry.x = stato.respawn.x;
    lost.geometry.y = stato.respawn.y;
    PP.physics.set_velocity_x(lost, 0); //[cite: 1]
    PP.physics.set_velocity_y(lost, 0); //[cite: 1]
    stato.coyoteTimer = 0;

    mostraMessaggio("Sei caduto nel fossato! Tornato all'ultimo checkpoint.");
}

function update(s) {
    if (!lost) return;

    if (stato.vittoria) {
        aggiornaAnimazioneLost(0, PP.physics.is_on_ground(lost), false); //[cite: 1]
        return;
    }

    if (PP.interactive.kb.is_key_just_down(s, PP.key_codes.E)) { //[cite: 1]
        toggleSniff(s);
    }

    const destra = PP.interactive.kb.is_key_down(s, PP.key_codes.RIGHT) || PP.interactive.kb.is_key_down(s, PP.key_codes.D); //[cite: 1]
    const sinistra = PP.interactive.kb.is_key_down(s, PP.key_codes.LEFT) || PP.interactive.kb.is_key_down(s, PP.key_codes.A); //[cite: 1]
    const shiftDown = PP.interactive.kb.is_key_down(s, PP.key_codes.SHIFT); //[cite: 1]
    const staCorrendo = CORSA_AUTOMATICA || shiftDown;

    const aTerra = PP.physics.is_on_ground(lost); //[cite: 1]
    PP.physics.set_drag_x(lost, aTerra ? DRAG_TERRA : DRAG_ARIA); //[cite: 1]

    const velTarget = staCorrendo ? VEL_CORSA : VEL_CAMMINATA;

    if (destra) {
        PP.physics.set_velocity_x(lost, velTarget); //[cite: 1]
        lost.geometry.flip_x = false;
    } else if (sinistra) {
        PP.physics.set_velocity_x(lost, -velTarget); //[cite: 1]
        lost.geometry.flip_x = true;
    }

    if (aTerra) {
        stato.coyoteTimer = COYOTE_FRAMES;
    } else if (stato.coyoteTimer > 0) {
        stato.coyoteTimer--;
    }

    const salto = PP.interactive.kb.is_key_just_down(s, PP.key_codes.SPACE) || //[cite: 1]
                  PP.interactive.kb.is_key_just_down(s, PP.key_codes.UP) || //[cite: 1]
                  PP.interactive.kb.is_key_just_down(s, PP.key_codes.W); //[cite: 1]

    if (salto && stato.coyoteTimer > 0) {
        PP.physics.set_velocity_y(lost, VEL_SALTO); //[cite: 1]
        stato.coyoteTimer = 0;
    }

    if (lost.geometry.x < 0) {
        lost.geometry.x = 0;
        if (PP.physics.get_velocity_x(lost) < 0) { //[cite: 1]
            PP.physics.set_velocity_x(lost, 0); //[cite: 1]
        }
    }

    if (lost.geometry.y > worldH + 60) {
        respawnLost(s);
        return;
    }

    const velX = PP.physics.get_velocity_x(lost); //[cite: 1]
    aggiornaAnimazioneLost(velX, aTerra, staCorrendo);
}

function destroy(s) {
    collidersSupporti = [];
}

// ==========================================
// 5. CREAZIONE SCENA E GIOCO (1280x720)
// ==========================================
PP.scenes.add("gioco_lost", preload, create, update, destroy); //[cite: 1]

PP.game.create({ //[cite: 1]
    canvas_width: CANVAS_W,
    canvas_height: CANVAS_H,
    canvas_id: "game-container",
    background_color: "0x1E1E2E",
    debug_mode: false,
    gravity_value: GRAVITA_Y,
    pixel_art: true
});