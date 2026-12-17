/// =====================================
// 1. CONFIGURACIÓN DEL CANVAS Y AUDIO REACTIVO
// =====================================
const canvas = document.getElementById("miCanvas");
const ctx = canvas.getContext("2d");

const audioElement = document.getElementById("audioPisco");
const btnAudio = document.getElementById("btnAudio");
const estadoAudio = document.getElementById("estadoAudio");
const barraGraves = document.getElementById("barraGraves");
const barraMedios = document.getElementById("barraMedios");
const barraAgudos = document.getElementById("barraAgudos");

let mouseX = -200;
let mouseY = -200;
let tiempo = 0;

let audioCtx = null;
let analyser = null;
let datosFrecuencia = null;
let fuenteCreada = false;

const frecuencia = {
    graves: 0,
    medios: 0,
    agudos: 0
};

function configurarAnalizadorAudio() {
    if (fuenteCreada) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;

    const source = audioCtx.createMediaElementSource(audioElement);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    datosFrecuencia = new Uint8Array(analyser.frequencyBinCount);
    fuenteCreada = true;
}

async function alternarReproduccionAudio() {
    configurarAnalizadorAudio();

    if (audioCtx.state === "suspended") {
        await audioCtx.resume();
    }

    if (audioElement.paused) {
        try {
            await audioElement.play();
            btnAudio.textContent = "⏸ Pausar audio";
            estadoAudio.textContent = "Reproduciendo ambiente-pisco.mp3";
        } catch (err) {
            estadoAudio.textContent = "No se pudo cargar el audio (revisa la ruta o el servidor local)";
        }
    } else {
        audioElement.pause();
        btnAudio.textContent = "▶ Reproducir audio";
        estadoAudio.textContent = "Audio en pausa";
    }
}

btnAudio.addEventListener("click", alternarReproduccionAudio);

audioElement.addEventListener("error", function () {
    estadoAudio.textContent = "Archivo no encontrado en ambiente-pisco.mp3";
});

function promedioRango(array, inicio, fin) {
    let suma = 0;
    const limite = Math.min(fin, array.length);
    for (let i = inicio; i < limite; i++) {
        suma += array[i];
    }
    const cantidad = Math.max(1, limite - inicio);
    return (suma / cantidad) / 255;
}

function actualizarFrecuencias() {
    if (!analyser || !datosFrecuencia || audioElement.paused) {
        frecuencia.graves *= 0.9;
        frecuencia.medios *= 0.9;
        frecuencia.agudos *= 0.9;
    } else {
        analyser.getByteFrequencyData(datosFrecuencia);
        // Con fftSize = 256 hay 128 bins (cada bin ~172 Hz a 44.1 kHz)
        frecuencia.graves = promedioRango(datosFrecuencia, 0, 8);
        frecuencia.medios = promedioRango(datosFrecuencia, 8, 36);
        frecuencia.agudos = promedioRango(datosFrecuencia, 36, 96);
    }

    barraGraves.style.height = `${Math.max(4, Math.round(4 + frecuencia.graves * 14))}px`;
    barraMedios.style.height = `${Math.max(4, Math.round(4 + frecuencia.medios * 14))}px`;
    barraAgudos.style.height = `${Math.max(4, Math.round(4 + frecuencia.agudos * 14))}px`;
}

// =====================================
// 2. ARREGLOS DE ENTIDADES (FAUNA Y AMBIENTE)
// =====================================

const particulas = [];
for (let i = 0; i < 65; i++) {
    particulas.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radio: Math.random() * 2.2 + 0.6,
        velX: (Math.random() - 0.5) * 0.4,
        velY: Math.random() * 0.35 + 0.1,
        opacidad: Math.random() * 0.45 + 0.2
    });
}

const fauna = [
    {
        tipo: "odobenocetops",
        nombre: "Odobenocetops peruvianus (Cetáceo)",
        x: 210,
        y: 110,
        tamano: 68,
        velX: 1.05,
        velY: 0,
        color: "#736b60",
        estado: "nadando",
        cercaCursor: false,
        anguloOnda: 0
    },
    {
        tipo: "perezoso",
        nombre: "Thalassocnus yaucensis (Perezoso acuático)",
        x: 540,
        y: 268,
        tamano: 64,
        velX: -1.35,
        velY: 0,
        color: "#8c8780",
        estado: "nadando",
        cercaCursor: false,
        anguloOnda: 2
    },
    {
        tipo: "cardumen",
        nombre: "Cardumen de Sardinas (Sardinops)",
        x: 400,
        y: 175,
        tamano: 32,
        velX: 2.1,
        velY: 0,
        color: "#38bdf8",
        estado: "nadando",
        cercaCursor: false,
        anguloOnda: 4,
        variante: 0
    },
    {
        tipo: "cardumen",
        nombre: "Cardumen de Anchovetas del Mioceno",
        x: 640,
        y: 85,
        tamano: 26,
        velX: 2.35,
        velY: 0,
        color: "#60a5fa",
        estado: "nadando",
        cercaCursor: false,
        anguloOnda: 2.8,
        variante: 2
    }
];

const INTERVALO_DEPREDADOR = 60000;
const depredador = {
    especie: "megalodon",
    nombre: "Carcharocles megalodon (Depredador ápice)",
    activo: false,
    x: -240,
    y: 165,
    tamano: 155,
    velX: 1.5,
    direccion: 1,
    anguloOnda: 0,
    ultimoInicio: performance.now() - (INTERVALO_DEPREDADOR - 4000),
    cercaCursor: false
};

