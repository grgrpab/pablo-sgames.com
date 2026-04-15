const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

let gravity = 0.6;
let jumpForce = -12;
let scrollSpeed = 5;

let snakeAlive = true;
let mouse = {x:0,y:0,click:false,clicked:false};
let clickConsumed = false;
let keys = {};

document.addEventListener("keydown", e=>keys[e.code]=true);
document.addEventListener("keyup", e=>keys[e.code]=false);

canvas.addEventListener("mousemove", e=>{
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
});

canvas.addEventListener("mousedown", ()=>{
    if(!mouse.click) mouse.clicked = true;
    mouse.click = true;
});

canvas.addEventListener("mouseup", ()=>mouse.click=false);
let snakeDir = {x:1, y:0};

document.addEventListener("keydown", e=>{
    if(state !== "snake" || !snakeAlive) return;

    if(e.code === "ArrowUp" && dir.y === 0){
        dir = {x:0, y:-1};
    }
    if(e.code === "ArrowDown" && dir.y === 0){
        dir = {x:0, y:1};
    }
    if(e.code === "ArrowLeft" && dir.x === 0){
        dir = {x:-1, y:0};
    }
    if(e.code === "ArrowRight" && dir.x === 0){
        dir = {x:1, y:0};
    }
});

// ---------------- BOTÓN ----------------
function button(text,x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);

    ctx.fillStyle="black";
    ctx.font="25px Arial";
    ctx.fillText(text,x+15,y+32);

    let hovering =
        mouse.x>x && mouse.x<x+w &&
        mouse.y>y && mouse.y<y+h;

    if(hovering && mouse.clicked && !clickConsumed){
        clickConsumed = true;
        return true;
    }

    return false;
}

// ---------------- SKINS ----------------
let skins = ["anthony","sejad","adnan","pablo","agaba","riley",
"april","riley k","heather","maria","noah sc","noah sy",
"ethan","eathen","caleb","phoenix","thalia","vanessa",
"rory","sumaya","maryam","verity","maddy","randy"];
let skinImgs = {};

skins.forEach(s=>{
    let img = new Image();
    img.src = "skins/"+s+".png";
    skinImgs[s]=img;
});

let currentSkin = 0;
let snake, dir, food;
let snakeTick = 0;

function initSnake(){
    snake = [
        {x:4,y:4},
        {x:3,y:4},
        {x:2,y:4}
    ];

    dir = {x:1,y:0};

    food = {
        x: Math.floor(Math.random()*10),
        y: Math.floor(Math.random()*10)
    };
}


// ---------------- PLAYER ----------------
class Player{
    constructor(){
        this.x=120;
        this.y=H-120;
        this.size=35;
        this.velY=0;
        this.onGround=false;
        this.rotation=0;
        this.wave=false;
        this.trail=[];
    }

    jump(){
        if(this.onGround){
            this.velY=jumpForce;
            this.onGround=false;
        }
    }

    update(){
        if(this.wave){
            let speed = 5;

            if(keys["Space"]) this.y-=speed;
            else this.y+=speed;

            this.rotation += 10;

            // trail
            this.trail.push({x:this.x+this.size, y:this.y+this.size/2, life:20});

            for(let p of this.trail){
                p.x -= scrollSpeed;
                p.life--;
            }

            this.trail = this.trail.filter(p=>p.life>0);
            return;
        }

        this.velY+=gravity;
        this.y+=this.velY;

        let ground=H-80;

        if(this.y>=ground-this.size){
            this.y=ground-this.size;
            this.velY=0;
            this.onGround=true;
        }

        if(keys["Space"]) this.jump();

        if(!this.onGround) this.rotation+=8;
    }

    draw(){
        if(this.wave){
            for(let i=0;i<this.trail.length-1;i++){
                let p1=this.trail[i];
                let p2=this.trail[i+1];

                ctx.strokeStyle="cyan";
                ctx.lineWidth=3;
                ctx.beginPath();
                ctx.moveTo(p1.x,p1.y);
                ctx.lineTo(p2.x,p2.y);
                ctx.stroke();
            }

            ctx.fillStyle="cyan";
            ctx.beginPath();
            ctx.moveTo(this.x,this.y);
            ctx.lineTo(this.x,this.y+this.size);
            ctx.lineTo(this.x+this.size,this.y+this.size/2);
            ctx.fill();
            return;
        }

        ctx.save();
        ctx.translate(this.x+this.size/2,this.y+this.size/2);
        ctx.rotate(this.rotation*Math.PI/180);

        let img = skinImgs[skins[currentSkin]];
        if(img && img.complete){
            ctx.drawImage(img,-this.size/2,-this.size/2,this.size,this.size);
        }else{
            ctx.fillStyle="cyan";
            ctx.fillRect(-this.size/2,-this.size/2,this.size,this.size);
        }

        ctx.restore();
    }

