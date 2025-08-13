// CONSTANTS
const DIRS = {UP:0, DOWN:1, RIGHT:2, LEFT:3};
const BORDERS = {FULL:0, MAP:1};
const ASSETS = window.assets;

const FPS = 30;

const SCREEN = {
    h:0, 
    w:0, 
    playableArea:{
        startPoint:[0,0], endPoint:[0,0]
    }
};

const G = {
    active:false,
    pause: false,
    score:0, 
    mult:1,
    acDir:DIRS.RIGHT,
    vel:1,
    snakeObj:[
        {pos:[0,0], dir:DIRS.RIGHT, food:false, asset:ASSETS.SNAKE.HEAD},
        {pos:[0,0], dir:DIRS.RIGHT, food:false, asset:ASSETS.SNAKE.BODY},
        {pos:[0,0], dir:DIRS.RIGHT, food:false, asset:ASSETS.SNAKE.TAIL},
    ],
    frameTime:0,
    food:{ratTime:0}
};

/*========================================================================================
------------------------------------------------------------------------------------------
                            ** DEVICE EMULATION **
------------------------------------------------------------------------------------------
========================================================================================*/
    const PIXEL_SIZE = 8;
    const PIXEL_GAP = 1;

    // INITIALIZATION
    window.addEventListener("load", () => {init();});
    window.addEventListener("resize", () => {window.location.reload();});

    // SCREEN CREATION
    function createScreen(){
        const screen = document.getElementById("screen");
        const {cols, rows} = calculateResolution();

        screen.innerHTML = "";

        if (cols < 84 || rows < 48){
            screen.innerText = "SCREEN TOO SMALL";
            screen.classList.add("too-small")
            return;
        }

        let grid = document.createElement("div");
        grid.id = "screen-grid";
        
        SCREEN.h = rows;
        SCREEN.w = cols;

        grid.style.gap = `${PIXEL_GAP}px`;
        grid.style.gridTemplateColumns = `repeat(${cols}, ${PIXEL_SIZE}px)`;
        grid.style.gridTemplateRows = `repeat(${rows}, ${PIXEL_SIZE}px)`;
        

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const pixel = document.createElement("div");
                pixel.classList.add("pixel");
                pixel.id = `${x}-${y}`;
                //pixel.setAttribute("onclick","this.classList.toggle('on')");
                //pixel.title = `${x}-${y}`;
                grid.appendChild(pixel);
            }
        }

        screen.appendChild(grid);
        return { cols, rows };
    }

    function calculateResolution(){
        const containerWidth = window.innerWidth;  
        const containerHeight = window.innerHeight; 

        let cols = Math.floor((containerWidth) / (PIXEL_SIZE + PIXEL_GAP));
        let rows = Math.floor((containerHeight) / (PIXEL_SIZE + PIXEL_GAP));

        cols = cols%2==0?cols:cols-1;
        rows = rows%2==0?rows:rows-1;

        cols = cols%4==0?cols:cols-2;
        rows = rows%4==0?rows:rows-2;

        return {cols, rows};
    }