function activarSuperdepredador(ahora) {
    depredador.activo = true;
    depredador.ultimoInicio = ahora;
    depredador.direccion = depredador.direccion * -1;
    depredador.y = 145 + Math.random() * 55;

    if (depredador.especie === "megalodon") {
        depredador.nombre = "Carcharocles megalodon (Depredador ápice)";
        depredador.tamano = 155;
    } else {
        depredador.nombre = "Livyatan melvillei (Cachalote macroraptor)";
        depredador.tamano = 152;
    }

    if (depredador.direccion === 1) {
        depredador.x = -230;
        depredador.velX = 1.5;
    } else {
        depredador.x = canvas.width + 230;
        depredador.velX = -1.5;
    }
}

// =====================================
// 3. ACTUALIZAR EL MOVIMIENTO
// =====================================
function actualizar() {
    actualizarFrecuencias();

    tiempo += 0.03 + frecuencia.medios * 0.025;
    const ahora = performance.now();

    if (!depredador.activo && (ahora - depredador.ultimoInicio >= INTERVALO_DEPREDADOR)) {
        activarSuperdepredador(ahora);
    }

    if (depredador.activo) {
        depredador.x += depredador.velX * (1 + frecuencia.graves * 0.35);
        depredador.anguloOnda += 0.03 + frecuencia.graves * 0.03;
        depredador.y += Math.sin(depredador.anguloOnda) * (0.35 + frecuencia.graves * 0.9);

        const distCursorDep = Math.hypot(depredador.x - mouseX, depredador.y - mouseY);
        depredador.cercaCursor = distCursorDep < 155;

        if ((depredador.direccion === 1 && depredador.x > canvas.width + 250) ||
            (depredador.direccion === -1 && depredador.x < -250)) {
            depredador.activo = false;
            depredador.cercaCursor = false;
            depredador.ultimoInicio = ahora;
            depredador.especie = depredador.especie === "megalodon" ? "livyatan" : "megalodon";
        }
    }

    for (let i = 0; i < particulas.length; i++) {
        const p = particulas[i];
        p.x += p.velX;
        p.y += p.velY - frecuencia.graves * 0.35;
        p.velX *= 0.96;

        if (p.y > 355) {
            p.y = 0;
            p.x = Math.random() * canvas.width;
        }
        if (p.y < 0) {
            p.y = 350;
        }
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
    }

    for (let i = 0; i < fauna.length; i++) {
        const animal = fauna[i];

        const distX = animal.x - mouseX;
        const distY = animal.y - mouseY;
        const distancia = Math.sqrt(distX * distX + distY * distY);

        animal.cercaCursor = distancia < 110;

        let distDepX = 0;
        let distDepY = 0;
        let distDepredador = Infinity;
        if (depredador.activo) {
            distDepX = animal.x - depredador.x;
            distDepY = animal.y - depredador.y;
            distDepredador = Math.sqrt(distDepX * distDepX + distDepY * distDepY);
        }

        const radioEvasionDep = animal.tipo === "cardumen" ? 235 : 265;
        if (depredador.activo && distDepredador < radioEvasionDep && distDepredador > 0) {
            animal.estado = "evadiendo_depredador";
        } else if (animal.tipo === "cardumen" && distancia < 105 && distancia > 0) {
            animal.estado = "huyendo";
        } else {
            animal.estado = "nadando";
        }

        if (animal.estado === "evadiendo_depredador") {
            const fuerzaEvasion = animal.tipo === "cardumen" ? 4.8 : 3.2;
            const dirX = distDepX / distDepredador;
            const dirY = distDepY / distDepredador;
            animal.x += dirX * fuerzaEvasion;
            animal.y += dirY * fuerzaEvasion;
            if (Math.abs(dirX) > 0.12) {
                animal.velX = dirX > 0 ? Math.abs(animal.velX) : -Math.abs(animal.velX);
            }
        } else if (animal.estado === "huyendo") {
            const fuerzaHuida = 4.2;
            const dirX = distX / distancia;
            const dirY = distY / distancia;
            animal.x += dirX * fuerzaHuida;
            animal.y += dirY * fuerzaHuida;
            if (Math.abs(dirX) > 0.15) {
                animal.velX = dirX > 0 ? Math.abs(animal.velX) : -Math.abs(animal.velX);
            }
        } else {
            const impulsoMedio = 1 + frecuencia.medios * 0.35;
            animal.x += animal.velX * impulsoMedio;
            animal.anguloOnda += 0.045 + frecuencia.agudos * 0.04;
            animal.y += Math.sin(animal.anguloOnda) * (0.45 + frecuencia.medios * 0.7);
        }

        const margenX = animal.tamano * 0.9;
        if (animal.x + margenX > canvas.width || animal.x - margenX < 0) {
            animal.velX *= -1;
            animal.x = Math.max(margenX, Math.min(canvas.width - margenX, animal.x));
        }

        const limiteInferior = animal.tipo === "perezoso" ? 318 : 310;
        animal.y = Math.max(45, Math.min(limiteInferior, animal.y));
    }
}

// =====================================
// 4. FUNCIONES DE DIBUJO
// =====================================
function dibujarEtiqueta(texto, posX, posY) {
    ctx.save();
    ctx.font = "bold 12px Arial, sans-serif";
    const textoAncho = ctx.measureText(texto).width;
    const etiquetaX = Math.max(10, Math.min(canvas.width - textoAncho - 20, posX - textoAncho / 2));
    const etiquetaY = Math.max(24, posY);

    ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
    ctx.beginPath();
    ctx.roundRect(etiquetaX - 8, etiquetaY - 14, textoAncho + 16, 20, 6);
    ctx.fill();

    ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#fef08a";
    ctx.fillText(texto, etiquetaX, etiquetaY);
    ctx.restore();
}

