const MONDO = 10240;

const Y_TERRENO = 620;
const VEL_CAMMINATA = 350;
const VEL_CORSA = 400;
const VEL_SALTO = 600;
const X_CHECKPOINT = 2350;
const X_CHECKPOINT2 = 7100;

let img_sfondo;
let img_citta;
let img_ristorante;
let img_fiume;
let img_terreno;
let img_camminata;
let img_corsa;
let img_salto;
let img_pipi;
let img_sniffata;
let img_sfondo_alterato;
let bosco1;
let bosco2;
let bosco_alterato1;
let bosco_alterato2;
let timer_mappa;
let img_fumatori = [];
let frame_fumatori = 0;

let inSalvataggio = false;
let inSalto = false;
let img_idrante;
let img_idrante_salvato;
let img_cespugli;
let img_unguento = [];
let img_save = [];

let animazione_unguento;
let fotogramma = 0;
let unguento;

let lost;
let terreno;
let terreno2;
let terreno3;
let terreno4;
let idrante;
let idrante2;
let salvato2 = false;
let testo;

let sniff = false;
let salvato = false;


// CARICAMENTO DELLE IMMAGINI

function preload(s) {

    img_sfondo = PP.assets.image.load(s,
        "assets/mappa tutorial.png");
    img_sfondo_alterato = PP.assets.image.load(s,
    "assets/mappa tutorial alterata.png");

    img_citta = PP.assets.image.load(s,
        "assets/mappa_citta.png");

    img_ristorante = PP.assets.image.load(s,
        "assets/ristorante mappa.png");

    img_fiume = PP.assets.image.load(s,
    "assets/fiume mappa.png");

    // CAMMINATA

    img_camminata = PP.assets.sprite.load_spritesheet(s,
        "assets/camminata_lost.png", 170, 120);

    // CORSA

    img_corsa = PP.assets.sprite.load_spritesheet(s,
        "assets/corsa_lost.png", 170, 120);

    // SALTO

    img_salto = PP.assets.sprite.load_spritesheet(s,
        "assets/salto_lost.png", 170, 120);

    // PIPÌ

    img_pipi = PP.assets.sprite.load_spritesheet(s,
        "assets/pipi_lost.png", 170, 120);

    // SNIFFATA

    img_sniffata = PP.assets.sprite.load_spritesheet(s,
    "assets/sniffata_lost.png", 170, 120);

    img_idrante = PP.assets.image.load(s,
        "assets/estintore.png");

    img_terreno = PP.assets.image.load_color(s,
        "0x000000", 2560, 100);

    img_cespugli = PP.assets.image.load(s,
        "assets/cespugli.png");
    
    img_idrante_salvato = PP.assets.image.load(s,
    "assets/estintore con unguento.png");

    img_unguento = [];

    for (let i = 1; i <= 17; i++) {

        let numero = String(i).padStart(2, "0");

        img_unguento.push(
            PP.assets.image.load(s,
                "assets/unguento_" + numero + ".png")
        );
    }

    // PER SPRITE IDRANTE
    for (let i = 1; i <= 16; i++) {
    let numero = String(i).padStart(2, "0");

    img_save.push(
        PP.assets.image.load(s,
            "assets/idrante_" + numero + ".png")
    );

    for (let i = 1; i <= 7; i++) {

    img_fumatori.push(
        PP.assets.image.load(
            s,
            "assets/sprite umani" + i + ".png"
        )
    );
}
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

bosco1 = PP.assets.image.add(s, img_sfondo,
    0, 0, 0, 0);

// Secondo bosco

bosco2 = PP.assets.image.add(s, img_sfondo,
    1280, 0, 0, 0);
bosco_alterato1 = PP.assets.image.add(s,
    img_sfondo_alterato, 0, 0, 0, 0);

bosco_alterato2 = PP.assets.image.add(s,
    img_sfondo_alterato, 1280, 0, 0, 0);

bosco_alterato1.ph_obj.setAlpha(0);
bosco_alterato2.ph_obj.setAlpha(0);

    // Città

    PP.assets.image.add(s, img_citta,
        2560, 0, 0, 0);

    PP.assets.image.add(s, img_ristorante,
        5120, 0, 0, 0);

    // Fiume
    PP.assets.image.add(s, img_fiume,
    7680, 0, 0, 0);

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

    // Terreno del ristorante

    terreno3 = PP.assets.image.add(s, img_terreno,
        5120, Y_TERRENO, 0, 0);

    PP.physics.add(s, terreno3,
        PP.physics.type.STATIC);

    terreno3.ph_obj.setAlpha(0);
    // Terreno del fiume

terreno4 = PP.assets.image.add(s, img_terreno,
    7680, Y_TERRENO, 0, 0);

PP.physics.add(s, terreno4,
    PP.physics.type.STATIC);

terreno4.ph_obj.setAlpha(0);
    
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

    PP.physics.add_collider(s, lost, terreno3);

    PP.physics.add_collider(s, lost, terreno4);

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

    // CAMMINATA

    s.anims.create({

        key: "camminata",

        frames: s.anims.generateFrameNumbers(
            img_camminata.id,
            { start: 0, end: 9 }
        ),

        frameRate: 12,
        repeat: -1
    });

    // CORSA

    s.anims.create({

        key: "corsa",

        frames: s.anims.generateFrameNumbers(
            img_corsa.id,
            { start: 0, end: 5 }
        ),

        frameRate: 15,
        repeat: -1
    });

    // SALTO

    s.anims.create({

        key: "salto",

        frames: s.anims.generateFrameNumbers(
            img_salto.id,
            { start: 0, end: 5 }
        ),

        frameRate: 7,
        repeat: 0
    });

    // SNIFFATA

    s.anims.create({

        key: "sniffata",

        frames: s.anims.generateFrameNumbers(
            img_sniffata.id,
            { start: 0, end: 13 }
        ),

        frameRate: 14 / 1.92,
        repeat: 0
    });

    // PIPÌ

    s.anims.create({

        key: "pipi",

        frames: s.anims.generateFrameNumbers(
            img_pipi.id,
            { start: 0, end: 7 }
        ),

        frameRate: 8,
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

    // PRIMO CHECKPOINT

    idrante = PP.assets.image.add(s, img_idrante,
        X_CHECKPOINT, Y_TERRENO, 0.5, 1);

    idrante.ph_obj.setDisplaySize(60, 102);

    // SECONDO CHECKPOINT

    idrante2 = PP.assets.image.add(s, img_idrante,
        X_CHECKPOINT2, Y_TERRENO, 0.5, 1);

    idrante2.ph_obj.setDisplaySize(60, 102);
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

    // SALTO

    if (!PP.physics.is_on_ground(lost)) {

        if (!inSalto) {

            lost.ph_obj.anims.play("salto");
        }

        inSalto = true;
        return;
    }

    inSalto = false;

    // CORSA

    if (velocita > VEL_CAMMINATA) {

        lost.ph_obj.anims.play("corsa", true);

    // CAMMINATA

    } else if (velocita > 0) {

        lost.ph_obj.anims.play("camminata", true);

    // FERMO

    } else {

        lost.ph_obj.anims.stop();

        lost.ph_obj.setTexture(img_camminata.id, 0);
    }
}

// EFFETTO MAPPA ALTERATA

function altera_mappa(s) {

    if (timer_mappa) {
        timer_mappa.remove(false);
    }

    timer_mappa = s.time.delayedCall(5000, function () {

        s.tweens.add({

            targets: [
                bosco_alterato1.ph_obj,
                bosco_alterato2.ph_obj
            ],

            alpha: 0,
            duration: 500

        });

        timer_mappa = null;
    });
}


// MODALITÀ SNIFF

function annusa(s) {

    if (PP.interactive.kb.is_key_just_down(s,
        PP.key_codes.E) && !sniff) {

        sniff = true;
        
// Ferma Lost

PP.physics.set_velocity_x(lost, 0);

// Avvia animazione della sniffata

lost.ph_obj.anims.play("sniffata");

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
                bosco_alterato1.ph_obj.setAlpha(fotogramma / 16);
                bosco_alterato2.ph_obj.setAlpha(fotogramma / 16);

                unguento.ph_obj.setTexture(
                    img_unguento[fotogramma].id
                );

                if (fotogramma === 16) {
                unguento.ph_obj.setVisible(false);
                altera_mappa(s);
                sniff = false;
                animazione_unguento = null;
            }
            }
        });
    }
}

