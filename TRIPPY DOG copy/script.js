// ==========================================
// 1. NOMI DEI TUOI FILE (ADATTATI AI FILE CARICATI)
// ==========================================
const PERCORSI_IMMAGINI = {
    sfondoNormale: "immagini/mappa bozza.png",                           // Mappa base[cite: 8]
    sfondoViola:   "immagini/mappa bozza.png",                           // Mappa viola con Sniff
    camminata:     "immagini/camminata_lost.png", // Spritesheet camminata[cite: 3]
    salto:         "immagini/salto_lost.png",               // Spritesheet salto[cite: 4]
    corsa:         "immagini/corsa_lost.png",               // Spritesheet corsa[cite: 5]
    piattaforma:   "",                           // Pavimento / piattaforme normali
    supportoViola: "",                        // Supporti sopra il fossato (Sniff)
    sporcoViola:   "",                          // Sporcizia / interazioni (Sniff)
    checkpointOff: "",                      // Puntino rosso (dimensioni intatte)[cite: 8]
    checkpointOn:  "",                      // Puntino rosso attivo (dimensioni intatte)[cite: 8]
    finePalazzo:   ""                           // Fine del palazzo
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

const CORSA_AUTOMATICA = false; // Movimento controllato dal giocatore
const VEL_CAMMINATA = 340; // Velocità normale
const VEL_CORSA     = 460; // Velocità con Shift
const VEL_SALTO     = -650;
const DRAG_TERRA    = 1800; // Rallentamento progressivo quando lasci i tasti
const DRAG_ARIA     = 450;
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
        return PP.assets.image.load(s, path);
    }
    return PP.assets.image.load_color(s, coloreHex, w, h);
}

function caricaSheetSicuro(s, path, cfg, fallbackColors) {
    if (typeof path === "string" && path.trim() !== "") {
        return PP.assets.sprite.load_spritesheet(s, path, cfg.frameW, cfg.frameH);
    }
    return PP.assets.sprite.load_color_spritesheet(s, fallbackColors, cfg.frameW, cfg.frameH);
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
    // Le animazioni vanno registrate sul gestore della SCENA (s.anims).
    // Poi vengono riprodotte sullo sprite (lost.ph_obj.anims).
    const keys = ["camminata", "salto", "corsa"];

    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const cfg = ANIM_CFG[k];
        const sh = sheets[k];

        if (!sh || !sh.id || !s.textures.exists(sh.id)) {
            console.warn("Spritesheet non disponibile:", k, sh);
            continue;
        }

        const tex = s.textures.get(sh.id);
        const totalFrames = (tex && typeof tex.frameTotal === "number" && tex.frameTotal > 1)
            ? tex.frameTotal
            : cfg.frames;

        const endFrame = cfg.frames - 1;
        if (endFrame < 0) continue;

        if (!s.anims.exists(cfg.animName)) {
            s.anims.create({
                key: cfg.animName,
                frames: s.anims.generateFrameNumbers(sh.id, {
                    start: 0,
                    end: endFrame
                }),
                frameRate: cfg.fps,
                repeat: k === "salto" ? 0 : -1
            });
        }
    }
}

function impostaAnimazioneLost(nomeAnimazione) {
    if (!lost || !lost.ph_obj) return;

    const sprite = lost.ph_obj;

    if (stato.animCorrente === nomeAnimazione) return;
    stato.animCorrente = nomeAnimazione;

    if (nomeAnimazione === "fermo") {
        // Da fermo mostra il primo fotogramma del cane, senza farlo scorrere.
        if (sprite.anims) sprite.anims.stop();
        if (sheetAsset.camminata && sheetAsset.camminata.id) {
            sprite.setTexture(sheetAsset.camminata.id, 0);
            sprite.setVisible(true).setAlpha(1);
        }
        return;
    }

    if (sprite.anims && sprite.anims.animationManager &&
        sprite.anims.animationManager.exists(nomeAnimazione)) {
        // true evita di riavviare l'animazione a ogni aggiornamento.
        sprite.anims.play(nomeAnimazione, true);
    } else if (sprite.anims && sprite.anims.play) {
        sprite.anims.play(nomeAnimazione, true);
    }
}

