"use strict";

const fields = {
    url: ["url", "Enlace o ruta del archivo", "url"],
    caption: ["caption", "Pie de foto", "text", false],
    note: ["note", "Mensaje", "textarea"],
    links: ["links", "Enlaces, uno por línea", "urls"],
    question: ["question", "Pregunta", "text"],
    answers: ["answers", "Respuestas, una por línea", "textarea"],
    correct: ["correct", "Número de la respuesta correcta", "number"],
    places: ["places", "Lugares, uno por línea", "textarea"],
    before: ["before", "Enlace de la foto de antes", "url"],
    after: ["after", "Enlace de la foto de después", "url"],
    when: ["when", "Ábrelo cuando…", "text"],
    date: ["date", "Fecha y hora objetivo en Chile", "datetime-local"],
    label: ["label", "Texto del enlace", "text", false]
};
const giftTypes = {
    photo: ["Foto con pie", "📷", fields.url, fields.caption],
    gallery: ["Galería", "🖼️", fields.links, fields.caption],
    video: ["Video", "🎞️", fields.url],
    audio: ["Audio o nota de voz", "🎙️", fields.url],
    spotify: ["Spotify", "🎵", fields.url],
    apple: ["Apple Music", "🎧", fields.url],
    youtube: ["YouTube", "▶️", fields.url],
    tiktok: ["TikTok", "🎬", fields.url],
    letter: ["Carta", "💌", fields.note],
    voucher: ["Vale canjeable", "🎟️", fields.note],
    quiz: ["Quiz de pareja", "❔", fields.question, fields.answers, fields.correct],
    puzzle: ["Puzzle con una foto", "🧩", fields.url],
    map: ["Mapa de nuestros sitios", "📍", fields.places],
    reasons: ["Razones por las que te quiero", "💗", ["note", "Razones, una por línea", "textarea"]],
    comparison: ["Antes y después", "✨", fields.before, fields.after],
    envelope: ["Sobre «Ábrelo cuando…»", "✉️", fields.when, fields.note],
    countdown: ["Cuenta atrás", "⏳", fields.date],
    gif: ["GIF", "🌟", fields.url, fields.caption],
    link: ["Enlace con tarjeta", "🔗", fields.url, fields.label, ["note", "Descripción", "textarea", false]]
};
const dayIdeas = [
    ["Vale para una cena", "voucher"],
    ["Nuestra primera foto juntos", "photo"],
    ["Audio de buenos días", "audio"],
    ["Audio de buenas noches", "audio"],
    ["Nuestra canción", "spotify"],
    ["¿Cuánto me conoces?", "quiz"],
    ["Ábrelo cuando estés triste", "envelope", "estés triste"],
    ["Cuenta atrás para vernos", "countdown"],
    ["Nuestros sitios", "map"]
];
const icons = ["🎁", "❄️", "💌", "🎄", "💗", "⭐", "🔔", "🧦"];
const chile = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
const dayFormat = new Intl.DateTimeFormat("es-CL", {timeZone: "UTC", day: "numeric", month: "short"});
const periodFormat = new Intl.DateTimeFormat("es-CL", {timeZone: "UTC", month: "long", year: "numeric"});
const storageKey = "cartita.adviento.v1";
const shared = location.hash.startsWith("#cal=");
const element = id => document.getElementById(id);
const settingsForm = element("settingsForm");
const dayDialog = element("dayDialog");
const dayBody = element("dayBody");
const shareDialog = element("shareDialog");
const siteRoot = new URL("../", location.href);
let mode = shared ? "recipient" : "editor";
let days = [];
let visibleDayCount = -1;
let activeTimer;
let unlocked = false;
let config;

function node(tag, text, className) {
    const result = document.createElement(tag);
    if (text !== undefined) result.textContent = text;
    if (className) result.className = className;
    return result;
}

function button(text, className) {
    const result = node("button", text, className);
    result.type = "button";
    return result;
}