    waveHitbox(){
        return {
            x: this.x + this.size - 5,
            y: this.y + this.size/2 - 5,
            w: 10,
            h: 10
        };
    }
}

// ---------------- SPIKE ----------------
class Spike{
    constructor(x,level){
        this.x=x;
        this.h = (level==="level2") ? 90 : 70;
    }

    update(){this.x-=scrollSpeed;}

    draw(){
        ctx.fillStyle="red";
        ctx.beginPath();
        ctx.moveTo(this.x,H-80);
        ctx.lineTo(this.x+20,H-80-this.h);
        ctx.lineTo(this.x+40,H-80);
        ctx.fill();
    }

    hit(p){
    let margin = 5;

    return (
        p.x + p.size - margin > this.x + 5 &&
        p.x + margin < this.x + 40 - 5 &&
        p.y + p.size - margin > H - 80 - this.h + 10
    );
}
}

// ---------------- ROMBO ----------------
class Diamond{
    constructor(x){
        this.x=x;
        this.size = (currentLevel === "wave2") ? 220 : 140;
        let r = Math.random();

if(r < 0.33){
    this.pos = "top";
}
else if(r < 0.66){
    this.pos = "middle";
}
else{
    this.pos = "bottom";
}
    }

    update(){this.x-=scrollSpeed;}

draw(){
    ctx.fillStyle="red";

    let centerY;

if(this.pos === "top"){
    centerY = 80;
}
else if(this.pos === "middle"){
    centerY = H/2;
}
else{
    centerY = H-80;
}

    let s = this.size / 2;

    ctx.beginPath();
    ctx.moveTo(this.x, centerY);
    ctx.lineTo(this.x + s, centerY + s);
    ctx.lineTo(this.x + this.size, centerY);
    ctx.lineTo(this.x + s, centerY - s);
    ctx.fill();
}

    hit(p){
    let hb = p.wave ? p.waveHitbox() : {x:p.x,y:p.y,w:p.size,h:p.size};

    let centerY;

if(this.pos === "top"){
    centerY = 80;
}
else if(this.pos === "middle"){
    centerY = H/2;
}
else{
    centerY = H-80;
}

    let half = this.size / 2;

    // centro del rombo
    let cx = this.x + half;
    let cy = centerY;

    // distancia del jugador al centro
    let dx = (hb.x + hb.w/2) - cx;
    let dy = (hb.y + hb.h/2) - cy;

    // “radio” del rombo (ajustable dificultad)
    let limit = half * 0.9;

    return (Math.abs(dx) + Math.abs(dy)) < limit;
}
}

// ---------------- LEVEL ----------------
let objects=[];

function loadLevel(type){
    objects=[];
    let x=600;

    let count = (type==="wave") ? 45 : 30;

    for(let i=0;i<count;i++){
        let gap;

        if(type==="level2"){
            gap = Math.random()*120 + 260;
        }else{
            gap = Math.random()*120 + 220;
        }

        x+=gap;

        if(type==="wave" || type==="wave2") {
    objects.push(new Diamond(x));
} else {
    objects.push(new Spike(x,type));
}
    }
}

// ---------------- GAME ----------------
let state="mainMenu";
let gameMode = null; // "gd" o "snake"
let player=new Player();
let currentLevel="level1";

// ---------------- RESET ----------------
function reset(level){
    player=new Player();
    currentLevel=level;
    player.wave = (level === "wave" || level === "wave2");
    loadLevel(level);
    state="play";
}