/*========================================================================================
------------------------------------------------------------------------------------------
                            ** MAIN **
------------------------------------------------------------------------------------------
========================================================================================*/
    function init(all=true){
        if(all){
             // create emulation environment
            createScreen();
            window.removeEventListener("keydown",movementHandler);
            window.addEventListener("keydown",movementHandler);

            // initialize graphics
            clearScreen();
            showStart();
        }
       

        // initialize game variables
        SCREEN.playableArea.startPoint = [2,11];
        SCREEN.playableArea.endPoint = [(SCREEN.w-3),(SCREEN.h-2)];

        G.active = false;
        G.acDir = DIRS.RIGHT;
        G.score = 0;
        G.vel = 10;
        G.snakeObj = [
            {pos:[0,0], dir:DIRS.RIGHT, food:false, asset:ASSETS.SNAKE.HEAD},
            {pos:[0,0], dir:DIRS.RIGHT, food:false, asset:ASSETS.SNAKE.BODY},
            {pos:[0,0], dir:DIRS.RIGHT, food:false, asset:ASSETS.SNAKE.TAIL},
        ];

        G.snakeObj[0].pos = SCREEN.playableArea.startPoint;//middlePoint(SCREEN.playableArea.startPoint, SCREEN.playableArea.endPoint);
        G.snakeObj[1].pos = [(G.snakeObj[0].pos[0]-apw(G.snakeObj[0].asset)), G.snakeObj[0].pos[1]];
        G.snakeObj[2].pos = [(G.snakeObj[1].pos[0]-apw(G.snakeObj[1].asset)), G.snakeObj[1].pos[1]];
    }

    // Activated through the event handler
    function startGame(){
        // initialize game UI
        clearScreen();
        showMap();

        // initialize game
        updateScreen();
        G.active = true;
        G.frameTime = 0;

        // start engine
        gameLoop();
    }

    function pauseGame(){
        if(G.pause){
            // Clear top
            clearScreen([0,0], [SCREEN.w-1, tph()+2]);
            
            let text = "Paused";
            let x = Math.floor(SCREEN.w/2)-Math.floor(tpw(text)/2);

            drawText(text,[x,1]);
        }else{
            // Clear top
            clearScreen([0,0], [SCREEN.w-1, tph()+2]);

            // Resume Game
            showMap();
            showScore(G.score);
            drawSnake();
            gameLoop();
        }
        
    }

/*========================================================================================
------------------------------------------------------------------------------------------
                            ** GRAPHIC ENGINE **
------------------------------------------------------------------------------------------
========================================================================================*/
    function drawScreenPixel(p, vis=true){
        if(!document.getElementById(`${p[0]}-${p[1]}`))
            return;

        if(vis)
            document.getElementById(`${p[0]}-${p[1]}`).classList.add("on");
        else
            document.getElementById(`${p[0]}-${p[1]}`).classList.remove("on");
        
    }

    function drawScreenArray(pixelArray, startPoint=[0,0]){
        for(y = 0; y < pixelArray.length; y++) {
            let row = pixelArray[y];

            for(x = 0; x < row.length; x++){
                let el = row[x];

                drawScreenPixel([x+startPoint[0], y+startPoint[1]], el==1?true:false);
            }
        }
    }

    function clearScreen(startPoint = [0,0], endPoint = undefined){
        if(!endPoint)
            endPoint = [SCREEN.w-1, SCREEN.h-1];

        if((endPoint[1]-startPoint[1])<0 || (endPoint[0]-startPoint[0])<0){
            console.log("Error in clearScreen(), end point is smaller than start point.");
            return;
        }

        let arr = Array.from({length:(endPoint[1]-startPoint[1]+1)}, () => Array((endPoint[0]-startPoint[0]+1)).fill(0));

        drawScreenArray(arr, startPoint);
    }

    function drawLine(startPoint, endPoint){  
        //Bresenham’s Line Algorithm
        let [x0,y0] = startPoint;
        let [x1,y1] = endPoint;

        if (!Number.isInteger(x0) || !Number.isInteger(y0) || !Number.isInteger(x1) || !Number.isInteger(y1)) {
            console.log("Error in drawLine(), points must be integers for algorithm to work.");
            return;
        }

        const dx = Math.abs(x1 - x0);
        const dy = Math.abs(y1 - y0);
        const sx = (x0 < x1) ? 1 : -1;
        const sy = (y0 < y1) ? 1 : -1;
        let err = dx - dy;

        while (true) {
            drawScreenPixel([x0, y0]);

            if (x0 === x1 && y0 === y1) break;

            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x0 += sx;
            }
            if (e2 < dx) {
                err += dx;
                y0 += sy;
            }
        }
    }

    function drawAsset(assetArray, startPoint=[0,0], dir=DIRS.RIGHT){
        let res;
        switch (dir) {
            case DIRS.DOWN: res = rotateMatrix90(assetArray); break;
            case DIRS.LEFT: res = rotateMatrix90(rotateMatrix90(assetArray)); break;
            case DIRS.UP:   res = rotateMatrix90(rotateMatrix90(rotateMatrix90(assetArray))); break;
            default:        res = assetArray;
        }
        drawScreenArray(res,startPoint);
    }

    function drawText(text, startPoint=[0,0]){
        const chars = text.toUpperCase().split("").join('|').split("");
        let currentPoint = startPoint;

        for (i=0; i<chars.length; i++){
            let arr = ASSETS.CHAR_MAP[chars[i]];
            drawScreenArray(arr, currentPoint);
            currentPoint = [currentPoint[0]+apw(arr), currentPoint[1]]
        }

    }