function validDate(value) {
    if (typeof value !== "string" || !/^20\d\d-\d\d-\d\d$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return !isNaN(date) && date.toISOString().startsWith(value);
}

function normalize(value) {
    if (!value || value.version !== 1 || !validDate(value.start)
        || typeof value.sender !== "string" || typeof value.recipient !== "string") {
        throw new Error("Calendario inválido");
    }
    const incomingDays = value.days && typeof value.days === "object" ? value.days : {};
    const cleanDays = {};
    for (const [key, gift] of Object.entries(incomingDays)) {
        if (!/^([1-9]|[12]\d|3[01])$/.test(key) || !gift || !Object.hasOwn(giftTypes, gift.type)) continue;
        const [name, , ...schema] = giftTypes[gift.type];
        const clean = {type: gift.type, title: typeof gift.title === "string" ? gift.title.slice(0, 80) : name};
        for (const [field] of schema) {
            clean[field] = typeof gift[field] === "string" ? gift[field].slice(0, 2000) : "";
        }
        cleanDays[key] = clean;
    }
    return {version: 1, start: value.start, sender: value.sender.slice(0, 60),
        recipient: value.recipient.slice(0, 60), days: cleanDays};
}

function decodeShare() {
    const encoded = location.hash.slice(5).replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
    return normalize(JSON.parse(new TextDecoder().decode(bytes)));
}

function readDraft() {
    try {
        return normalize(JSON.parse(localStorage.getItem(storageKey)));
    } catch {
        return {version: 1, start: "2026-12-01", sender: "Ricardo", recipient: "Martina", days: {}};
    }
}

function saveDraft() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(config));
        return true;
    } catch {
        return false;
    }
}

function chileInstant(dateTime) {
    // Find the first minute at or after the requested Chilean wall time.
    const target = dateTime.replace("T", " ");
    const nominal = Date.parse(dateTime + "Z") / 60_000;
    let low = nominal - 12 * 60;
    let high = nominal + 12 * 60;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (chile.format(middle * 60_000) < target) low = middle + 1;
        else high = middle;
    }
    return low * 60_000;
}

function makeDays() {
    const first = Date.parse(config.start + "T00:00:00Z");
    days = Array.from({length:31}, (_, index) => {
        const date = new Date(first + index * 86_400_000);
        const iso = date.toISOString().slice(0, 10);
        return {number:index + 1, date, opens:chileInstant(iso + "T00:00")};
    });
}

function renderCalendar() {
    const editor = mode === "editor";
    element("calendarPeriod").textContent = periodFormat.format(days[0].date);
    element("calendarNames").textContent = "Para " + config.recipient + " · De " + config.sender;
    element("editorActions").hidden = shared;
    element("settings").hidden = !editor;
    element("modeToggle").textContent = editor ? "Vista previa" : "Volver a editar";
    const list = element("doors");
    const focusedDay = list.contains(document.activeElement) ? document.activeElement.dataset.day : null;
    const now = Date.now();
    visibleDayCount = days.filter(day => day.opens <= now).length;
    list.replaceChildren();
    for (const day of days) {
        const gift = config.days[day.number];
        const locked = !editor && now < day.opens;
        const status = locked ? "Abre el " + dayFormat.format(day.date)
            : gift ? editor ? "Preparado" : "Abrir" : "Vacío";
        const door = button(undefined, "door" + (gift && !locked ? " is-open" : ""));
        door.dataset.day = day.number;
        door.setAttribute("aria-label", "Día " + day.number + ", " + status);
        const icon = node("span", locked ? "🔒" : gift ? giftTypes[gift.type][1] : icons[(day.number - 1) % icons.length], "door-icon");
        icon.setAttribute("aria-hidden", "true");
        door.append(icon, node("span", String(day.number), "door-number"), node("span", status, "door-status"));
        door.addEventListener("click", () => openDay(day));
        const item = node("li");
        item.append(door);
        list.append(item);
    }
    if (focusedDay) list.querySelector('[data-day="' + focusedDay + '"]')?.focus({preventScroll:true});
}

function openDay(day) {
    element("dayTitle").textContent = "Día " + day.number + " · " + dayFormat.format(day.date);
    renderDay(day);
    dayDialog.showModal();
}

function renderDay(day) {
    activeTimer = null;
    dayBody.replaceChildren();
    if (mode === "editor") {
        editDay(day);
    } else if (Date.now() < day.opens) {
        dayBody.append(node("p", "Esta casilla se abre el " + dayFormat.format(day.date) + "."));
        const timer = node("p", undefined, "gift-timer");
        dayBody.append(timer);
        activeTimer = () => {
            if (Date.now() >= day.opens) renderDay(day);
            else timer.textContent = countdown(day.opens);
        };
        activeTimer();
    } else if (config.days[day.number]) {
        showGift(config.days[day.number]);
    } else {
        dayBody.append(node("p", "Aún no hay una sorpresa para este día."));
    }
}

const lines = value => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);