// ---------------- LOOP ----------------
function loop(){

    ctx.fillStyle="black";
    ctx.fillRect(0,0,W,H);

    if(state==="mainMenu"){

    ctx.fillStyle="white";
    ctx.font="40px Arial";
    ctx.fillText("Pablo'sGames.com (still working on snake",10,80);
     ctx.fillText("gamemode, it'll be available soon)",10,120);

    if(button("GEOMETRY DASH",250,200,300,60,"cyan")){
        state="gdMenu";
        gameMode="gd";
    }

    if(button("SNAKE",250,280,300,60,"green")){
        state="snake";
        gameMode="snake";
        initSnake();
    }

    if(button("SKINS",250,360,300,60,"yellow")){
        state="skins";
    }
}
if(state==="gdMenu"){

    ctx.fillStyle="white";
    ctx.font="40px Arial";
    ctx.fillText("GEOMETRY DASH",250,100);

    if(button("LEVEL 1",300,170,300,50,"green")) reset("level1");
    if(button("LEVEL 2",300,230,300,50,"purple")) reset("level2");
    if(button("WAVE",300,290,300,50,"red")) reset("wave");
    if(button("WAVE 2",300,350,300,50,"cyan")) reset("wave2");

    if(button("BACK",300,410,300,50,"orange")){
        state="mainMenu";
    }
}

    if(state==="skins"){
        ctx.fillStyle="white";
        ctx.font="40px Arial";
        ctx.fillText("SELECT SKIN",280,100);

        let name = skins[currentSkin];

        ctx.font="30px Arial";
        ctx.fillText(name.toUpperCase(),370,300);

        let img = skinImgs[name];
        if(img && img.complete){
            ctx.drawImage(img,400,150,100,100);
        }

        if(button("<",250,200,80,60,"gray")){
            currentSkin = (currentSkin - 1 + skins.length) % skins.length;
        }

        if(button(">",570,200,80,60,"gray")){
            currentSkin = (currentSkin + 1) % skins.length;
        }

        if(button("BACK",350,360,200,60,"orange")){
            state="mainMenu";
        }
    }
if(state==="snake"){

    const gridSize = 10;
    const cellSize = Math.min(W, H) / gridSize;

    // fondo
    ctx.fillStyle = "black";
    ctx.fillRect(0,0,W,H);

    // GRID OUTLINE
    ctx.strokeStyle = "white";
    ctx.lineWidth = 1;

    for(let x=0; x<=gridSize; x++){
        ctx.beginPath();
        ctx.moveTo(x*cellSize,0);
        ctx.lineTo(x*cellSize,H);
        ctx.stroke();
    }

    for(let y=0; y<=gridSize; y++){
        ctx.beginPath();
        ctx.moveTo(0,y*cellSize);
        ctx.lineTo(W,y*cellSize);
        ctx.stroke();
    }

    snakeTick++;

    if(snakeTick % 8 === 0){

        let head = {
            x: snake[0].x + dir.x,
            y: snake[0].y + dir.y
        };

        // 💀 choque con cuerpo
        for(let i=0;i<snake.length;i++){
            if(head.x === snake[i].x && head.y === snake[i].y){
                snakeAlive = false;
state = "snakeOver";

            }
        }

        // pared (grid 10x10)
        if(head.x < 0 || head.y < 0 || head.x >= 10 || head.y >= 10){
            snakeAlive = false;
state = "snakeOver";

        }

        snake.unshift(head);

        if(head.x === food.x && head.y === food.y){
            food = {
                x: Math.floor(Math.random()*10),
                y: Math.floor(Math.random()*10)
            };
        } else {
            snake.pop();
        }
    }

    // comida
    ctx.fillStyle = "red";
    ctx.fillRect(food.x * cellSize, food.y * cellSize, cellSize, cellSize);

    // snake
    for(let i=0;i<snake.length;i++){
        let s = snake[i];

        let px = s.x * cellSize;
        let py = s.y * cellSize;

        if(i === 0){
            let img = skinImgs[skins[currentSkin]];

            if(img && img.complete){
                ctx.drawImage(img, px, py, cellSize, cellSize);
            } else {
                ctx.fillStyle = "lime";
                ctx.fillRect(px, py, cellSize, cellSize);
            }
        } else {
            ctx.fillStyle = "lime";
            ctx.fillRect(px, py, cellSize, cellSize);
        }

        // 🧱 OUTLINE CUERPO
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, cellSize, cellSize);
    }
}
if(state==="snakeOver"){

    ctx.fillStyle = "black";
    ctx.fillRect(0,0,W,H);

    ctx.fillStyle = "red";
    ctx.font = "50px Arial";
    ctx.fillText("SNAKE GAME OVER",180,150);

    if(button("RETRY",300,250,200,60,"yellow")){
        initSnake();
        state = "snake";
    }

    if(button("MENU",300,330,200,60,"orange")){
        state = "mainMenu";
    }
}
    if(state==="play"){
        ctx.fillStyle="#111";
        ctx.fillRect(0,H-80,W,80);

        if(player.wave){
            ctx.fillStyle="red";
            ctx.fillRect(0,0,W,10);
            ctx.fillRect(0,H-10,W,10);
        }

        player.update();
        player.draw();

        for(let o of objects){
            o.update();
            o.draw();

            if(o.hit(player)){
                state="over";
            }
        }

        if(player.wave){
            if(player.y < 10 || player.y+player.size > H-10){
                state="over";
            }
        }

        // 🏁 COMPLETADO
        if(objects.length && objects.every(o => o.x < -100)){
            state="complete";
        }
    }

    if(state==="over"){
        ctx.fillStyle="red";
        ctx.font="50px Arial";
        ctx.fillText("GAME OVER",300,150);

        if(button("RETRY",350,250,200,60,"yellow")){
            reset(currentLevel);
        }

        if(button("MENU",350,330,200,60,"orange")){
            state="mainMenu";
        }
    }

    if(state==="complete"){
        ctx.fillStyle="green";
        ctx.font="50px Arial";
        ctx.fillText("LEVEL COMPLETE!",220,150);

        if(button("MENU",350,260,200,60,"yellow")){
            state="mainMenu";
        }
    }

    clickConsumed = false;
mouse.clicked = false;
requestAnimationFrame(loop);
}

loop()