function aggiornaAnimazioneLost(velX, aTerra) {
    if (!lost || !lost.ph_obj) return;

    const siMuove = Math.abs(velX) > 25;
    let animazione;

    if (!aTerra) {
        animazione = "salto";
    } else if (siMuove) {
        // Quando si muove a destra o a sinistra, Lost corre sempre.
        animazione = "corsa";
    } else {
        animazione = "fermo";
    }

    impostaAnimazioneLost(animazione);
}

function mostraMessaggio(msg) {
    if (testoMessaggio && typeof msg === "string") {
        PP.shapes.text_change(testoMessaggio, msg);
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

    layerNormale = PP.layers.create(s);
    layerSniff   = PP.layers.create(s);
    layerUI      = PP.layers.create(s);

    PP.layers.set_z_index(layerNormale, 1);
    PP.layers.set_z_index(layerSniff, 2);
    PP.layers.set_z_index(layerUI, 10);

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
    const bgNorm  = PP.assets.image.add(s, imgSfondoNorm, 0, 0, 0, 0);
    const bgViola = PP.assets.image.add(s, imgSfondoViola, 0, 0, 0, 0);
    PP.layers.add_to_layer(layerNormale, bgNorm);
    PP.layers.add_to_layer(layerSniff, bgViola);
    bgViola.ph_obj.setTint(0xb77aff);

    const dwBg = bgNorm.geometry.display_width;
    const dhBg = bgNorm.geometry.display_height;
    const worldW = (typeof dwBg === "number" && dwBg > 0) ? Math.max(MONDO_W, dwBg) : MONDO_W;
    worldH = (typeof dhBg === "number" && dhBg > 0) ? Math.max(MONDO_H, dhBg) : MONDO_H;

    PP.physics.set_world_bounds(s, 0, 0, worldW, worldH);
    PP.camera.set_bounds(s, 0, 0, worldW, worldH);

    // Piattaforme normali con fossato centrale superabile con Sniff
    const datiPiattaforme = [
        { x: 0,    y: 580, w: 1550, h: 140 },
        { x: 420,  y: 460, w: 260,  h: 28  },
        { x: 2050, y: 580, w: Math.max(200, worldW - 2050), h: 140 }
    ];

    for (let i = 0; i < datiPiattaforme.length; i++) {
        const d = datiPiattaforme[i];
        const p = PP.assets.image.add(s, imgPiattaforma, d.x, d.y, 0, 0);
        scalaSicura(p, d.w, d.h);
        PP.physics.add(s, p, PP.physics.type.STATIC);
        PP.layers.add_to_layer(layerNormale, p);
        piattaformeNormali.push(p);
    }

    // Supporti sopra il fossato (appaiono e diventano solidi con Sniff)
    const datiSupporti = [
        { x: 1620, y: 555, w: 110, h: 24 },
        { x: 1810, y: 525, w: 110, h: 24 }
    ];

    for (let i = 0; i < datiSupporti.length; i++) {
        const d = datiSupporti[i];
        const sup = PP.assets.image.add(s, imgSupporto, d.x, d.y, 0, 0);
        scalaSicura(sup, d.w, d.h);
        PP.physics.add(s, sup, PP.physics.type.STATIC);
        PP.layers.add_to_layer(layerSniff, sup);
        sup.ph_obj.body.updateFromGameObject();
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
        const cpObj = PP.assets.image.add(s, imgCp, d.x, d.y, 0.5, 0.5);
        PP.physics.add(s, cpObj, PP.physics.type.STATIC);
        PP.layers.add_to_layer(layerNormale, cpObj);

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
    const datiInterazioni = [];

    for (let i = 0; i < datiInterazioni.length; i++) {
        const d = datiInterazioni[i];
        const indizio = PP.assets.image.add(s, imgSporco, d.x, d.y, 0, 0);
        PP.physics.add(s, indizio, PP.physics.type.STATIC);
        PP.layers.add_to_layer(layerSniff, indizio);

        puntiInterazione.push({
            obj: indizio,
            testo: d.testo,
            usato: false
        });
    }

    // Fine del palazzo
    uscita = PP.assets.image.add(s, imgUscita, worldW - 140, 470, 0, 0);
    PP.physics.add(s, uscita, PP.physics.type.STATIC);
    PP.layers.add_to_layer(layerNormale, uscita);

    // Sprite di Lost + camera follow
    lost = PP.assets.sprite.add(s, sheetAsset.camminata, stato.respawn.x, stato.respawn.y, 0.5, 1);
    PP.physics.add(s, lost, PP.physics.type.DYNAMIC);
    PP.physics.set_collide_world_bounds(lost, false);
    PP.physics.set_drag_x(lost, DRAG_TERRA);
    registraAnimazioniSuLost(s, sheetAsset);
    lost.ph_obj.setDepth(5);
    lost.ph_obj.body.setSize(76, 43, false);
    lost.ph_obj.body.setOffset(10, 21);

    PP.camera.start_follow(s, lost, 0, 0);
    PP.camera.set_deadzone(s, 220, 120);

    for (let i = 0; i < piattaformeNormali.length; i++) {
        piattaformeNormali[i].ph_obj.body.updateFromGameObject();
        PP.physics.add_collider(s, lost, piattaformeNormali[i]);
    }

    for (let i = 0; i < checkpoints.length; i++) {
        const cp = checkpoints[i];
        PP.physics.add_overlap_f(s, lost, cp.obj, function (sc) {
            if (!cp.attiva) {
                cp.attiva = true;
                stato.respawn = { x: cp.x - 35, y: 500 };
                mostraMessaggio("Checkpoint " + cp.id + " salvato!");
            }
        });
    }

    PP.physics.add_overlap_f(s, lost, uscita, function () {
        if (!stato.vittoria) {
            stato.vittoria = true;
            PP.physics.set_velocity_x(lost, 0);
            mostraMessaggio("Hai raggiunto la fine del palazzo! (F5 per rigiocare)");
        }
    });

    // UI fissa sulla camera
    const barra = PP.shapes.rectangle_add(s, 640, 38, 1250, 44, "0x000000", 0.7);
    testoStato = PP.shapes.text_styled_add(
        s, 30, 27, "MODALITÀ: NORMALE", 18, "Arial", "bold", "0xFFFFFF", null, 0, 0
    );
    testoMessaggio = PP.shapes.text_styled_add(
        s, 340, 27, "Frecce/AD: Muovi | Spazio/W: Salta | E: Sniff", 18, "Arial", "bold", "0xFFEB3B", null, 0, 0
    );
    barra.ph_obj.setScrollFactor(0);
    testoStato.ph_obj.setScrollFactor(0);
    testoMessaggio.ph_obj.setScrollFactor(0);

    PP.layers.add_to_layer(layerUI, barra);
    PP.layers.add_to_layer(layerUI, testoStato);
    PP.layers.add_to_layer(layerUI, testoMessaggio);

    impostaAnimazioneLost("fermo");
}

function toggleSniff(s) {
    stato.sniffAttivo = !stato.sniffAttivo;
    layerSniff.visibility.hidden = !stato.sniffAttivo;

    if (stato.sniffAttivo) {
        PP.shapes.text_change(testoStato, "MODALITÀ: SNIFF (VIOLA)");

        rimuoviCollidersSupporti(s);
        for (let i = 0; i < supportiFossato.length; i++) {
            collidersSupporti.push(PP.physics.add_collider(s, lost, supportiFossato[i]));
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
        PP.shapes.text_change(testoStato, "MODALITÀ: NORMALE");
        rimuoviCollidersSupporti(s);
        mostraMessaggio("Visione normale ripristinata.");
    }
}

function rimuoviCollidersSupporti(s) {
    for (let i = 0; i < collidersSupporti.length; i++) {
        PP.physics.remove_collider_or_overlap(s, collidersSupporti[i]);
    }
    collidersSupporti = [];
}

function respawnLost(s) {
    stato.sniffAttivo = false;
    layerSniff.visibility.hidden = true;
    rimuoviCollidersSupporti(s);
    PP.shapes.text_change(testoStato, "MODALITÀ: NORMALE");

    const sprite = lost.ph_obj;
    const body = sprite.body;
    stato.vittoria = false;
    sprite.setActive(true).setVisible(true).setAlpha(1);
    body.enable = true;
    body.moves = true;
    body.allowGravity = true;
    body.checkCollision.none = false;
    body.reset(stato.respawn.x, Math.min(stato.respawn.y, 500));
    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);
    body.setDragX(DRAG_TERRA);
    stato.coyoteTimer = 0;
    stato.animCorrente = "";
    impostaAnimazioneLost("fermo");

    mostraMessaggio("Sei caduto nel fossato! Tornato all'ultimo checkpoint.");
}

function update(s) {
    if (!lost) return;

    if (stato.vittoria) {
        PP.physics.set_velocity_x(lost, 0);
        aggiornaAnimazioneLost(0, PP.physics.is_on_ground(lost));
        return;
    }

    if (PP.interactive.kb.is_key_just_down(s, PP.key_codes.E)) {
        toggleSniff(s);
    }

    const destra =
        PP.interactive.kb.is_key_down(s, PP.key_codes.RIGHT) ||
        PP.interactive.kb.is_key_down(s, PP.key_codes.D);

    const sinistra =
        PP.interactive.kb.is_key_down(s, PP.key_codes.LEFT) ||
        PP.interactive.kb.is_key_down(s, PP.key_codes.A);

    const shiftDown = PP.interactive.kb.is_key_down(s, PP.key_codes.SHIFT);
    const aTerra = PP.physics.is_on_ground(lost);

    PP.physics.set_drag_x(lost, aTerra ? DRAG_TERRA : DRAG_ARIA);

    // Movimento controllato: il cane corre solo mentre premi destra/sinistra.
    // Shift aumenta la velocità, ma non è necessario per correre.
    const velocita = shiftDown ? VEL_CORSA : VEL_CAMMINATA;

    if (destra && !sinistra) {
        PP.physics.set_velocity_x(lost, velocita);
        lost.ph_obj.setFlipX(false);
    } else if (sinistra && !destra) {
        PP.physics.set_velocity_x(lost, -velocita);
        lost.ph_obj.setFlipX(true);
    }
    // Se non premi direzioni, non forziamo la velocità a zero:
    // il drag rallenta Lost in modo progressivo e naturale.

    if (aTerra) {
        stato.coyoteTimer = COYOTE_FRAMES;
    } else if (stato.coyoteTimer > 0) {
        stato.coyoteTimer--;
    }

    const salto =
        PP.interactive.kb.is_key_just_down(s, PP.key_codes.SPACE) ||
        PP.interactive.kb.is_key_just_down(s, PP.key_codes.UP) ||
        PP.interactive.kb.is_key_just_down(s, PP.key_codes.W);

    if (salto && stato.coyoteTimer > 0) {
        PP.physics.set_velocity_y(lost, VEL_SALTO);
        stato.coyoteTimer = 0;
    }

    if (lost.geometry.x < 0) {
        lost.geometry.x = 0;
        if (PP.physics.get_velocity_x(lost) < 0) {
            PP.physics.set_velocity_x(lost, 0);
        }
    }

    if (lost.geometry.y > worldH + 60) {
        respawnLost(s);
        return;
    }

    const velX = PP.physics.get_velocity_x(lost);
    const ancoraATerra = PP.physics.is_on_ground(lost);
    aggiornaAnimazioneLost(velX, ancoraATerra);
}

function destroy(s) {
    collidersSupporti = [];
}

// ==========================================
// 5. CREAZIONE SCENA E GIOCO (1280x720)
// ==========================================
PP.scenes.add("gioco_lost", preload, create, update, destroy);

PP.game.create({
    canvas_width: CANVAS_W,
    canvas_height: CANVAS_H,
    canvas_id: "game-container",
    background_color: "0x1E1E2E",
    debug_mode: false,
    gravity_value: GRAVITA_Y,
    pixel_art: true
});