function safeUrl(raw) {
    if (!raw) return null;
    try {
        const url = new URL(raw, siteRoot);
        if (url.username || url.password) return null;
        return url.protocol === "https:" || (url.protocol === "http:" && url.origin === location.origin) ? url : null;
    } catch {
        return null;
    }
}

function fieldInput([name, title, kind, required = true], value = "") {
    const wrapper = node("label", title);
    const multiline = ["textarea", "urls"].includes(kind);
    const input = node(multiline ? "textarea" : "input");
    if (multiline) input.rows = 3;
    else input.type = kind === "url" ? "text" : kind;
    if (kind === "url" || kind === "urls") {
        input.placeholder = kind === "urls" ? "https://…\nfotos/gatito.webp" : "https://… o fotos/gatito.webp";
    }
    if (kind === "number") input.min = "1";
    input.name = name;
    input.value = value;
    input.required = required;
    input.maxLength = 2000;
    wrapper.append(input);
    return wrapper;
}

function editDay(day) {
    const existing = config.days[day.number];
    const form = node("form", undefined, "day-form");
    const typeLabel = node("label", "Tipo de sorpresa");
    const select = node("select");
    select.required = true;
    select.append(new Option("Elige una opción", ""));
    for (const [type, [label, icon]] of Object.entries(giftTypes)) {
        select.append(new Option(icon + " " + label, type));
    }
    select.value = existing?.type ?? "";
    typeLabel.append(select);
    const inputs = node("div", undefined, "fields");
    const status = node("p", undefined, "message");
    status.setAttribute("role", "status");
    const tools = node("div", undefined, "form-actions");
    const save = node("button", "Guardar sorpresa", "primary");
    save.type = "submit";
    tools.append(save);
    if (existing) {
        const remove = button("Vaciar casilla");
        remove.addEventListener("click", () => {
            delete config.days[day.number];
            saveDraft();
            dayDialog.close();
            renderCalendar();
        });
        tools.append(remove);
    }

    function showFields() {
        const type = select.value;
        inputs.replaceChildren();
        save.disabled = !type;
        status.textContent = "";
        if (!type) return;
        const old = existing?.type === type ? existing : {};
        inputs.append(fieldInput(["title", "Título (opcional)", "text", false], old.title));
        for (const field of giftTypes[type].slice(2)) inputs.append(fieldInput(field, old[field[0]]));
    }

    const ideas = node("details", undefined, "day-ideas");
    ideas.append(node("summary", "Ideas para este día"));
    const suggestions = node("div", undefined, "form-actions");
    for (const [label, type, when] of dayIdeas) {
        const useIdea = button(label);
        useIdea.addEventListener("click", () => {
            select.value = type;
            showFields();
            form.elements.title.value = label;
            if (when) form.elements.when.value = when;
            ideas.open = false;
            form.elements.title.focus();
        });
        suggestions.append(useIdea);
    }
    ideas.append(suggestions);
    select.addEventListener("change", showFields);
    showFields();
    form.append(typeLabel, ideas, inputs, tools, status);
    form.addEventListener("submit", event => {
        event.preventDefault();
        const [name, , ...schema] = giftTypes[select.value];
        const data = new FormData(form);
        const gift = {type:select.value, title:data.get("title").trim().slice(0,80) || name};
        for (const [key, label, kind, required = true] of schema) {
            const value = data.get(key).trim();
            if ((required && !value) || (kind === "url" && !safeUrl(value))
                || (kind === "urls" && (!lines(value).length || lines(value).some(link => !safeUrl(link))))) {
                status.textContent = "Revisa el campo «" + label + "».";
                return;
            }
            gift[key] = value;
        }
        if (gift.type === "quiz") {
            const options = lines(gift.answers);
            const correct = Number(gift.correct);
            if (options.length < 2 || !Number.isInteger(correct) || correct < 1 || correct > options.length) {
                status.textContent = "Escribe al menos dos respuestas e indica cuál es la correcta.";
                return;
            }
        }
        config.days[day.number] = gift;
        const saved = saveDraft();
        dayDialog.close();
        renderCalendar();
        if (!saved) {
            element("settings").open = true;
            element("settingsStatus").textContent = "Este navegador dejó el cambio solo para esta sesión.";
        }
    });
    dayBody.append(form);
}

function countdown(target) {
    const minutes = Math.ceil(Math.max(0, target - Date.now()) / 60_000);
    return Math.floor(minutes / 1440) + " d · " + Math.floor(minutes / 60) % 24 + " h · " + minutes % 60 + " min";
}

