(() => {
    "use strict";

    const game = document.querySelector("#hugGame");
    const open = document.querySelector("#openHug");
    const scene = game.querySelector("#hugScene").getContext("2d");
    if (!scene || !game.showModal) return;
    const walk = game.querySelector("#hugWalk");
    const prize = game.querySelector("#hugPrize");
    const message = game.querySelector("#hugMessage");
    const photo = game.querySelector(".hug-note img");
    const count = game.querySelector("#hugCount");
    const slots = game.querySelector(".hug-progress canvas").getContext("2d");
    const arrows = [...game.querySelectorAll("[data-dir]")];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const start = 42, finish = 796, width = 240, ground = 119;
    const stops = [
        { x: 163, icon: "flower", image: "flor-amarilla", text: "Mi flor favorita sigue siendo la que llevabas en el pelo. ♡" },
        { x: 370, icon: "chips", image: "montana-de-snacks", text: "¿Repetimos el bajonsito? Yo llevo las papitas y tú eliges la peli." },
        { x: 577, icon: "paw", image: "gatito", text: "Sunny aprueba este abrazo. ¡Ya casi llegas, mi Lunita!" }
    ];

    // Each character is drawn on a small pixel grid, from the shoes up.
    const palette = {
        k: "#301f38", h: "#4c2941", b: "#76404b", l: "#ae5a56", s: "#ffc49c",
        t: "#df837d", p: "#ff849d", w: "#fff4d5", r: "#913051", a: "#c04a63",
        d: "#493651", n: "#29223c", g: "#53614b", y: "#ffdb44", o: "#ed8d32",
        e: "#fffb98", f: "#f1546b", v: "#942e56", m: "#ffd3da", u: "#ffac61"
    };
    const art = {
        lunita: [
            ".....kkkkkkkk....",
            "...kkblllllbbkk..",
            "..kblbbbbbbbbbhk.",
            ".kblbbhhhhhhbbbhk",
            ".kbbhhhhhhhhhbbhk",
            "kbllbhhbhhhbhhbhk",
            "kbbhhhbhsbhsshhhk",
            "khbhhhssstsssshhk",
            "khbhhhssskssssk.k",
            "khhhhtssskssssk.k",
            "khbhhssppsssstk.k",
            "khbhhhtssssssk.hk",
            "khbhhhrrtttkk..hk",
            "khbhhhaaarrrk.hhk",
            "kbhhhkarraaarkhhk",
            "khbhhkarraarrkhk.",
            "kbhhhkarrraarkhk.",
            "khbhhkrttkrrarkk.",
            ".khhkkksskaarak..",
            "..kk.kkkkrvvvk...",
            ".....knnddnnnk...",
            ".....knnnnnnnk...",
            "......kkkkkkk...."
        ],
        ricardo: [
            "......kk.kkk.....",
            "....kkhhkhhhkkk..",
            "..kkhhbhhhhhhbk..",
            ".khhhbhhhbhhhhkk.",
            "kkhhhhhhhhhhhhhhk",
            ".khhhhhhkhhhhhhkk",
            ".kkhkhhkkkkhhhhhk",
            "..kksttsssskhhhhk",
            "..ksssssssshkhhhk",
            "..kssssskssskshhk",
            "..kssssskssstskk.",
            "..ktsssppssstkk..",
            "...kssssssstkk...",
            "....kkkttttkk....",
            "....knddddnndk...",
            "...kndnnnndnddk..",
            "...knnnnnnnnddk..",
            "...knnnnnkndndk..",
            "...knnnnnkndnnk..",
            "...knnnnnktttsk..",
            "...knnnnnnksskk..",
            "...kddddddkkknk..",
            "...knnnnnnnnnnk..",
            "...knnnnnnnnnnk..",
            "....kkkkkkkkkk..."
        ],
        sunny: [
            "..k.....k....",
            ".kuk...kuk...",
            ".kpuuuuuuk...",
            ".kuouuouuk..k",
            ".kwkwuwkwk.ku",
            ".kwwwpwwwk.ko",
            "..kuwwwuk..ku",
            "..kowwwukkku.",
            "..kuwwwuouk..",
            ".kwwkkwwwkk..",
            "..kk..kkk...."
        ],
        heart: [
            ".kkk...kkk.", "kmffkkkfffk", "kmfffffffpk", "kfffffffffk",
            ".kffffffvk.", "..kffffvk..", "...kffvk...", "....kvk....", ".....k....."
        ],
        flower: [
            "....kk.kk....","...keykyyk...","..kkeyyyyk...","..keyoooyykk.",
            ".keyooookyyk.",".kkyooookyk..","..kyykkkyyk..","..koyyyoyk...",
            "...kkgykk.kk.",".....kgk.kgk.","..kk.kgkkgk..","..kgkkgggk...",
            "...kgggkk....",".....kgk.....",".....kkk....."
        ],
        chips: [
            ".kkkkkkkkkkk.",".kfpfpfpfpfk.",".kvvvvvvvvvk.","..kffffffvk..",
            "..kfyywyyvk..","..kywooeyyk..","..kyweyyyok..","..koyyyooak..",
            "..kfoooaafk..","..kffwwwfvk..","..kffffffvk..",".kvvvvvvvvvk.",
            ".kfpffpffpfk.",".kkkkkkkkkkk."
        ],
        paw: [
            "....kk..kk....","...kmmkkmmk...","...kppkkppk...","..kkppkkppkk..",
            ".kmmkkkkkkmmk.",".kppk.kk.kppk.",".kppkkmmkkppk.","..kkkmmmmkkk..",
            "....kmmppk....","...kmpppppk...","..kmpppppppk..","..kppppppppk..",
            "..kpppkkpppk..","...kkk..kkk..."
        ]
    };

    function box(c, x, y, w, h, color) {
        c.fillStyle = color;
        c.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function sprite(c, name, x, feet, flip = false, eyesClosed = false) {
        const grid = art[name];
        const center = Math.floor(grid[0].length / 2);
        c.save();
        c.translate(Math.round(x), Math.round(feet) - grid.length);
        if (flip) c.scale(-1, 1);
        grid.forEach((row, y) => {
            for (let i = 0; i < row.length; i++) {
                if (row[i] !== ".") box(c, i - center, y, 1, 1, palette[row[i]]);
            }
        });
        if (eyesClosed) {
            const eye = name === "lunita" ? 8 : 9;
            box(c, -1, eye, 4, 2, palette.s);
            box(c, 0, eye+1, 2, 1, palette.k);
        }
        c.restore();
    }
    function person(c, name, x, stride = 0, flip = false, hug = false) {
        const girl = name === "lunita";
        const y = ground - (girl ? 5 : 6);
        box(c, x-10, ground-1, 20, 3, "#6d375776");
        for (const side of [-1, 1]) {
            const leg = x + side * (3 + Math.abs(stride));
            const lift = side * stride > 0 ? 2 : 0;
            box(c, leg-2, y-1, 4, ground-y, palette.k);
            box(c, leg-1, y, 2, 3, girl ? palette.t : palette.d);
            box(c, leg-2, ground-2-lift, 5, 3, palette.k);
            box(c, leg-1, ground-1-lift, 4, 1, palette.w);
        }
        sprite(c, name, x, y - (stride ? 1 : 0), flip, hug);
    }
    function couple(c, x) {
        person(c, "ricardo", x+5, 0, false, true);
        person(c, "lunita", x-5, 0, false, true);
        box(c, x-3, ground-12, 12, 5, palette.k);
        box(c, x-3, ground-12, 9, 4, palette.a);
        box(c, x+6, ground-12, 3, 3, palette.s);
        box(c, x-5, ground-16, 14, 4, palette.k);
        box(c, x-5, ground-16, 4, 3, palette.s);
        box(c, x-1, ground-16, 10, 3, palette.d);
    }

    // Paint scenery once. Only the foreground scrolls when Lunita moves.
    function layer(w) {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = 150;
        return canvas.getContext("2d");
    }
    let seed = 119;
    function random(n) {
        seed = (seed * 16807) % 2147483647;
        return Math.floor(n * seed / 2147483647);
    }
    function disk(c, x, y, r, color) {
        for (let dy = -r; dy <= r; dy++) {
            const half = Math.round(Math.sqrt(r*r - dy*dy));
            box(c, x-half, y+dy, half*2+1, 1, color);
        }
    }
    function star(c, x, y, color) {
        box(c, x-1, y, 3, 1, color);
        box(c, x, y-2, 1, 5, color);
    }
    function sky() {
        const c = layer(width);
        const gradient = c.createLinearGradient(0, 0, 0, 109);
        ["#483473","#9154a2","#dc77a0","#ffa58f","#ffdb99","#ee8897"].forEach((color,i) => gradient.addColorStop(i/5, color));
        box(c, 0, 0, width, 150, gradient);
        for (let i = 0; i < 85; i++) {
            const x = random(width), y = random(58);
            if (i % 12) box(c,x,y,1,1,"#fff2daaa");
            else star(c,x,y,"#fff8ce");
        }
        for (let i = 0; i < 14; i++) {
            let x = random(265)-25, y = 30 + random(42);
            for (let j = 0; j < 8; j++) {
                const h = 2+random(6);
                box(c,x,y-h,12,h,"#ffacc0");
                box(c,x,y,16,2,"#ffd4b6");
                x += 5;
            }
        }
        const moon = layer(width);
        disk(moon, 165, 28, 14, "#fff5c9");
        moon.globalCompositeOperation = "destination-out";
        disk(moon, 171, 23, 13, "#fff");
        disk(c,165,28,23,"#ffd4b217");
        disk(c,165,28,18,"#ffdaaa25");
        c.drawImage(moon.canvas,0,0);
        star(c,177,25,"#fff8d2");
        for (let band = 0; band < 3; band++) {
            for (let x = 0; x < width; x += 2) {
                const h = Math.round(14 - band*4 + Math.sin(x/17+band)*6 + Math.sin(x/7+band)*2 + random(3));
                box(c, x, 88-h, 2, h+3, ["#df7598","#a6548a","#704073"][band]);
            }
        }
        for (let i = 0; i < 210; i++) {
            const x = random(width), y = random(20)+88;
            box(c,x,y,random(10)+1,1,Math.abs(x-160)<24 ? "#fff2b4" : (i%2 ? "#ffd0a7" : "#ca688a87"));
        }
        return c.canvas;
    }
    function tree(c, x, y) {
        box(c,x-4,y,9,110-y,"#452746");
        box(c,x+1,y,2,109-y,"#763350");
        for (let i=0; i<22; i++) {
            box(c,x-i,y+18-i,5,5,"#452746");
            box(c,x+i,y+28-i,4,5,"#452746");
        }
        for (let i=0; i<42; i++) {
            const dx = random(68)-34;
            const top = y + random(20) + Math.floor(Math.abs(dx)/4)-13;
            disk(c,x+dx,top,9+random(7),"#752e60");
            disk(c,x+dx,top-4,10,"#b73f79");
            disk(c,x+dx,top-7,8,"#e45c88");
            for (let j=0; j<13; j++) box(c,x+dx+random(16)-8,top-random(13),3,2,j%3 ? "#ff98a4" : "#f27394");
        }
    }
    function trail() {
        const w = finish+130, c = layer(w);
        for (let x=0; x<w; x+=2) {
            const h = random(7);
            box(c,x,106-h,2,h+8,"#793660");
            box(c,x,106-h,2,2,"#d35a80");
        }
        for (const x of [4,267,485,706,906]) tree(c,x,34+random(26));
        for (const x of [99,318,556,856]) {
            box(c,x-1,70,3,40,"#452748");
            box(c,x-4,68,9,9,"#582e51");
            box(c,x-5,67,11,2,"#452748");
            box(c,x-2,65,5,2,"#452748");
            disk(c,x,72,12,"#ffe99233");
            disk(c,x,72,7,"#ffe09044");
            box(c,x-2,69,5,6,"#fff5b5");
            box(c,x-1,69,3,6,"#fffeeb");
        }
        for (let x=0; x<w; x+=21) {
            box(c,x,98,21,3,"#7e414f");
            box(c,x,98,21,1,"#ffa06e");
            box(c,x,94,4,16,"#623250");
            box(c,x,94,4,2,"#ffbd88");
        }
        box(c,0,108,w,42,"#54284d");
        box(c,0,112,w,15,"#f5a184");
        box(c,0,112,w,2,"#c16a73");
        for (let i=0; i<550; i++) {
            box(c,random(w),114+random(12),random(6)+1,1,i%2 ? "#ffd297" : "#dc7c78");
        }
        for (let i=0; i<1200; i++) {
            const x = random(w), y = i%3 ? 128+random(23) : 109+random(5);
            box(c,x,y-3,2,5,i%2 ? "#7d4161" : "#a35369");
            if (i%4 === 0) {
                box(c,x-1,y-5,4,3,i%8 ? "#ff91ab" : "#ffda78");
                box(c,x,y-6,2,4,"#ffefb2");
            }
        }
        return c.canvas;
    }

    const backdrop = sky();
    let landscape;
    function preview() {
        const c = open.querySelector("canvas").getContext("2d");
        c.drawImage(backdrop, -67, -12);
        c.save();
        c.translate(0, -58);
        couple(c, 127);
        sprite(c, "sunny", 148, ground);
        sprite(c, "heart", 127, 84);
        c.restore();
        open.hidden = false;
    }

    let x, facing, collected, elapsed, hugTime, burstTime, frame, lastFrame;
    const inputs = new Map();
    let target = null;

    function draw(direction) {
        const camera = Math.max(0, Math.min(finish-119, Math.round(x)-78));
        const player = Math.round(x)-camera;
        const t = reduced.matches ? 0 : elapsed;
        const bob = Math.round(2 * Math.sin(t*3));
        scene.drawImage(backdrop,0,0);
        scene.drawImage(landscape,-camera,0);
        if (!reduced.matches) {
            for (let i=0; i<18; i++) {
                const px = (i*73 + 9*t) % 244, py = (i*41 + 13*t) % 144;
                box(scene,px+Math.sin(t+i)*5,py,2,1,"#ffe0db");
            }
        }
        for (let i=collected; i<stops.length; i++) {
            const item = stops[i], px = item.x - camera;
            if (px < -18 || px > width+18) continue;
            disk(scene,px,95+bob,13,"#fff6cf68");
            disk(scene,px,95+bob,10,"#fff0caaa");
            sprite(scene,item.icon,px,102+bob);
            star(scene,px+10,85-bob,"#fff9c6");
        }
        if (collected === 3) {
            // Sunny follows behind for the last stretch.
            sprite(scene,"sunny",player-23,ground+(direction && bob>0 ? -1 : 0),true);
        } else if (stops[2].x-camera < width) {
            sprite(scene,"sunny",stops[2].x-camera+18,ground);
        }
        if (hugTime !== null) {
            couple(scene,player);
            for (let i=-1; i<=1; i++) {
                const rise = reduced.matches ? 0 : Math.min(13,(elapsed-hugTime)*12);
                sprite(scene,"heart",player+15*i,84-rise+Math.abs(i)*6);
            }
        } else {
            if (finish-camera < width) {
                person(scene,"ricardo",finish-camera);
                sprite(scene,"heart",finish-camera,81+bob);
            }
            const step = direction ? Math.round(2*Math.sin(x*.32)) : 0;
            person(scene,"lunita",player,step,facing < 0);
            if (elapsed-burstTime < 1) sprite(scene,"heart",player,84-(reduced.matches ? 0 : (elapsed-burstTime)*18));
        }
    }

    function updateSlots() {
        count.textContent = collected + " de 3 recuerdos";
        slots.clearRect(0,0,71,17);
        stops.forEach((item,i) => {
            slots.globalAlpha = i < collected ? 1 : .4;
            sprite(slots,item.icon,8+i*27,16);
        });
    }
    function collect(item) {
        collected++;
        burstTime = elapsed;
        photo.src = "fotos/" + item.image + ".webp";
        photo.hidden = false;
        message.textContent = item.text;
        updateSlots();
    }
    function clearControls() {
        inputs.clear();
        target = null;
        arrows.forEach(b => b.classList.remove("held"));
    }
    function tick(now) {
        if (!game.open || walk.hidden || document.hidden) return;
        frame = requestAnimationFrame(tick);
        if (now - lastFrame < 1000/32) return;
        const dt = Math.min(.08,(now - lastFrame)/1000);
        elapsed += dt;
        lastFrame = now;
        if (hugTime !== null) {
            if (elapsed-hugTime > 1.85) {
                cancelAnimationFrame(frame);
                walk.hidden = true;
                prize.hidden = false;
                prize.querySelector("h3").focus({preventScroll:true});
                game.scrollTop = 0;
                return;
            }
            draw(0);
            return;
        }
        let dir = [...inputs.values()].pop() || 0;
        if (!dir && target !== null) dir = Math.sign(target-x);
        if (dir) {
            facing = dir;
            const distance = inputs.size ? 50*dt : Math.min(Math.abs(target-x), 50*dt);
            x = Math.min(finish,Math.max(start,x+dir*distance));
            if (target !== null && (target-x)*dir <= 0) target = null;
            if (collected < stops.length && x >= stops[collected].x-6) collect(stops[collected]);
            if (x === finish) {
                hugTime = elapsed;
                clearControls();
                photo.hidden = true;
                message.textContent = "Ven acá, mi Lunita. ♡";
            }
        }
        draw(dir);
    }
    function resume() {
        cancelAnimationFrame(frame);
        if (!game.open || walk.hidden || document.hidden) return;
        lastFrame = performance.now();
        frame = requestAnimationFrame(tick);
    }
    function startWalk() {
        clearControls();
        x = start;
        collected = elapsed = 0;
        burstTime = -1;
        facing = 1;
        hugTime = null;
        landscape ??= trail();
        walk.hidden = false;
        prize.hidden = true;
        photo.hidden = true;
        message.textContent = "Guía a Lunita hacia la derecha. Recoge los tres recuerdos y llega hasta Ricardo.";
        updateSlots();
        draw(0);
        if (!game.open) game.showModal();
        else arrows[1].focus({preventScroll:true});
        game.scrollTop = 0;
        resume();
    }
    function press(id, dir) {
        if (hugTime !== null || walk.hidden || inputs.has(id)) return;
        inputs.set(id, dir);
        // Even a very short tap moves a full step, independent of frame rate.
        target = Math.max(start,Math.min(finish,x+dir*28));
        arrows[dir === 1 ? 1 : 0].classList.add("held");
    }
    function release(id) {
        inputs.delete(id);
        for (const b of arrows) {
            b.classList.toggle("held",[...inputs.values()].includes(Number(b.dataset.dir)));
        }
    }
    arrows.forEach(b => {
        const dir = Number(b.dataset.dir);
        b.addEventListener("pointerdown", e => {
            if (e.button !== 0 || !e.isPrimary) return;
            b.setPointerCapture(e.pointerId);
            press(e.pointerId, dir);
        });
        b.addEventListener("pointerup", e => release(e.pointerId));
        b.addEventListener("lostpointercapture", e => release(e.pointerId));
        b.addEventListener("pointercancel", clearControls);
        b.addEventListener("contextmenu", e => e.preventDefault());
        b.addEventListener("click", e => {
            if (e.detail === 0) {
                press("tap", dir);
                release("tap");
            }
        });
    });
    const keys = new Map([["arrowleft",-1],["a",-1],["arrowright",1],["d",1]]);
    game.addEventListener("keydown", e => {
        const key = e.key.toLowerCase();
        if (!keys.has(key) || e.altKey || e.metaKey || e.ctrlKey || walk.hidden) return;
        e.preventDefault();
        if (!e.repeat) press(key, keys.get(key));
    });
    game.addEventListener("keyup", e => release(e.key.toLowerCase()));
    window.addEventListener("blur", clearControls);
    document.addEventListener("visibilitychange", () => {
        clearControls();
        resume();
    });
    game.addEventListener("close", () => {
        cancelAnimationFrame(frame);
        clearControls();
    });
    game.querySelector("#closeHug").addEventListener("click", () => game.close());
    game.querySelector("#replayHug").addEventListener("click", startWalk);
    open.addEventListener("click", startWalk);
    preview();
})();
