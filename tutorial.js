// DIMENSIONI DEL GIOCO

const LARGHEZZA = 1280;
const ALTEZZA = 720;
const MONDO = 5120;

const Y_TERRENO = 620;
const VEL_CAMMINATA = 350;
const VEL_CORSA = 400;
const VEL_SALTO = 600;
const X_CHECKPOINT = 2350;

let img_sfondo;
let img_citta;
let img_terreno;
let img_camminata;
let img_corsa;
let img_salto;
let img_idrante;
let img_cespugli;
let img_unguento = [];

let animazione_unguento;
let fotogramma = 0;
let unguento;

let lost;
let terreno;
let terreno2;
let idrante;
let testo;

let sniff = false;
let salvato = false;


// CARICAMENTO DELLE IMMAGINI

function preload(s) {

    img_sfondo = PP.assets.image.load(s,
        "immagini/mappa tutorial.png");

    img_citta = PP.assets.image.load(s,
        "immagini/mappa_citta.png");

    img_camminata = PP.assets.sprite.load_spritesheet(s,
        "immagini/camminata_lost.png", 96, 64);

    img_corsa = PP.assets.sprite.load_spritesheet(s,
        "immagini/corsa_lost.png", 96, 64);

    img_salto = PP.assets.sprite.load_spritesheet(s,
        "immagini/salto_lost.png", 96, 64);

    img_idrante = PP.assets.image.load(s,
        "immagini/estintore.png");

    img_terreno = PP.assets.image.load_color(s,
        "0x000000", 2560, 100);

    img_cespugli = PP.assets.image.load(s,
        "immagini/cespugli.png");

    img_unguento = [];

    for (let i = 1; i <= 17; i++) {

        let numero = String(i).padStart(2, "0");

        img_unguento.push(
            PP.assets.image.load(s,
                "immagini/unguento_" + numero + ".png")
        );
    }
}


// CREAZIONE DEL GIOCO

function create(s) {

    crea_mappa(s);
    crea_terreno(s);
    crea_lost(s);
    crea_animazioni(s);
    crea_camera(s);
    crea_checkpoint(s);
    crea_cespugli(s);
    crea_unguento(s);
    crea_testo(s);
}


// MAPPA COMPLETA

function crea_mappa(s) {

    // Primo bosco

    PP.assets.image.add(s, img_sfondo,
        0, 0, 0, 0);

    // Secondo bosco

    PP.assets.image.add(s, img_sfondo,
        1280, 0, 0, 0);

    // Città

    PP.assets.image.add(s, img_citta,
        2560, 0, 0, 0);

    PP.physics.set_world_bounds(s,
        0, 0, MONDO, ALTEZZA);
}


// TERRENO INVISIBILE

function crea_terreno(s) {

    // Terreno del bosco

    terreno = PP.assets.image.add(s, img_terreno,
        0, Y_TERRENO, 0, 0);

    PP.physics.add(s, terreno,
        PP.physics.type.STATIC);

    terreno.ph_obj.setAlpha(0);

    // Terreno della città

    terreno2 = PP.assets.image.add(s, img_terreno,
        2560, Y_TERRENO, 0, 0);

    PP.physics.add(s, terreno2,
        PP.physics.type.STATIC);

    terreno2.ph_obj.setAlpha(0);
}


// PERSONAGGIO

function crea_lost(s) {

    lost = PP.assets.sprite.add(s, img_camminata,
        48, Y_TERRENO, 0.5, 1);

    PP.physics.add(s, lost,
        PP.physics.type.DYNAMIC);

    PP.physics.set_collide_world_bounds(lost, true);

    PP.physics.add_collider(s, lost, terreno);

    PP.physics.add_collider(s, lost, terreno2);

    PP.physics.set_collision_rectangle(lost,
        76, 43, 10, 21);

    lost.ph_obj.setDisplaySize(240, 160);

    lost.ph_obj.setDepth(1);
}


// CESPUGLI IN PRIMO PIANO

function crea_cespugli(s) {

    let cespugli1 = PP.assets.image.add(s,
        img_cespugli, 0, 0, 0, 0);

    let cespugli2 = PP.assets.image.add(s,
        img_cespugli, 1280, 0, 0, 0);

    cespugli1.ph_obj.setDepth(2);
    cespugli2.ph_obj.setDepth(2);
}


// UNGUENTO

function crea_unguento(s) {

    unguento = PP.assets.image.add(s,
        img_unguento[0], 0, 0, 0, 0);

    unguento.ph_obj.setScrollFactor(0);

    unguento.ph_obj.setDepth(10);

    unguento.ph_obj.setVisible(false);
}


// ANIMAZIONI DEL CANE

function crea_animazioni(s) {

    s.anims.create({

        key: "camminata",

        frames: s.anims.generateFrameNumbers(
            img_camminata.id,
            { start: 0, end: 9 }
        ),

        frameRate: 12,
        repeat: -1
    });

    s.anims.create({

        key: "corsa",

        frames: s.anims.generateFrameNumbers(
            img_corsa.id,
            { start: 0, end: 5 }
        ),

        frameRate: 15,
        repeat: -1
    });

    s.anims.create({

        key: "salto",

        frames: s.anims.generateFrameNumbers(
            img_salto.id,
            { start: 0, end: 5 }
        ),

        frameRate: 12,
        repeat: 0
    });
}