/*========================================================================================
------------------------------------------------------------------------------------------
                            ** UI ENGINE **
------------------------------------------------------------------------------------------
========================================================================================*/
    //Globals
    let scorePos;

    //Functions
    function showBorder(borderType){
        switch(borderType){
            case BORDERS.FULL: 
                drawLine([0,0],[(SCREEN.w-1),0]);
                drawLine([(SCREEN.w-1),0],[(SCREEN.w-1), (SCREEN.h-1)]);
                drawLine([0,0],[0, (SCREEN.h-1)]);
                drawLine([0, (SCREEN.h-1)],[(SCREEN.w-1), (SCREEN.h-1)]);

                drawLine([2,2],[(SCREEN.w-3),2]);
                drawLine([(SCREEN.w-3),2],[(SCREEN.w-3), (SCREEN.h-3)]);
                drawLine([2,2],[2, (SCREEN.h-3)]);
                drawLine([2, (SCREEN.h-3)],[(SCREEN.w-3), (SCREEN.h-3)]);
                break;
            case BORDERS.MAP:
                drawLine([0,9],[(SCREEN.w-1),9]);

                drawLine([1,10],[(SCREEN.w-2),10]);
                drawLine([(SCREEN.w-2),10],[(SCREEN.w-2), (SCREEN.h-1)]);
                drawLine([1,10],[1, (SCREEN.h-1)]);
                drawLine([1, (SCREEN.h-1)],[(SCREEN.w-2), (SCREEN.h-1)]);
                break;
        }
    }

    function showStart(){
        let text = "START";
        let spaceAsset = ASSETS.SYMBOLS.SPACE;
        let spaceBetween = 8;
        showBorder(BORDERS.FULL);

        let x = Math.floor(SCREEN.w/2)-Math.floor(tpw(text)/2);
        let y = Math.floor(SCREEN.h/2)-(Math.floor(tph()/2+spaceBetween/2+aph(spaceAsset)/2));

        drawText(text,[x,y]);

        
        x = Math.floor(SCREEN.w/2)-Math.floor(apw(spaceAsset)/2);
        y = y + tph() + spaceBetween; 

        drawAsset(spaceAsset, [x, y]);
    }

    function showMap(score=0){
        let text = "SCORE: "
        showBorder(BORDERS.MAP);

        scorePos = [tpw(text),1];

        drawText(text,[1,1]);
        showScore(score);
    }

    function showScore(score){
        drawText(score.toString(),scorePos)
    }

    function showGameOver(score,winner){
        clearScreen();

        let text1 = winner?"YOU WIN":"GAME OVER";
        let text2 = `SCORE: ${score}`;
        let spaceBetween = 5;
        showBorder(BORDERS.FULL);

        let x = Math.floor(SCREEN.w/2)-Math.floor(tpw(text1)/2);
        let y = Math.floor(SCREEN.h/2)-Math.floor(tph()/2);
        drawText(text1,[x,y]);
        
        x = Math.floor(SCREEN.w/2)-Math.floor(tpw(text2)/2);
        y = y + tph() + spaceBetween; 
        drawText(text2,[x,y]);

        init(false);
    }