function dibujarOdobenocetops(animal) {
    const s = animal.tamano / 65;
    const amplitudAudio = 1 + frecuencia.medios * 0.7;
    const aleteoCola = Math.sin(tiempo * 2.5 + animal.anguloOnda) * 4 * s * amplitudAudio;
    const aleteoPectoral = Math.sin(tiempo * 2.5 + animal.anguloOnda - 0.8) * 0.12 * amplitudAudio;

    ctx.save();
    ctx.scale(s, s);

    ctx.fillStyle = "#524c44";
    ctx.strokeStyle = "#26231f";
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(-52, -4 + aleteoCola * 0.8);
    ctx.quadraticCurveTo(-62, -16 + aleteoCola, -50, -18 + aleteoCola);
    ctx.quadraticCurveTo(-44, -12 + aleteoCola * 0.9, -46, -4 + aleteoCola * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-48, -2 + aleteoCola * 0.7);
    ctx.quadraticCurveTo(-68, 2 + aleteoCola * 1.1, -78, 8 + aleteoCola * 1.2);
    ctx.quadraticCurveTo(-62, 11 + aleteoCola, -46, 3 + aleteoCola * 0.6);
    ctx.closePath();
    ctx.fillStyle = "#635c52";
    ctx.fill();
    ctx.stroke();

    const gradCuerpo = ctx.createLinearGradient(0, -18, 0, 20);
    gradCuerpo.addColorStop(0, "#4f4941");
    gradCuerpo.addColorStop(0.55, "#7d7468");
    gradCuerpo.addColorStop(1, "#b8b0a4");

    ctx.beginPath();
    ctx.moveTo(46, -12);
    ctx.bezierCurveTo(32, -14, 15, -15, 4, -16);
    ctx.quadraticCurveTo(0, -21, -4, -16);
    ctx.bezierCurveTo(-20, -14, -36, -10, -50, -3 + aleteoCola * 0.6);
    ctx.lineTo(-48, 3 + aleteoCola * 0.6);
    ctx.bezierCurveTo(-30, 14, -8, 19, 16, 15);
    ctx.bezierCurveTo(30, 13, 40, 10, 47, 8);
    ctx.bezierCurveTo(54, 9, 60, 5, 62, 1);
    ctx.bezierCurveTo(63, -3, 57, -5, 54, -9);
    ctx.quadraticCurveTo(52, -13, 46, -12);
    ctx.closePath();

    ctx.fillStyle = gradCuerpo;
    ctx.fill();
    ctx.strokeStyle = "#292520";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = "rgba(58, 52, 45, 0.32)";
    const motas = [
        { mx: 18, my: -4, mr: 1.6 }, { mx: 11, my: -6, mr: 2.0 },
        { mx: 5, my: -3, mr: 1.5 },  { mx: -2, my: -7, mr: 1.8 },
        { mx: -9, my: -4, mr: 1.7 }, { mx: -16, my: -5, mr: 1.5 },
        { mx: 14, my: 0, mr: 1.4 },  { mx: 2, my: -1, mr: 1.6 },
        { mx: -6, my: 0, mr: 1.5 },  { mx: -14, my: -1, mr: 1.3 }
    ];
    for (let m = 0; m < motas.length; m++) {
        ctx.beginPath();
        ctx.arc(motas[m].mx, motas[m].my, motas[m].mr, 0, Math.PI * 2);
        ctx.fill();
    }

    const gradColmillo = ctx.createLinearGradient(50, 5, 5, 29);
    gradColmillo.addColorStop(0, "#d6d3cd");
    gradColmillo.addColorStop(0.5, "#f5f5f4");
    gradColmillo.addColorStop(1, "#a8a29e");

    ctx.beginPath();
    ctx.moveTo(49, 5);
    ctx.lineTo(5, 29);
    ctx.lineTo(51, 8.5);
    ctx.closePath();
    ctx.fillStyle = gradColmillo;
    ctx.fill();
    ctx.strokeStyle = "#44403c";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(51, 5, 5.5, 4.2, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = "#7a7165";
    ctx.fill();
    ctx.strokeStyle = "#292520";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.save();
    ctx.translate(16, 8);
    ctx.rotate(aleteoPectoral);
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.bezierCurveTo(6, 4, 4, 15, -6, 17);
    ctx.bezierCurveTo(-11, 17, -11, 8, -7, 0);
    ctx.closePath();
    ctx.fillStyle = "#686055";
    ctx.fill();
    ctx.strokeStyle = "#292520";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(47, -3.5, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#1c1917";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(47.6, -4.1, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = "#e7e5e4";
    ctx.fill();

    ctx.restore();
}

function dibujarThalassocnus(animal) {
    const s = animal.tamano / 60;
    const amplitudAudio = 1 + frecuencia.medios * 0.65;
    const brazadaDelantera = Math.sin(tiempo * 2.8 + animal.anguloOnda) * 0.16 * amplitudAudio;
    const brazadaTrasera = Math.sin(tiempo * 2.8 + animal.anguloOnda + Math.PI) * 0.14 * amplitudAudio;
    const ondaCola = Math.sin(tiempo * 2.8 + animal.anguloOnda - 0.6) * 3.5 * amplitudAudio;

    ctx.save();
    ctx.scale(s, s);

    ctx.save();
    ctx.translate(22, 4);
    ctx.rotate(-brazadaDelantera * 0.8);
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(5, 16);
    ctx.lineTo(12, 16);
    ctx.lineTo(6, -2);
    ctx.closePath();
    ctx.fillStyle = "#6b665f";
    ctx.fill();
    ctx.strokeStyle = "#272522";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 1.4;
    for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.moveTo(6 + g * 2.5, 16);
        ctx.quadraticCurveTo(5 + g * 2.5, 20, 2 + g * 2.2, 21);
        ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(-24, -12);
    ctx.bezierCurveTo(-40, -10, -56, -7 + ondaCola * 0.6, -70, -5 + ondaCola);
    ctx.quadraticCurveTo(-56, 0 + ondaCola * 0.7, -26, 2);
    ctx.closePath();
    ctx.fillStyle = "#87827b";
    ctx.fill();
    ctx.strokeStyle = "#272522";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.save();
    ctx.translate(-22, 2);
    ctx.rotate(brazadaTrasera);
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.bezierCurveTo(-18, -2, -30, 5, -42, 7);
    ctx.lineTo(-45, 12);
    ctx.lineTo(-39, 13);
    ctx.bezierCurveTo(-26, 12, -14, 9, 2, 5);
    ctx.closePath();
    ctx.fillStyle = "#827d76";
    ctx.fill();
    ctx.strokeStyle = "#272522";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.moveTo(-43, 8 + g * 1.8);
        ctx.quadraticCurveTo(-47, 5 + g * 1.8, -46, 2 + g * 1.5);
        ctx.stroke();
    }
    ctx.restore();

    const gradPerezoso = ctx.createLinearGradient(0, -16, 0, 14);
    gradPerezoso.addColorStop(0, "#757069");
    gradPerezoso.addColorStop(0.6, "#918c84");
    gradPerezoso.addColorStop(1, "#a8a299");

    ctx.beginPath();
    ctx.moveTo(-24, -12);
    ctx.bezierCurveTo(-12, -16, 8, -16, 26, -12);
    ctx.bezierCurveTo(36, -10, 44, -7, 50, -5);
    ctx.quadraticCurveTo(56, -4, 58, 0);
    ctx.quadraticCurveTo(58, 4, 52, 4);
    ctx.lineTo(44, 4);
    ctx.quadraticCurveTo(38, 2, 32, 3);
    ctx.bezierCurveTo(18, 9, -4, 12, -14, 9);
    ctx.quadraticCurveTo(-20, 6, -26, 2);
    ctx.closePath();

    ctx.fillStyle = gradPerezoso;
    ctx.fill();
    ctx.strokeStyle = "#272522";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.strokeStyle = "rgba(68, 64, 60, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.quadraticCurveTo(-8, -7, 0, -11);
    ctx.quadraticCurveTo(8, -14, 16, -9);
    ctx.stroke();

    ctx.save();
    ctx.translate(26, 1);
    ctx.rotate(brazadaDelantera);

    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.bezierCurveTo(4, 3, 14, 8, 22, 11);
    ctx.lineTo(25, 16);
    ctx.lineTo(18, 17);
    ctx.bezierCurveTo(10, 13, 0, 9, -7, 4);
    ctx.closePath();

    ctx.fillStyle = "#918c84";
    ctx.fill();
    ctx.strokeStyle = "#272522";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 1.6;
    const garrasFrontales = [
        { gx: 24, gy: 12, cx: 28, cy: 14, ex: 26, ey: 18 },
        { gx: 24, gy: 14, cx: 27, cy: 17, ex: 23, ey: 20 },
        { gx: 22, gy: 16, cx: 23, cy: 19, ex: 19, ey: 21 },
        { gx: 19, gy: 16, cx: 19, cy: 19, ex: 15, ey: 20 }
    ];
    for (let g = 0; g < garrasFrontales.length; g++) {
        const gf = garrasFrontales[g];
        ctx.beginPath();
        ctx.moveTo(gf.gx, gf.gy);
        ctx.quadraticCurveTo(gf.cx, gf.cy, gf.ex, gf.ey);
        ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(49, -2.5, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#1c1917";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(57, 1.5);
    ctx.lineTo(50, 2);
    ctx.strokeStyle = "#272522";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
}

function dibujarSardina(escala, coleo, huyendo, colorBase) {
    ctx.save();
    ctx.scale(escala, escala);

    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(-18, -5.5 + coleo * 0.5);
    ctx.lineTo(-15, 0 + coleo * 0.3);
    ctx.lineTo(-18, 5.5 + coleo * 0.5);
    ctx.closePath();
    ctx.fillStyle = huyendo ? "#f59e0b" : "#94a3b8";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-1, -3.2);
    ctx.lineTo(-3.5, -7);
    ctx.lineTo(-5.5, -3);
    ctx.closePath();
    ctx.fillStyle = huyendo ? "#fbbf24" : "#64748b";
    ctx.fill();

    const gradPez = ctx.createLinearGradient(0, -4, 0, 4);
    if (huyendo) {
        gradPez.addColorStop(0, "#d97706");
        gradPez.addColorStop(0.5, "#fbbf24");
        gradPez.addColorStop(1, "#fef08a");
    } else {
        gradPez.addColorStop(0, "#1e3a8a");
        gradPez.addColorStop(0.45, colorBase);
        gradPez.addColorStop(1, "#f1f5f9");
    }

    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.bezierCurveTo(7, -4.2, -4, -4.2, -12, -1.2);
    ctx.lineTo(-12, 1.2);
    ctx.bezierCurveTo(-4, 4.2, 7, 4.2, 13, 0);
    ctx.closePath();
    ctx.fillStyle = gradPez;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(7, -2.2);
    ctx.quadraticCurveTo(5.5, 0, 7, 2.2);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(5, 2.2);
    ctx.lineTo(1, 5.2);
    ctx.lineTo(2.5, 2.5);
    ctx.closePath();
    ctx.fillStyle = "rgba(226, 232, 240, 0.75)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(9.8, -0.6, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, -0.6, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = "#090d16";
    ctx.fill();

    ctx.restore();
}

function dibujarMegalodon(tiburon) {
    const s = (tiburon.tamano / 135) * (1 + frecuencia.graves * 0.08);
    const coleo = Math.sin(tiempo * 2.2 + tiburon.anguloOnda) * (7 + frecuencia.graves * 6);
    const oscPectoral = Math.sin(tiempo * 2.2 + tiburon.anguloOnda - 0.7) * 0.06;

    ctx.save();
    ctx.scale(s, s);

    ctx.fillStyle = "#4b4f54";
    ctx.strokeStyle = "#1f2226";
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    ctx.moveTo(-64, -14);
    ctx.lineTo(-71, -21);
    ctx.lineTo(-75, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-24, 17);
    ctx.quadraticCurveTo(-36, 30, -45, 31);
    ctx.quadraticCurveTo(-42, 22, -36, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-66, 11);
    ctx.lineTo(-73, 17);
    ctx.lineTo(-77, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-102, -6 + coleo * 0.6);
    ctx.quadraticCurveTo(-124, -28 + coleo * 0.9, -142, -46 + coleo);
    ctx.quadraticCurveTo(-147, -45 + coleo, -141, -35 + coleo * 0.95);
    ctx.lineTo(-136, -33 + coleo * 0.9);
    ctx.quadraticCurveTo(-126, -16 + coleo * 0.75, -120, 0 + coleo * 0.65);
    ctx.quadraticCurveTo(-127, 20 + coleo * 0.85, -136, 36 + coleo);
    ctx.quadraticCurveTo(-122, 26 + coleo * 0.75, -102, 7 + coleo * 0.55);
    ctx.closePath();

    const gradCola = ctx.createLinearGradient(-102, 0, -145, 0);
    gradCola.addColorStop(0, "#55595e");
    gradCola.addColorStop(1, "#373a3e");
    ctx.fillStyle = gradCola;
    ctx.fill();
    ctx.stroke();

    const gradCuerpo = ctx.createLinearGradient(0, -34, 0, 26);
    gradCuerpo.addColorStop(0, "#43474c");
    gradCuerpo.addColorStop(0.55, "#686c71");
    gradCuerpo.addColorStop(0.82, "#8e9297");
    gradCuerpo.addColorStop(1, "#c5c8cc");

    ctx.beginPath();
    ctx.moveTo(132, -8);
    ctx.bezierCurveTo(108, -14, 72, -23, 36, -25);
    ctx.quadraticCurveTo(22, -44, 11, -55);
    ctx.quadraticCurveTo(6, -55, 8, -40);
    ctx.quadraticCurveTo(9, -29, 7, -23);
    ctx.bezierCurveTo(-24, -22, -68, -14, -104, -6 + coleo * 0.55);
    ctx.lineTo(-104, 7 + coleo * 0.55);
    ctx.bezierCurveTo(-68, 12, -26, 22, 24, 22);
    ctx.bezierCurveTo(62, 22, 92, 16, 112, 8);
    ctx.lineTo(100, 1);
    ctx.lineTo(128, -3);
    ctx.quadraticCurveTo(134, -5, 132, -8);
    ctx.closePath();

    ctx.fillStyle = gradCuerpo;
    ctx.fill();
    ctx.strokeStyle = "#1c1e21";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    for (let d = 0; d < 6; d++) {
        const dx = 104 + d * 3.8;
        const dySup = -0.3 - d * 0.55;
        ctx.beginPath();
        ctx.moveTo(dx, dySup);
        ctx.lineTo(dx + 1.4, dySup + 2.6);
        ctx.lineTo(dx + 2.8, dySup - 0.3);
        ctx.closePath();
        ctx.fill();

        const dyInf = 1.6 + d * 0.85;
        ctx.beginPath();
        ctx.moveTo(dx - 2, dyInf);
        ctx.lineTo(dx - 0.7, dyInf - 2.3);
        ctx.lineTo(dx + 0.6, dyInf + 0.3);
        ctx.closePath();
        ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(-68, 1);
    ctx.lineTo(-112, 1 + coleo * 0.5);
    ctx.strokeStyle = "rgba(30, 32, 36, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = "#23262a";
    ctx.lineWidth = 1.6;
    for (let b = 0; b < 5; b++) {
        const bx = 84 - b * 4.6;
        ctx.beginPath();
        ctx.moveTo(bx, -11);
        ctx.quadraticCurveTo(bx - 2.2, 1, bx, 13);
        ctx.stroke();
    }

    ctx.save();
    ctx.translate(46, 11);
    ctx.rotate(oscPectoral);
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.bezierCurveTo(6, 16, -2, 36, -12, 54);
    ctx.quadraticCurveTo(-18, 56, -20, 48);
    ctx.bezierCurveTo(-18, 30, -14, 14, -12, 0);
    ctx.closePath();

    const gradPec = ctx.createLinearGradient(0, 0, -14, 54);
    gradPec.addColorStop(0, "#5e6267");
    gradPec.addColorStop(1, "#393c40");
    ctx.fillStyle = gradPec;
    ctx.fill();
    ctx.strokeStyle = "#1c1e21";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(114, -8.5, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = "#0f1114";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(114.6, -9.1, 0.65, 0, Math.PI * 2);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(125, -5.5, 1.5, 0.7, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = "#1e2024";
    ctx.fill();

    ctx.restore();
}

function dibujarLivyatan(cetaceo) {
    const s = (cetaceo.tamano / 135) * (1 + frecuencia.graves * 0.08);
    const aleteoCola = Math.sin(tiempo * 2.1 + cetaceo.anguloOnda) * (6.5 + frecuencia.graves * 5.5);
    const oscPectoral = Math.sin(tiempo * 2.1 + cetaceo.anguloOnda - 0.7) * 0.08;

    ctx.save();
    ctx.scale(s, s);

    ctx.beginPath();
    ctx.moveTo(48, 22);
    ctx.quadraticCurveTo(32, 35, 22, 32);
    ctx.quadraticCurveTo(26, 23, 38, 20);
    ctx.closePath();
    ctx.fillStyle = "#3f4246";
    ctx.fill();
    ctx.strokeStyle = "#1e2024";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#525357";
    ctx.strokeStyle = "#1f2124";
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    ctx.moveTo(-104, -5 + aleteoCola * 0.75);
    ctx.quadraticCurveTo(-124, -18 + aleteoCola * 1.1, -142, -14 + aleteoCola * 1.2);
    ctx.quadraticCurveTo(-128, -6 + aleteoCola * 0.9, -106, -1 + aleteoCola * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-104, -2 + aleteoCola * 0.65);
    ctx.quadraticCurveTo(-114, 14 + aleteoCola * 1.1, -106, 22 + aleteoCola * 1.2);
    ctx.quadraticCurveTo(-96, 12 + aleteoCola * 0.85, -98, 3 + aleteoCola * 0.6);
    ctx.closePath();
    ctx.fillStyle = "#414347";
    ctx.fill();
    ctx.stroke();

    const gradCuerpo = ctx.createLinearGradient(0, -32, 0, 28);
    gradCuerpo.addColorStop(0, "#595855");
    gradCuerpo.addColorStop(0.55, "#747370");
    gradCuerpo.addColorStop(0.76, "#b4b6b8");
    gradCuerpo.addColorStop(1, "#4c5156");

    ctx.beginPath();
    ctx.moveTo(126, -13);
    ctx.bezierCurveTo(104, -20, 62, -25, 16, -26);
    ctx.quadraticCurveTo(2, -41, -7, -45);
    ctx.quadraticCurveTo(-11, -45, -10, -34);
    ctx.quadraticCurveTo(-9, -27, -12, -24);
    ctx.bezierCurveTo(-44, -23, -76, -16, -106, -5 + aleteoCola * 0.6);
    ctx.lineTo(-102, 5 + aleteoCola * 0.6);
    ctx.bezierCurveTo(-68, 16, -24, 28, 34, 25);
    ctx.bezierCurveTo(76, 23, 108, 18, 124, 12);
    ctx.quadraticCurveTo(129, 9, 125, 5);
    ctx.bezierCurveTo(132, 3, 133, -9, 126, -13);
    ctx.closePath();

    ctx.fillStyle = gradCuerpo;
    ctx.fill();
    ctx.strokeStyle = "#222426";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "rgba(218, 222, 226, 0.58)";
    ctx.beginPath();
    ctx.moveTo(92, -8);
    ctx.quadraticCurveTo(80, -10, 76, 4);
    ctx.quadraticCurveTo(76, 15, 88, 14);
    ctx.quadraticCurveTo(96, 6, 92, -8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-48, 14);
    ctx.bezierCurveTo(-56, -4, -46, -14, -40, -6);
    ctx.bezierCurveTo(-34, 2, -28, 10, -34, 15);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(125, 5);
    ctx.quadraticCurveTo(106, 7, 88, 4);
    ctx.strokeStyle = "#1d1f21";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "#f1f5f9";
    for (let d = 0; d < 5; d++) {
        const dx = 102 + d * 4.4;
        ctx.beginPath();
        ctx.moveTo(dx, 5.4);
        ctx.lineTo(dx + 1.5, 3.2);
        ctx.lineTo(dx + 3, 5.2);
        ctx.closePath();
        ctx.fill();
    }

    ctx.strokeStyle = "rgba(226, 232, 240, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(35, -16);
    ctx.lineTo(31, -8);
    ctx.moveTo(18, -19);
    ctx.lineTo(15, -11);
    ctx.moveTo(-22, -16);
    ctx.lineTo(-26, -7);
    ctx.stroke();

    ctx.save();
    ctx.translate(56, 10);
    ctx.rotate(oscPectoral);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(10, 0, 12, 13, 0, 16);
    ctx.bezierCurveTo(-12, 17, -16, 8, -10, -2);
    ctx.closePath();

    const gradPec = ctx.createLinearGradient(0, -4, 0, 16);
    gradPec.addColorStop(0, "#66676b");
    gradPec.addColorStop(1, "#45474b");
    ctx.fillStyle = gradPec;
    ctx.fill();
    ctx.strokeStyle = "#1f2124";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(98, -2.5, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = "#141618";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(98.6, -3.1, 0.65, 0, Math.PI * 2);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();

    ctx.restore();
}

function dibujarFondoMarino() {
    ctx.beginPath();
    ctx.moveTo(0, 345);
    ctx.quadraticCurveTo(200, 325, 420, 342);
    ctx.quadraticCurveTo(620, 358, 800, 336);
    ctx.lineTo(800, 400);
    ctx.lineTo(0, 400);
    ctx.closePath();
    ctx.fillStyle = "#1e293b";
    ctx.fill();

    const gradArena = ctx.createLinearGradient(0, 348, 0, 400);
    gradArena.addColorStop(0, "#785a3c");
    gradArena.addColorStop(1, "#453220");
    ctx.beginPath();
    ctx.moveTo(0, 358);
    ctx.quadraticCurveTo(220, 344, 450, 360);
    ctx.quadraticCurveTo(650, 372, 800, 352);
    ctx.lineTo(800, 400);
    ctx.lineTo(0, 400);
    ctx.closePath();
    ctx.fillStyle = gradArena;
    ctx.fill();

    const rocas = [
        { x: 95, y: 362, rx: 48, ry: 22, color: "#334155" },
        { x: 340, y: 368, rx: 62, ry: 26, color: "#1e293b" },
        { x: 640, y: 364, rx: 55, ry: 24, color: "#334155" },
        { x: 730, y: 372, rx: 38, ry: 18, color: "#475569" }
    ];
    for (let i = 0; i < rocas.length; i++) {
        const r = rocas[i];
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, Math.PI, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.fill();
    }

    const algas = [
        { x: 60, y: 362, altura: 68, color: "#15803d", fase: 0 },
        { x: 74, y: 365, altura: 52, color: "#16a34a", fase: 1.2 },
        { x: 310, y: 368, altura: 75, color: "#15803d", fase: 2.1 },
        { x: 325, y: 370, altura: 58, color: "#22c55e", fase: 0.7 },
        { x: 615, y: 366, altura: 72, color: "#15803d", fase: 1.8 },
        { x: 755, y: 364, altura: 60, color: "#16a34a", fase: 2.9 }
    ];
    for (let i = 0; i < algas.length; i++) {
        const a = algas[i];
        const vaiven = Math.sin(tiempo * 2 + a.fase) * (12 + frecuencia.graves * 16);
        const alturaReactiva = a.altura + frecuencia.medios * 10;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(a.x + vaiven * 0.5, a.y - alturaReactiva * 0.5, a.x + vaiven, a.y - alturaReactiva);
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.stroke();
    }

    const invertebrados = [
        { tipo: "erizo", nombre: "Erizo de mar (Equinoideo)", x: 145, y: 365 },
        { tipo: "estrella", nombre: "Estrella de mar (Asteroideo)", x: 255, y: 372 },
        { tipo: "almeja", nombre: "Almeja fósil (Bivalvo)", x: 430, y: 370 },
        { tipo: "erizo", nombre: "Erizo de mar (Equinoideo)", x: 535, y: 368 },
        { tipo: "estrella", nombre: "Estrella de mar (Asteroideo)", x: 685, y: 374 }
    ];

    for (let i = 0; i < invertebrados.length; i++) {
        const inv = invertebrados[i];
        const dx = inv.x - mouseX;
        const dy = inv.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const cerca = dist < 45;

        if (inv.tipo === "erizo") {
            ctx.save();
            ctx.translate(inv.x, inv.y);
            ctx.strokeStyle = "#581c87";
            ctx.lineWidth = 1.5;
            for (let p = 0; p < 12; p++) {
                const ang = (Math.PI / 11) * p + Math.PI;
                const largo = (cerca ? 16 : 12) + frecuencia.agudos * 5;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(ang) * largo, Math.sin(ang) * largo);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(0, 0, 7, Math.PI, Math.PI * 2);
            ctx.fillStyle = "#3b0764";
            ctx.fill();
            ctx.restore();
        } else if (inv.tipo === "estrella") {
            ctx.save();
            ctx.translate(inv.x, inv.y);
            ctx.beginPath();
            for (let p = 0; p < 10; p++) {
                const r = p % 2 === 0 ? 11 : 4.5;
                const ang = (Math.PI / 5) * p - Math.PI / 2;
                if (p === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r * 0.65);
                else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r * 0.65);
            }
            ctx.closePath();
            ctx.fillStyle = "#ea580c";
            ctx.fill();
            ctx.restore();
        } else if (inv.tipo === "almeja") {
            ctx.save();
            ctx.translate(inv.x, inv.y);
            ctx.beginPath();
            ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI);
            ctx.fillStyle = "#cbd5e1";
            ctx.fill();
            ctx.save();
            ctx.rotate(cerca ? 0 : -0.35);
            ctx.beginPath();
            ctx.ellipse(0, 0, 11, 5, 0, Math.PI, Math.PI * 2);
            ctx.fillStyle = "#94a3b8";
            ctx.fill();
            ctx.restore();
            ctx.restore();
        }

        if (cerca) {
            dibujarEtiqueta(inv.nombre, inv.x, inv.y - 22);
        }
    }
}

function dibujar() {
    dibujarFondoMarino();

    for (let i = 0; i < particulas.length; i++) {
        const p = particulas[i];
        const radioReactivo = p.radio + frecuencia.agudos * 2.2;
        const opacidadReactiva = Math.min(1, p.opacidad + frecuencia.agudos * 0.35);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radioReactivo, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 242, 254, ${opacidadReactiva})`;
        ctx.fill();
    }

    for (let i = 0; i < fauna.length; i++) {
        const animal = fauna[i];

        ctx.save();
        ctx.translate(animal.x, animal.y);

        if (animal.velX < 0) {
            ctx.scale(-1, 1);
        }

        if (animal.tipo === "cardumen") {
            const formaciones = [
                [
                    { dx: 16, dy: 0, escala: 1.05 },
                    { dx: 2, dy: -11, escala: 0.92 },
                    { dx: 0, dy: 11, escala: 0.92 },
                    { dx: -13, dy: -4, escala: 0.88 },
                    { dx: -15, dy: 6, escala: 0.85 },
                    { dx: -27, dy: -11, escala: 0.78 },
                    { dx: -28, dy: 2, escala: 0.80 }
                ],
                [
                    { dx: 18, dy: -3, escala: 1.0 },
                    { dx: 5, dy: 8, escala: 0.95 },
                    { dx: -2, dy: -12, escala: 0.88 },
                    { dx: -12, dy: 0, escala: 0.90 },
                    { dx: -22, dy: 11, escala: 0.82 },
                    { dx: -25, dy: -7, escala: 0.80 }
                ],
                [
                    { dx: 14, dy: 2, escala: 0.95 },
                    { dx: 1, dy: -8, escala: 0.90 },
                    { dx: -3, dy: 10, escala: 0.86 },
                    { dx: -14, dy: -2, escala: 0.85 },
                    { dx: -18, dy: -13, escala: 0.76 },
                    { dx: -24, dy: 6, escala: 0.78 }
                ]
            ];

            const grupo = formaciones[animal.variante % formaciones.length];
            const estaHuyendo = animal.estado === "huyendo";
            const velocidadColeo = (estaHuyendo ? 9 : 4.5) + frecuencia.agudos * 4;

            for (let k = 0; k < grupo.length; k++) {
                const pez = grupo[k];
                const coleo = Math.sin(tiempo * velocidadColeo + k * 0.9 + animal.anguloOnda) * (2.2 + frecuencia.agudos * 1.8);

                ctx.save();
                ctx.translate(pez.dx, pez.dy + coleo * 0.35);
                dibujarSardina(pez.escala, coleo, estaHuyendo, animal.color);
                ctx.restore();
            }
        } else if (animal.tipo === "odobenocetops") {
            dibujarOdobenocetops(animal);
        } else if (animal.tipo === "perezoso") {
            dibujarThalassocnus(animal);
        }

        ctx.restore();

        if (animal.cercaCursor) {
            const textoEtiqueta = (animal.estado === "huyendo" || animal.estado === "evadiendo_depredador")
                ? `${animal.nombre} (¡Evitando peligro!)`
                : animal.nombre;
            dibujarEtiqueta(textoEtiqueta, animal.x, animal.y - animal.tamano * 0.55 - 12);
        }
    }

    if (depredador.activo) {
        ctx.save();
        ctx.translate(depredador.x, depredador.y);
        if (depredador.velX < 0) {
            ctx.scale(-1, 1);
        }
        if (depredador.especie === "megalodon") {
            dibujarMegalodon(depredador);
        } else {
            dibujarLivyatan(depredador);
        }
        ctx.restore();

        if (depredador.cercaCursor) {
            dibujarEtiqueta(depredador.nombre, depredador.x, depredador.y - 68);
        }
    }

    const ahora = performance.now();
    ctx.save();
    ctx.font = "bold 11px Arial, sans-serif";
    if (depredador.activo) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.9)";
        ctx.fillText(`⚠ ALERTA: ${depredador.nombre} cruzando el área`, 16, 22);
    } else {
        const segundosRestantes = Math.max(0, Math.ceil((INTERVALO_DEPREDADOR - (ahora - depredador.ultimoInicio)) / 1000));
        const nombreSiguiente = depredador.especie === "megalodon" ? "Carcharocles megalodon" : "Livyatan melvillei";
        ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
        ctx.fillText(`Próximo avistamiento (${nombreSiguiente}): ${segundosRestantes}s`, 16, 22);
    }
    ctx.restore();
}

// =====================================
// 5. INTERACCIÓN CON EL USUARIO
// =====================================
function obtenerCoordenadasCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    const escalaX = canvas.width / rect.width;
    const escalaY = canvas.height / rect.height;
    return {
        x: (clientX - rect.left) * escalaX,
        y: (clientY - rect.top) * escalaY
    };
}

canvas.addEventListener("mousemove", function (event) {
    const coords = obtenerCoordenadasCanvas(event);
    mouseX = coords.x;
    mouseY = coords.y;
});

canvas.addEventListener("mouseleave", function () {
    mouseX = -200;
    mouseY = -200;
});

canvas.addEventListener("touchmove", function (event) {
    const coords = obtenerCoordenadasCanvas(event);
    mouseX = coords.x;
    mouseY = coords.y;
}, { passive: true });

canvas.addEventListener("click", function (event) {
    const coords = obtenerCoordenadasCanvas(event);
    for (let i = 0; i < particulas.length; i++) {
        const p = particulas[i];
        const dx = p.x - coords.x;
        const dy = p.y - coords.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 130 && dist > 0) {
            p.velX = (dx / dist) * 6.5;
            p.velY = (dy / dist) * 6.5;
        }
    }
});

// =====================================
// 6. BUCLE DE ANIMACIÓN
// =====================================
function animar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    actualizar();
    dibujar();
    requestAnimationFrame(animar);
}

animar();