function externalLink(url, title) {
    const anchor = node("a", title);
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
}

function appendMedia(container, kind, url, caption = "") {
    if (!url) return;
    const media = node(kind);
    media.src = url.href;
    if (kind === "img") {
        media.alt = caption;
    } else {
        media.controls = true;
        media.preload = "metadata";
    }
    container.append(media);
}

function platformEmbed(type, url) {
    const host = url.hostname.replace(/^www\./, "");
    const path = url.pathname;
    if (type === "spotify" && host === "open.spotify.com") {
        const match = path.match(/\/(track|playlist|album)\/([a-zA-Z0-9]{22})(?:\/|$)/);
        if (match) return ["https://open.spotify.com/embed/" + match[1] + "/" + match[2], 152];
    }
    if (type === "apple" && ["music.apple.com", "embed.music.apple.com"].includes(host)) {
        return ["https://embed.music.apple.com" + path + url.search, 175];
    }
    if (type === "youtube" && ["youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
        const id = host === "youtu.be" ? path.slice(1) : url.searchParams.get("v") || path.split("/").at(-1);
        if (/^[A-Za-z0-9_-]{11}$/.test(id)) return ["https://www.youtube-nocookie.com/embed/" + id, 230];
    }
    if (type === "tiktok" && host === "tiktok.com") {
        const id = path.match(/\/video\/(\d+)/)?.[1];
        if (id) return ["https://www.tiktok.com/player/v1/" + id, 390];
    }
    return null;
}

function addPlatform(container, gift, url) {
    const embed = platformEmbed(gift.type, url);
    if (embed) {
        const [src, height] = embed;
        const frame = node("iframe");
        frame.src = src;
        frame.height = height;
        frame.title = gift.title;
        frame.allow = "encrypted-media; fullscreen; picture-in-picture";
        frame.allowFullscreen = true;
        container.append(frame);
    }
    container.append(externalLink(url, "Abrir en " + giftTypes[gift.type][0]));
}

function showQuiz(container, gift) {
    container.append(node("p", gift.question));
    const options = node("div", undefined, "quiz-options");
    const result = node("p", undefined, "message");
    result.setAttribute("role", "status");
    lines(gift.answers).forEach((answer, index) => {
        const choice = button(answer);
        choice.addEventListener("click", () => {
            const correct = index + 1 === Number(gift.correct);
            result.textContent = correct ? "¡Sí! 💗" : "Prueba con otra.";
        });
        options.append(choice);
    });
    container.append(options, result);
}

function showPuzzle(container, url) {
    const board = node("div", undefined, "puzzle-board");
    const status = node("p", "Toca dos piezas para intercambiarlas.", "message");
    status.setAttribute("role", "status");
    const values = [4, 1, 7, 3, 6, 0, 8, 5, 2];
    let selected = -1;
    const pieces = values.map((_, index) => {
        const piece = button();
        piece.style.backgroundImage = "url(" + JSON.stringify(url.href) + ")";
        piece.addEventListener("click", () => {
            if (selected < 0) {
                selected = index;
            } else {
                [values[selected], values[index]] = [values[index], values[selected]];
                selected = -1;
            }
            render();
        });
        board.append(piece);
        return piece;
    });
    function render() {
        const done = values.every((value, index) => value === index);
        pieces.forEach((piece, index) => {
            const value = values[index];
            piece.style.backgroundPosition = (value % 3 * 50) + "% " + (Math.floor(value / 3) * 50) + "%";
            piece.textContent = value + 1;
            piece.setAttribute("aria-label", "Pieza " + (value + 1) + ", posición " + (index + 1));
            piece.setAttribute("aria-pressed", selected === index);
            piece.disabled = done;
        });
        if (done) status.textContent = "¡Foto completa! 💗";
    }
    render();
    container.append(board, status);
}

function showGift(gift) {
    const content = node("div", undefined, "gift-content");
    const title = node("h3", gift.title);
    content.append(title);
    const url = safeUrl(gift.url);
    const type = gift.type;
    if (type === "photo" || type === "gif") {
        appendMedia(content, "img", url, gift.caption);
        if (gift.caption) content.append(node("p", gift.caption));
    } else if (type === "gallery" || type === "comparison") {
        const gallery = node("div", undefined, "gift-gallery");
        const photos = type === "gallery" ? lines(gift.links).map(link => [link, ""])
            : [[gift.before, "Antes"], [gift.after, "Después"]];
        for (const [link, label] of photos) {
            const figure = node("figure");
            appendMedia(figure, "img", safeUrl(link), label || gift.caption || "");
            if (label) figure.append(node("figcaption", label));
            gallery.append(figure);
        }
        content.append(gallery);
        if (gift.caption) content.append(node("p", gift.caption));
    } else if (type === "video" || type === "audio") {
        appendMedia(content, type, url);
    } else if (["spotify", "apple", "youtube", "tiktok"].includes(type) && url) {
        addPlatform(content, gift, url);
    } else if (type === "letter" || type === "voucher") {
        content.append(node("p", gift.note, "gift-text"));
    } else if (type === "envelope") {
        const envelope = node("details");
        const label = /^ábrelo cuando/i.test(gift.when) ? gift.when : "Ábrelo cuando " + gift.when;
        envelope.append(node("summary", label), node("p", gift.note, "gift-text"));
        content.append(envelope);
    } else if (type === "quiz") {
        showQuiz(content, gift);
    } else if (type === "puzzle" && url) {
        showPuzzle(content, url);
    } else if (type === "reasons" || type === "map") {
        const list = node("ul");
        for (const line of lines(type === "reasons" ? gift.note : gift.places)) {
            const item = node("li");
            if (type === "map") {
                const map = new URL("https://www.google.com/maps/search/");
                map.search = new URLSearchParams({api:"1", query:line});
                item.append(externalLink(map, line));
            } else {
                item.textContent = line;
            }
            list.append(item);
        }
        content.append(list);
    } else if (type === "countdown" && /^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(gift.date)) {
        const clock = node("p", undefined, "gift-timer");
        const target = chileInstant(gift.date);
        content.append(clock);
        activeTimer = () => clock.textContent = target > Date.now() ? countdown(target) : "¡Llegó el momento! 💗";
        activeTimer();
    } else if (type === "link" && url) {
        if (gift.note) content.append(node("p", gift.note, "gift-text"));
        content.append(externalLink(url, gift.label || "Abrir enlace"));
    }
    dayBody.append(content);
}

element("gateForm").addEventListener("submit", event => {
    event.preventDefault();
    const pass = element("pass");
    if (pass.value.trim().toUpperCase() !== "CR7") {
        element("gateError").textContent = "La contraseña no coincide.";
        pass.select();
        return;
    }
    try {
        config = shared ? decodeShare() : readDraft();
    } catch {
        element("gateError").textContent = "El enlace del calendario está incompleto o dañado.";
        return;
    }
    makeDays();
    for (const name of ["sender", "recipient", "start"]) settingsForm.elements[name].value = config[name];
    element("gate").hidden = true;
    element("calendar").hidden = false;
    unlocked = true;
    renderCalendar();
    const title = element("calendarTitle");
    document.title = title.textContent + " · Cartita";
    title.focus();
});

settingsForm.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(settingsForm);
    const recipient = data.get("recipient").trim();
    const sender = data.get("sender").trim();
    const start = data.get("start");
    if (!recipient || !sender || !validDate(start)) {
        element("settingsStatus").textContent = "Revisa los nombres y la fecha.";
        return;
    }
    Object.assign(config, {recipient, sender, start});
    makeDays();
    renderCalendar();
    element("settingsStatus").textContent = saveDraft()
        ? "Ajustes guardados." : "Este navegador dejó el cambio solo para esta sesión.";
});

element("modeToggle").addEventListener("click", () => {
    mode = mode === "editor" ? "preview" : "editor";
    renderCalendar();
});

element("share").addEventListener("click", () => {
    const bytes = new TextEncoder().encode(JSON.stringify(config));
    const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join("");
    const url = new URL(location.pathname, location.origin);
    url.hash = "cal=" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    element("shareLink").value = url.href;
    element("shareStatus").textContent = "";
    shareDialog.showModal();
});

element("copyLink").addEventListener("click", async () => {
    const link = element("shareLink");
    try {
        await navigator.clipboard.writeText(link.value);
        element("shareStatus").textContent = "Enlace copiado.";
    } catch {
        link.select();
        element("shareStatus").textContent = "Copia el enlace seleccionado.";
    }
});

dayDialog.addEventListener("close", () => {
    activeTimer = null;
});

setInterval(() => {
    if (!unlocked || mode === "editor") return;
    activeTimer?.();
    const now = Date.now();
    if (days.filter(day => day.opens <= now).length !== visibleDayCount) renderCalendar();
}, 1000);