// CAMERA MOBILE

function crea_camera(s) {

    PP.camera.set_bounds(s,
        0, 0, MONDO, ALTEZZA);

    PP.camera.start_follow(s, lost, 0, 0);
}


// CHECKPOINT

function crea_checkpoint(s) {

    idrante = PP.assets.image.add(s, img_idrante,
        X_CHECKPOINT, Y_TERRENO, 0.5, 1);

    idrante.ph_obj.setDisplaySize(60, 102);
}


// TESTO DEL TUTORIAL

function crea_testo(s) {

    testo = s.add.text(640, 80, "", {

        fontFamily: "monospace",
        fontSize: "24px",
        color: "#ffffff",
        align: "center"

    });

    testo.setOrigin(0.5);
    testo.setScrollFactor(0);
    testo.setDepth(11);
}


// MOVIMENTO

function muovi(s) {

    let velocita = VEL_CAMMINATA;

    if (PP.interactive.kb.is_key_down(s,
        PP.key_codes.SHIFT)) {

        velocita = VEL_CORSA;
    }

    if (PP.interactive.kb.is_key_down(s,
        PP.key_codes.RIGHT) ||
        PP.interactive.kb.is_key_down(s,
        PP.key_codes.D)) {

        PP.physics.set_velocity_x(lost, velocita);

        lost.ph_obj.setFlipX(false);

    } else if (PP.interactive.kb.is_key_down(s,
        PP.key_codes.LEFT) ||
        PP.interactive.kb.is_key_down(s,
        PP.key_codes.A)) {

        PP.physics.set_velocity_x(lost, -velocita);

        lost.ph_obj.setFlipX(true);

    } else {

        PP.physics.set_velocity_x(lost, 0);
    }
}


// SALTO

function salta(s) {

    if (
        (
            PP.interactive.kb.is_key_just_down(s,
                PP.key_codes.UP) ||

            PP.interactive.kb.is_key_just_down(s,
                PP.key_codes.W)
        )

        && PP.physics.is_on_ground(lost)
    ) {

        PP.physics.set_velocity_y(lost, -VEL_SALTO);
    }
}


// CAMBIO DELLE ANIMAZIONI

function anima() {

    let velocita = Math.abs(
        lost.ph_obj.body.velocity.x
    );

    if (!PP.physics.is_on_ground(lost)) {

        lost.ph_obj.anims.play("salto", true);

    } else if (velocita > VEL_CAMMINATA) {

        lost.ph_obj.anims.play("corsa", true);

    } else if (velocita > 0) {

        lost.ph_obj.anims.play("camminata", true);

    } else {

        lost.ph_obj.anims.stop();

        lost.ph_obj.setTexture(img_camminata.id, 0);
    }
}


// MODALITÀ SNIFF

function annusa(s) {

    if (PP.interactive.kb.is_key_just_down(s,
        PP.key_codes.E) && !sniff) {

        sniff = true;

        fotogramma = 0;

        unguento.ph_obj.setTexture(
            img_unguento[0].id
        );

        unguento.ph_obj.setVisible(true);

        animazione_unguento = s.time.addEvent({

            delay: 120,

            repeat: 15,

            callback: function () {

                fotogramma++;

                unguento.ph_obj.setTexture(
                    img_unguento[fotogramma].id
                );

                if (fotogramma === 16) {

                    unguento.ph_obj.setVisible(false);

                    sniff = false;

                    animazione_unguento = null;
                }
            }
        });
    }
}


// SALVATAGGIO CHECKPOINT

function salva(s) {

    let distanza = Math.abs(
        lost.ph_obj.x - X_CHECKPOINT
    );

    if (distanza < 100 &&
        PP.interactive.kb.is_key_just_down(s,
            PP.key_codes.R)) {

        salvato = true;
    }
}


// ISTRUZIONI PROGRESSIVE

function istruzioni() {

    let x = lost.ph_obj.x;

    if (x >= 2560) {

        testo.setText("");

    } else if (x < 600) {

        testo.setText(
            "MUOVITI\n← → oppure A D"
        );

    } else if (x < 1200) {

        testo.setText(
            "SALTA\n↑ oppure W"
        );

    } else if (x < 1850) {

        testo.setText(
            "ANNUSA\nPremi E"
        );

    } else if (!salvato) {

        testo.setText(
            "CHECKPOINT\nAvvicinati all'idrante e premi R"
        );

    } else if (x < 2500) {

        testo.setText(
            "CHECKPOINT SALVATO"
        );

    } else {

        testo.setText(
            "TUTORIAL COMPLETATO"
        );
    }
}


// AGGIORNAMENTO DEL GIOCO

function update(s) {

    muovi(s);
    salta(s);
    anima();
    annusa(s);
    salva(s);
    istruzioni();
}


// CHIUSURA DELLA SCENA

function destroy(s) {

    if (animazione_unguento) {

        animazione_unguento.remove(false);
    }

    animazione_unguento = null;
    sniff = false;
}


// AVVIO DEL GIOCO

PP.scenes.add("tutorial",
    preload, create, update, destroy);

PP.game.create({

    canvas_width: LARGHEZZA,
    canvas_height: ALTEZZA,
    canvas_id: "game-container",
    background_color: "0x000000",
    gravity_value: 1250,
    pixel_art: true,
    debug_mode: false

});