/*========================================================================================
------------------------------------------------------------------------------------------
                            ** GAME ENGINE **
------------------------------------------------------------------------------------------
========================================================================================*/
    let rSnake = false;
    let dFood = 1;

    function movementHandler(event){
        const key = event.key.toLowerCase();

        const keyMap={
            "w":DIRS.UP,'arrowup':DIRS.UP,
            "a":DIRS.LEFT,'arrowleft':DIRS.LEFT,
            "s":DIRS.DOWN,'arrowdown':DIRS.DOWN,
            "d":DIRS.RIGHT,'arrowright':DIRS.RIGHT
        }

        console.log(key)

        if(G.active && (keyMap[key]!==undefined)){
            let newDir = keyMap[key];
            if(!invalidMove(G.snakeObj[0].dir, newDir))
                G.acDir=newDir;
        }else if (!G.active && (key==" " || key=="spacebar")){
            startGame();
        }else if (G.active && (key=="escape")){
            G.pause = !G.pause;
            pauseGame();
        }
    }

    function gameLoop(){
        setTimeout(()=>{

            // move snake if in movement frame
            if(G.frameTime%Math.max(1, Math.floor(100/G.vel))==0){
                moveSnake();
                // check collisions
                if(snakeCollision()){
                    showGameOver(G.score,false);
                    G.active=false;
                    return;
                }
                rSnake = true;
            }

            

            // generate food
            if(!G.food.apple){
                if(!generateApple()){
                    showGameOver(G.score,true);
                    G.active=false;
                    return;
                }
                dFood=Math.floor(Math.random() * 4);
            }

            if(!G.food.rat){
                if(randomProbability(G.food.ratTime, FPS*20)){
                    generateRat();
                    dFood=Math.floor(Math.random() * 4);
                    G.food.ratTime = 0;
                }else{
                    G.food.ratTime++;
                } 
            }
            
            // give points for surviving
            if(G.vel>=20 && G.frameTime%FPS==0)
                G.score++;

            G.frameTime++;
            if(G.active && !G.pause){
                gameLoop();
                updateScreen();
            }
        }, ((1/FPS)*1000));
    }

    function moveSnake(){
        const dir = G.acDir;
        let newS = JSON.parse(JSON.stringify(G.snakeObj));
        // move head to next space
        newS[0].pos = movePoint(G.snakeObj[0].pos, 4, dir);
        newS[0].dir = dir;
        newS[0].food = false;

        let body = {pos:newS[0].pos, size:[apw(newS[0].asset),aph(newS[0].asset)]};
        let nBody = {pos:movePoint(body.pos, body.size[0], dir), size: body.size};
        let fBody = {pos:G.food.apple, size:body.size};
        let rBody = {pos:G.food.rat, size:body.size};

        // if next position is food, open mouth
        if((G.food.apple && intersectBody(nBody, fBody)) || (G.food.rat && intersectBody(nBody, rBody))){
            newS[0].asset = ASSETS.SNAKE.HEAD_OPEN;
        }else{
            newS[0].asset = ASSETS.SNAKE.HEAD;
        }

        // if head intersects bounds, move to the opposite end
        if(outOfBounds(body,SCREEN.playableArea)){
            if(newS[0].pos[0]<=SCREEN.playableArea.startPoint[0])
                newS[0].pos[0] = SCREEN.playableArea.endPoint[0]-(apw(newS[0].asset)-1);
            else if(newS[0].pos[0]>=SCREEN.playableArea.endPoint[0])
                newS[0].pos[0] = SCREEN.playableArea.startPoint[0];
            else if(newS[0].pos[1]<=SCREEN.playableArea.startPoint[1])
                newS[0].pos[1] = SCREEN.playableArea.endPoint[1]-(aph(newS[0].asset)-1);
            else if(newS[0].pos[1]>=SCREEN.playableArea.endPoint[1])
                newS[0].pos[1] = SCREEN.playableArea.startPoint[1];
        }

        // if new position intersects with food, eat it
        if((G.food.apple && intersectBody(body, fBody))){
            G.score = Math.floor(G.score + (1*G.mult));
            newS[0].food = true;
            G.vel ++;
            G.mult += 0.5;
            delete G.food.apple;
        }else if((G.food.rat && intersectBody(body, rBody))){
            G.score = Math.floor(G.score + (3*G.mult));
            G.vel += 2;
            G.mult ++;
            newS[0].food = true;
            delete G.food.rat;
        }
        
        /// move rest of body
        for(i=1; i<G.snakeObj.length; i++){
            if(i!=(G.snakeObj.length-1)){
                newS[i].pos = G.snakeObj[i-1].pos;
                newS[i].dir = G.snakeObj[i-1].dir;
                newS[i].food = G.snakeObj[i-1].food;

                // change asset when full
                if(newS[i].food)
                    newS[i].asset = ASSETS.SNAKE.BODY_FULL;
                else
                    newS[i].asset = ASSETS.SNAKE.BODY;
            }else{
                newS[i].pos = G.snakeObj[i-1].pos;
                newS[i].dir = G.snakeObj[i-1].dir;
                newS[i].food = G.snakeObj[i-1].food;

                // if original tail had food
                if(G.snakeObj[i].food){
                    // transform tail into body
                    if(newS[i].food)
                        newS[i].asset = ASSETS.SNAKE.BODY_FULL;
                    else
                        newS[i].asset = ASSETS.SNAKE.BODY;

                    // add a tail
                    newS.push({
                        pos:G.snakeObj[i].pos, 
                        dir:G.snakeObj[i].dir, 
                        food:false, 
                        asset:ASSETS.SNAKE.TAIL});
                }
            }
        }

        // set the new snake to the game object
        G.snakeObj = newS;
    }

    function updateScreen(){
        showScore(G.score);
        if(rSnake){drawSnake();drawFood();rSnake=false}
    }

    function drawSnake(){
        clearScreen(SCREEN.playableArea.startPoint, SCREEN.playableArea.endPoint);

        for(i=0; i<G.snakeObj.length ;i++){
            let seg = G.snakeObj[i];
            drawAsset(seg.asset, seg.pos, seg.dir);
        }
    }

    function snakeCollision(){
        let head = {pos:G.snakeObj[0].pos, size:[apw(G.snakeObj[0].asset),aph(G.snakeObj[0].asset)]};
        let collision = false;

        for(i=1; i<G.snakeObj.length; i++){
            let body = {pos:G.snakeObj[i].pos, size:[apw(G.snakeObj[i].asset),aph(G.snakeObj[i].asset)]};
            if(intersectBody(head,body))
                collision=true;
        }

        return collision;
    }
    
    function drawFood(){
        if(G.food.rat){
            drawAsset(ASSETS.FOOD.RAT, G.food.rat, dFood);
        }

        if(G.food.apple){
            drawAsset(ASSETS.FOOD.APPLE, G.food.apple, dFood);
        }
    }

    function generateApple(){
        let pos = generateFood();
        if(!pos) return false;
        G.food.apple = pos;
        return true
    }

    function generateRat(){
        let pos = generateFood();
        if(pos) G.food.rat = pos;
        return true
    }

    function generateFood(){
        let points = [];

        G.snakeObj.forEach((el)=>{
            points.push(el.pos);
        });

        if(G.food.rat)
            points.push(G.food.rat);
        
        if(G.food.apple)
            points.push(G.food.apple);

        return randomPointRestricted(SCREEN.playableArea, points, 4);
    }

