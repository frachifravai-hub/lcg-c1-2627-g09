const LARGHEZZA = 1280;
const ALTEZZA = 720;

const config = {

    canvas_width: LARGHEZZA,
    canvas_height: ALTEZZA,
    canvas_id: "game-container",
    background_color: "0x000000",
    gravity_value: 1250,
    pixel_art: true,
    debug_mode: false

}

PP.game.create(config);
