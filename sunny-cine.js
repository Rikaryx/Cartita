(() => {
    "use strict";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const cinema = document.querySelector("#cinemaView");
    const films = [...cinema.querySelectorAll(".film-grid li")].map(card => ({
        title: card.querySelector("figcaption").textContent,
        poster: card.querySelector("img").src,
        minutes: Number(card.dataset.minutes)
    }));
    const duration = minutes => Math.floor(minutes / 60) + " h " + (minutes % 60) + " min";
    const dialog = document.querySelector("#roulette");
    const strip = dialog.querySelector(".movie-strip");
    const again = dialog.querySelector("#spinAgain");
    const title = dialog.querySelector(".spin-result strong");
    const time = dialog.querySelector(".spin-result span");
    const open = cinema.querySelector("#openRoulette");
    let lastPick, spin;

    cinema.querySelector("#movieCount").textContent = films.length;
    const total = films.reduce((sum, film) => sum + film.minutes, 0);
    cinema.querySelector("#movieTime").textContent = Number.isFinite(total) ? duration(total) : "—";
    cinema.querySelector(".cinema-summary").hidden = false;
    open.disabled = films.length === 0;

    function spinReel() {
        if (again.disabled) return;
        const choices = films.filter(film => film !== lastPick);
        const pick = choices[Math.floor(Math.random() * choices.length)] || films[0];
        const reel = films.filter(film => film !== pick);
        for (let i = reel.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [reel[i], reel[j]] = [reel[j], reel[i]];
        }
        // Leave enough posters on both sides of the pointer, including in landscape.
        const cards = reel.slice(0, 19);
        cards.splice(Math.max(0, cards.length - 4), 0, pick);
        const center = cards.indexOf(pick);
        const posters = cards.map(film => {
            const image = new Image();
            image.alt = "";
            image.fetchPriority = film === pick ? "high" : "low";
            image.src = film.poster;
            return image;
        });
        strip.replaceChildren(...posters);
        const position = index => "translateX(" + (-100 * index - 50) + "%)";
        strip.style.transform = position(center);
        again.disabled = true;
        title.textContent = "Eligiendo peli…";
        time.textContent = "";
        async function reveal() {
            spin = null;
            const poster = posters[center];
            // Reduced motion skips the spin, so the cover may still be loading.
            try {
                await poster.decode();
            } catch {
                poster.alt = pick.title;
            }
            if (!dialog.open || !poster.isConnected) return;
            lastPick = pick;
            poster.classList.add("chosen");
            title.textContent = pick.title;
            time.textContent = pick.minutes ? duration(pick.minutes) : "";
            again.disabled = false;
        }
        if (reduced.matches || !strip.animate || center < 4) {
            reveal();
            return;
        }
        spin = strip.animate([
            { transform: position(3) },
            { transform: position(center) }
        ], { duration: 2450, easing: "cubic-bezier(.14,.58,.19,1)" });
        spin.onfinish = reveal;
    }

    open.addEventListener("click", () => {
        dialog.showModal();
        spinReel();
    });
    again.addEventListener("click", spinReel);
    dialog.addEventListener("close", () => {
        spin?.cancel();
        spin = null;
        again.disabled = false;
        strip.replaceChildren();
    });

    const path = document.querySelector(".sunny-path");
    const pet = path.querySelector("#sunny");
    const bubble = pet.querySelector(".sunny-bubble");
    const ctx = pet.querySelector("canvas").getContext("2d");
    if (!ctx) return;
    path.hidden = false;

    // Sunny's ginger patches, cream muzzle, green eyes and striped tail.
    const colors = {
        k: "#47253a", o: "#ffab54", r: "#da6536", y: "#ffd27e",
        w: "#fff7e4", c: "#ecc3a9", p: "#ff93a4", g: "#8ac994", h: "#ff4e7f"
    };
    const head = [
        ".kk...........kk.",
        ".kokk.......kkok.",
        ".kopokkkkkkkopok.",
        ".koproororoorpok.",
        ".koroyorwroyorok.",
        "kooyyyowwwoyyyook",
        "koyyyowwwwwoyyyok",
        "koykkkwwwwwkkkyok",
        "kowkwkwwwwwkwkwok",
        "kwwkgkwwwwwkgkwwk",
        "kwppwwwwpwwwwppwk",
        ".kwwwwwkwkwwwwwk.",
        "..kkwwwwwwwwwkk..",
        "....kkkccckkk...."
    ];
    const body = [
        "....kkkkkkkkkkk.....",
        "..kkoyyrooroorokkk..",
        ".kooyyyrooroorooyok.",
        "krooooyoooyoooyooook",
        "kooorooooooooooowwwk",
        "koorrooyyyooyyowwwwk",
        "kyooyywwwywwwwwwwwwk",
        ".kwwwwwwwwwwwwwwwwk.",
        "..kkkcccccccccckkk..",
        ".....kkkkkkkkkk....."
    ];
    const tails = [
        [ [2,6],[3,8],[3,10],[4,12],[5,14],[7,15],[9,15] ],
        [ [4,5],[3,7],[3,9],[3,11],[5,13],[7,14],[9,15] ],
        [ [2,7],[2,9],[3,11],[4,13],[6,14],[8,15],[9,15] ],
        [ [12,19],[10,18],[8,17],[6,15],[6,13],[8,12],[10,12] ]
    ];
    function pixels(x,y,w,h,color) {
        ctx.fillStyle = colors[color];
        ctx.fillRect(x,y,w,h);
    }
    function stamp(rows,x,y) {
        rows.forEach((row,j) => {
            for (let i=0; i<row.length; i++) {
                if (row[i] !== ".") pixels(x+i,y+j,1,1,row[i]);
            }
        });
    }
    function drawSunny(step, facing, asleep, happy) {
        ctx.clearRect(0,0,36,24);
        ctx.save();
        if (facing < 0) {
            ctx.translate(36,0);
            ctx.scale(-1,1);
        }
        const lift = !asleep && step % 2 ? 1 : 0;
        const tail = tails[asleep ? 3 : [0,1,0,2][step]];
        tail.forEach(([x,y]) => pixels(x-2,y-2,5,5,"k"));
        tail.forEach(([x,y],i) => pixels(x-1,y-1,3,3,i<2 ? "w" : i%2 ? "r" : "o"));
        if (!asleep) {
            [10,14,21,25].forEach((x,i) => {
                const shift = [1,-1,-1,1][i] * [0,1,0,-1][step];
                const up = shift > 0 ? 1 : 0;
                pixels(x+shift,18-up,4,5,"k");
                pixels(x+shift+1,18-up,2,4,i%2 ? "w" : "c");
            });
        }
        stamp(body,7,asleep ? 13 : 10-lift);
        if (!asleep) {
            pixels(19,15-lift,10,2,"h");
            pixels(23,16-lift,3,2,"y");
        }
        const x = asleep ? 15 : 18, y = asleep ? 9 : 3-lift;
        stamp(head,x,y);
        if (asleep || happy) {
            for (const eye of [3,11]) {
                pixels(x+eye,y+7,3,3,"w");
                pixels(x+eye,y+9,3,1,"k");
                if (happy) pixels(x+eye+1,y+8,1,1,"k");
            }
        }
        if (asleep) stamp(["wwwww","...w.","..w..",".w...","wwwww"],19,step%2 ? 0 : 1);
        if (happy) stamp([".hh.hh.","hphhhhh","hhhhhhh",".hhhhh.","..hhh..","...h..."],10,0);
        ctx.restore();
    }

    // Only tick while the home screen is visible. Keep positions proportional
    // so the cat stays on the widgets when the phone rotates.
    let position = .15, direction = 1, step = 0, sleeping = false;
    let timer, affection;
    function paint() {
        const distance = path.clientWidth - pet.offsetWidth;
        pet.style.transform = "translateX(" + Math.round(position * distance) + "px)";
        pet.classList.toggle("bubble-left", position > .5);
        drawSunny(step, direction, sleeping, Boolean(bubble.textContent));
    }
    function walk() {
        clearTimeout(timer);
        if (document.hidden || !path.clientWidth || bubble.textContent) return;
        if (reduced.matches) {
            sleeping = false;
            step = 0;
            paint();
            return;
        }
        const distance = Math.max(1,path.clientWidth - pet.offsetWidth);
        position += direction * Math.max(5 / distance, .013);
        step = (step+1)%4;
        sleeping = position >= .91 || position <= .09;
        if (sleeping) {
            position = direction > 0 ? .91 : .09;
            direction *= -1;
        }
        paint();
        timer = setTimeout(walk, sleeping ? 5500 : 125);
    }
    pet.addEventListener("click", () => {
        clearTimeout(timer);
        clearTimeout(affection);
        bubble.textContent = "Los amo ;3";
        sleeping = false;
        step = 0;
        paint();
        affection = setTimeout(() => {
            bubble.textContent = "";
            walk();
        }, 3200);
    });
    function syncSunny() {
        if (path.clientWidth && !document.hidden) {
            paint();
            walk();
        } else {
            clearTimeout(timer);
            clearTimeout(affection);
            bubble.textContent = "";
        }
    }
    new ResizeObserver(syncSunny).observe(path);
    document.addEventListener("visibilitychange", syncSunny);
    reduced.addEventListener("change", syncSunny);
})();