// SALVATAGGIO CHECKPOINT

function salva(s) {

    let distanza1 = Math.abs(
        lost.ph_obj.x - X_CHECKPOINT
    );

    let distanza2 = Math.abs(
        lost.ph_obj.x - X_CHECKPOINT2
    );

    if (inSalvataggio) return;

    if (!PP.interactive.kb.is_key_just_down(
        s, PP.key_codes.R)) return;

    let checkpoint;
    let numero;

    if (!salvato && distanza1 < 100) {

        checkpoint = idrante;
        numero = 1;

    } else if (!salvato2 && distanza2 < 100) {

        checkpoint = idrante2;
        numero = 2;

    } else {
        return;
    }

    inSalvataggio = true;

    PP.physics.set_velocity_x(lost, 0);

    lost.ph_obj.once(
        "animationcomplete-pipi",
        function () {

            if (numero === 1) {
                salvato = true;
            } else {
                salvato2 = true;
            }

            inSalvataggio = false;
        }
    );

    lost.ph_obj.anims.play("pipi");

    s.time.delayedCall(500, function () {

        anima_save(s, checkpoint);

    });
}


// ISTRUZIONI PROGRESSIVE

function istruzioni() {

    let x = lost.ph_obj.x;

      if (x >= X_CHECKPOINT2 - 250) {

        if (inSalvataggio) {

            testo.setText("SALVATAGGIO...");

        } else if (salvato2) {

            testo.setText("CHECKPOINT SALVATO");

        } else {

            testo.setText("CHECKPOINT\nPremi R");
        }

    } else if (x >= 2560) {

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

    } else if (inSalvataggio) {

    testo.setText(
        "SALVATAGGIO..."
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

// PER ANIMARE IDRANTE 
function anima_save(s, checkpoint) {

    let frame = 0;

    s.time.addEvent({

        delay: 31.25,
        repeat: 15,

        callback: function () {

            checkpoint.ph_obj.setTexture(
                img_save[frame].id
            );

            checkpoint.ph_obj.setDisplaySize(60, 102);

            frame++;
        }
    });
}

// AGGIORNAMENTO DEL GIOCO

function update(s) {

    // Azioni speciali

    if (!sniff && !inSalvataggio &&
        PP.physics.is_on_ground(lost)) {

        salva(s);

        if (!inSalvataggio) {

            annusa(s);
        }
    }

    // Movimento normale

    if (!sniff && !inSalvataggio) {

        muovi(s);
        salta(s);
        anima();
    }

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

PP.scenes.add("game",
    preload, create, update, destroy);