/*========================================================================================
------------------------------------------------------------------------------------------
                            ** UTILS **
------------------------------------------------------------------------------------------
========================================================================================*/
    function rotateMatrix90(assetMatrix){
        let rows = assetMatrix.length;
        let cols = assetMatrix[0].length;
        let res = [];

        for (let j = 0; j < cols; j++) {
            res[j] = [];
            for (let i = rows - 1; i >= 0; i--) {
                res[j].push(assetMatrix[i][j]);
            }
        }

        return res;
    }

    function tpw(text){
        const chars = text.toUpperCase().split("").join('|').split("");
        let tot = 0;

        for (i=0; i<chars.length; i++)
            tot = tot + ASSETS.CHAR_MAP[chars[i]][0].length;
        
        return tot;
    }

    function tph(){
        return ASSETS.CHAR_MAP.height;
    }

    function apw(assetArray){
        return assetArray[0].length;
    }

    function aph(assetArray){
        return assetArray.length;
    }

    function movePoint(point, dis, dir){
        let res;
        dis = Math.abs(dis);
        switch(dir){
            case DIRS.LEFT:  res=[point[0]-dis, point[1]]; break;
            case DIRS.RIGHT: res=[point[0]+dis, point[1]]; break;
            case DIRS.UP:    res=[point[0], point[1]-dis]; break;
            case DIRS.DOWN:  res=[point[0], point[1]+dis]; break;
        }

        return res;
    }

    function middlePoint(point1, point2){
        let [x1,y1] = point1;
        let [x2,y2] = point2;

        if (!Number.isInteger(x1) || !Number.isInteger(y1) || !Number.isInteger(x2) || !Number.isInteger(y2)) {
            console.log("Error in drawLine(), points must be integers for algorithm to work.");
            return;
        }

        return [
            Math.floor((x1 + x2) / 2),
            Math.floor((y1 + y2) / 2)
        ];
    }

    function invalidMove(oldDir, newDir){
        if(oldDir==newDir)
            return true;

        if(
            ((oldDir==DIRS.UP)&&(newDir==DIRS.DOWN)) ||
            ((oldDir==DIRS.DOWN)&&(newDir==DIRS.UP)) ||
            ((oldDir==DIRS.LEFT)&&(newDir==DIRS.RIGHT)) ||
            ((oldDir==DIRS.RIGHT)&&(newDir==DIRS.LEFT))
        
        )
            return true;

        return false;
    }

    /**
     * 
     * @param {pos:[x,y], size:[w,h]} body 
     * @param {startPoint[x,y], endPoint[x,y]} bounds 
     */
    function outOfBounds(body, bounds){
        const [bx, by] = body.pos;
        const [bw, bh] = body.size;
        const [startX, startY] = bounds.startPoint;
        const [endX, endY] = bounds.endPoint;

        const withinX = bx >= startX && (bx + bw - 1) <= endX;
        const withinY = by >= startY && (by + bh - 1) <= endY;

        return !(withinX && withinY);
    }

    /**
     * 
     * @param {pos:[x,y], size[w,h]} body1 
     * @param {pos:[x,y], size[w,h]} body2 
     */
    function intersectBody(body1, body2){
        const [x1, y1] = body1.pos;
        const [w1, h1] = body1.size;

        const [x2, y2] = body2.pos;
        const [w2, h2] = body2.size;

        const noOverlap = 
                x1 + w1 <= x2 || 
                x2 + w2 <= x1 ||
                y1 + h1 <= y2 || 
                y2 + h2 <= y1;

        return !noOverlap;
    }

    function randomPointRestricted(area, restriction, size){
        const [startX, startY] = area.startPoint;
        const [endX, endY] = area.endPoint;

        const taken = new Set(restriction.map(([x, y]) => `${x},${y}`));
        const available = [];

        for (let y = startY; y <= endY - size + 1; y += size) {
            for (let x = startX; x <= endX - size + 1; x += size) {
                if (!taken.has(`${x},${y}`)) {
                    available.push([x, y]);
                }
            }
        }

        if (available.length === 0) return null;

        delete taken;

        return available[Math.floor(Math.random() * available.length)];
    }

    function randomProbability(time, maxTime){
        // exponentially reach 1 the higher the time, maxTime indicate when probability is 100%
        let prob = 1 / (1+Math.exp(-0.1*(time-maxTime/2)));
        // random between 0 and 1
        return Math.random() < prob;
    }