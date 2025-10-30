// 測驗系統變數
let quizTable; // 儲存從 CSV 載入的 p5.Table 物件
let questions = []; // 儲存處理後的題目物件陣列
let currentQuestionIndex = 0;
let score = 0;
let quizState = 'LOADING'; // 狀態機: LOADING, QUIZ, RESULT, ERROR
let selectedOption = -1; // -1: 未選, 0: A, 1: B, 2: C
let feedbackMessage = '';

// 游標特效變數
let trail = []; // 游標拖尾效果的座標陣列
const MAX_TRAIL_LENGTH = 15;

/**
 * 預載入：載入 CSV 檔案
 */
function preload() {
    // 必須使用 loadTable 函式來載入 CSV
    // 'csv': 檔案格式為 CSV
    // 'header': 檔案有標頭列
    quizTable = loadTable('questions.csv', 'csv', 'header');
}

/**
 * 設置：只執行一次
 */
function setup() {
    createCanvas(800, 600);
    textAlign(CENTER, CENTER);
    textSize(20);

    // 處理載入的 CSV 資料
    if (quizTable.getRowCount() > 0) {
        for (let r = 0; r < quizTable.getRowCount(); r++) {
            let row = quizTable.getRow(r);
            questions.push({
                question: row.getString('question'),
                options: [
                    row.getString('optionA'),
                    row.getString('optionB'),
                    row.getString('optionC')
                ],
                // 確保正確答案是數字
                correct: row.getNum('correct') 
            });
        }
        quizState = 'QUIZ'; // 載入完成，進入測驗狀態
    } else {
        quizState = 'ERROR'; // 載入失敗或檔案為空
    }
}

/**
 * 繪圖迴圈
 */
function draw() {
    background(240);
    
    // 繪製游標拖尾特效 (所有狀態都可見)
    drawCursorTrail();

    switch (quizState) {
        case 'LOADING':
            drawLoadingScreen();
            break;
        case 'QUIZ':
            drawQuizScreen();
            break;
        case 'RESULT':
            drawResultScreen();
            break;
        case 'ERROR':
            drawErrorScreen();
            break;
    }
}

/**
 * 滑鼠點擊事件處理
 */
function mouseClicked() {
    if (quizState === 'QUIZ' && selectedOption === -1) {
        // 檢查是否點擊選項
        let optionHeight = 60;
        let startY = height / 2;
        let padding = 10;
        
        for (let i = 0; i < 3; i++) {
            let y = startY + i * (optionHeight + padding);
            // 假設選項區域為 (width/2 - 200, y, 400, optionHeight)
            if (mouseX > width / 2 - 200 && mouseX < width / 2 + 200 &&
                mouseY > y && mouseY < y + optionHeight) {
                
                selectedOption = i; // 標記選取的選項
                checkAnswer(); // 檢查答案並給予回饋
                return;
            }
        }
    } else if (quizState === 'QUIZ' && selectedOption !== -1) {
        // 如果已作答，點擊切換到下一題
        nextQuestion();
    } else if (quizState === 'RESULT') {
        // 結果畫面，點擊重置測驗
        resetQuiz();
    }
}

/**
 * 繪製游標拖尾特效
 */
function drawCursorTrail() {
    // 將當前滑鼠位置加入拖尾陣列
    trail.push({x: mouseX, y: mouseY});
    // 限制拖尾長度
    if (trail.length > MAX_TRAIL_LENGTH) {
        trail.shift();
    }

    noFill();
    for (let i = 0; i < trail.length; i++) {
        let pos = trail[i];
        let diameter = map(i, 0, trail.length - 1, 5, 20); // 尾巴直徑變小
        let alpha = map(i, 0, trail.length - 1, 50, 200); // 尾巴透明度變淡
        
        // 根據當前分數或狀態改變顏色，作為隱藏的特效
        let r, g, b;
        if (quizState === 'RESULT') {
             // 根據分數高低顯示不同顏色
             let goodScore = score >= questions.length * 0.7;
             r = goodScore ? 50 : 255;
             g = goodScore ? 200 : 100;
             b = goodScore ? 255 : 100;
        } else {
             // 測驗中預設顏色
             r = 100; g = 150; b = 255;
        }

        stroke(r, g, b, alpha);
        strokeWeight(2);
        ellipse(pos.x, pos.y, diameter, diameter);
    }
}

/**
 * 繪製單個選項按鈕 (包含點選特效)
 *
 * ***【重要修正】***
 * 將第一個參數 'text' 更名為 'optionText'，避免與 p5.js 的全域 text() 函式衝突。
 * * @param {string} optionText 選項文字
 * @param {number} x X 座標
 * @param {number} y Y 座標
 * @param {number} w 寬度
 * @param {number} h 高度
 * @param {number} index 選項索引 (0, 1, 2)
 */
function drawOption(optionText, x, y, w, h, index) { // 👈 修正: text -> optionText
    let current = questions[currentQuestionIndex];
    let isHover = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
    
    // 預設顏色
    let rectColor = color(255);
    let textColor = color(50);
    
    // 選項特效：滑鼠懸停
    if (isHover && selectedOption === -1) {
        rectColor = color(200, 220, 255);
        cursor(HAND); // 更改游標為手型
    } else if (selectedOption === -1) {
        cursor(ARROW); // 預設游標
    }

    // 作答後的回饋特效
    if (selectedOption !== -1) {
        cursor(ARROW);
        if (index === current.correct) {
            // 正確答案 (綠色)
            rectColor = color(150, 255, 150);
        } else if (index === selectedOption) {
            // 錯誤選取 (紅色)
            rectColor = color(255, 150, 150);
        }
    }
    
    // 繪製按鈕
    fill(rectColor);
    stroke(100);
    rect(x, y, w, h, 10); // 圓角矩形

    // 繪製文字
    fill(textColor);
    text(optionText, x + w / 2, y + h / 2); // 👈 修正: text -> optionText
    
    // 選取選項時的動態「波動」特效
    if (index === selectedOption && selectedOption !== -1) {
        let waveTime = millis() * 0.005;
        let waveSize = sin(waveTime) * 5 + 5; // 5到10之間的波動
        noFill();
        strokeWeight(waveSize);
        stroke(255, 150); // 白色半透明
        rect(x, y, w, h, 10);
    }
}

/**
 * 繪製測驗畫面
 */
function drawQuizScreen() {
    let current = questions[currentQuestionIndex];
    
    // 繪製題目
    fill(50);
    textSize(24);
    text(`問題 ${currentQuestionIndex + 1} / ${questions.length}:`, width / 2, height / 4 - 30);
    textSize(28);
    text(current.question, width / 2, height / 4 + 20);

    // 繪製選項
    let optionHeight = 60;
    let startY = height / 2;
    let padding = 10;
    
    for (let i = 0; i < current.options.length; i++) {
        let y = startY + i * (optionHeight + padding);
        // 傳遞選項文字 (current.options[i]) 給 drawOption
        drawOption(current.options[i], width / 2 - 200, y, 400, optionHeight, i);
    }

    // 繪製作答回饋訊息
    if (selectedOption !== -1) {
        textSize(24);
        fill(currentQuestionIndex < questions.length ? 50 : 150, 50, 200);
        text(feedbackMessage, width / 2, height - 80);
        
        // 提示下一題
        textSize(18);
        fill(100);
        text("點擊繼續...", width / 2, height - 40);
    }
}

/**
 * 檢查答案並更新分數和回饋
 */
function checkAnswer() {
    let current = questions[currentQuestionIndex];
    if (selectedOption === current.correct) {
        score++;
        feedbackMessage = "✅ 答對了！太棒了！";
    } else {
        feedbackMessage = "❌ 答錯了。正確答案是 " + current.options[current.correct] + "。";
    }
}

/**
 * 切換到下一題或結果畫面
 */
function nextQuestion() {
    currentQuestionIndex++;
    selectedOption = -1; // 重置選項
    feedbackMessage = '';
    
    if (currentQuestionIndex >= questions.length) {
        quizState = 'RESULT'; // 測驗結束
    }
}

/**
 * 繪製結果畫面（動態回饋動畫）
 */
function drawResultScreen() {
    let finalScore = score;
    let totalQuestions = questions.length;
    let percentage = (finalScore / totalQuestions);

    let message = "";
    let colorA, colorB;
    let animationSpeed = frameCount * 0.05;

    // 根據成績產生不同的動畫和訊息
    if (percentage >= 0.8) {
        // 稱讚的畫面：高分 (例如：紙屑/星星雨)
        message = `🎉 恭喜你！得了 ${finalScore} / ${totalQuestions} 分！你真是太厲害了！`;
        colorA = color(255, 200, 50); // 金色
        colorB = color(255, 100, 200); // 粉色
        drawConfetti(colorA, colorB, 50);

    } else if (percentage >= 0.5) {
        // 中等成績：鼓勵的畫面 (例如：溫和的脈衝波)
        message = `👍 幹得不錯！得了 ${finalScore} / ${totalQuestions} 分。繼續努力！`;
        colorA = color(100, 150, 255); // 藍色
        colorB = color(150, 255, 100); // 綠色
        drawPulse(colorA, 100, 50);

    } else {
        // 低分：更強烈的鼓勵 (例如：向上箭頭或小火焰)
        message = `💪 加油！得了 ${finalScore} / ${totalQuestions} 分。下次會更好！`;
        colorA = color(255, 150, 100); // 橘色
        colorB = color(200, 100, 255); // 紫色
        drawEncouragementArrows(colorA, 5);
    }

    // 繪製總結文字
    fill(50);
    textSize(28);
    text(message, width / 2, height / 3);
    
    // 繪製重置提示
    textSize(20);
    fill(100);
    text("點擊任意處重新開始測驗", width / 2, height - 100);
}

/**
 * 繪製紙屑/星星雨動畫 (高分)
 * @param {p5.Color} color1 顏色 1
 * @param {p5.Color} color2 顏色 2
 * @param {number} count 數量
 */
let confetti = [];
function drawConfetti(color1, color2, count) {
    if (confetti.length < count) {
        // 隨機產生紙屑
        confetti.push({
            x: random(width),
            y: random(-height, 0),
            speed: random(1, 5),
            color: random() > 0.5 ? color1 : color2,
            size: random(5, 15),
            rotation: random(TWO_PI)
        });
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
        let p = confetti[i];
        
        // 更新位置
        p.y += p.speed;
        p.rotation += 0.05;

        // 繪製紙屑 (旋轉矩形模擬)
        push();
        translate(p.x, p.y);
        rotate(p.rotation);
        fill(p.color);
        noStroke();
        rect(0, 0, p.size, p.size / 2);
        pop();

        // 移除超出畫布的紙屑
        if (p.y > height) {
            confetti.splice(i, 1);
        }
    }
}

/**
 * 繪製溫和的脈衝波動畫 (中等成績)
 * @param {p5.Color} baseColor 基底顏色
 * @param {number} maxRadius 最大半徑
 * @param {number} speed 速度
 */
function drawPulse(baseColor, maxRadius, speed) {
    let t = (millis() * 0.001 * speed) % 100; // 0 到 100 之間循環
    let radius = map(t, 0, 100, 0, maxRadius);
    let alpha = map(t, 0, 100, 200, 0); // 隨著半徑擴大而變透明

    noFill();
    stroke(red(baseColor), green(baseColor), blue(baseColor), alpha);
    strokeWeight(10);
    
    // 繪製兩個不同速度的脈衝波
    ellipse(width / 2, height / 2, radius * 2, radius * 2);
    
    let t2 = (millis() * 0.001 * speed + 50) % 100;
    let radius2 = map(t2, 0, 100, 0, maxRadius * 1.5);
    let alpha2 = map(t2, 0, 100, 200, 0);
    stroke(red(baseColor), green(baseColor), blue(baseColor), alpha2);
    strokeWeight(5);
    ellipse(width / 2, height / 2, radius2 * 2, radius2 * 2);
}

/**
 * 繪製向上鼓勵箭頭動畫 (低分)
 * @param {p5.Color} color 顏色
 * @param {number} count 箭頭數量
 */
function drawEncouragementArrows(color, count) {
    for (let i = 0; i < count; i++) {
        let x = width / 2 + (i - (count - 1) / 2) * 80;
        let speed = 2 + (i % 2) * 1; // 錯開速度
        let yOffset = (frameCount * speed) % (height / 2); // 循環移動
        
        // 箭頭的主體 Y 座標
        let arrowY = height * 0.7 - yOffset;
        let alpha = map(arrowY, height * 0.7, height * 0.7 - height / 2, 255, 0);

        fill(red(color), green(color), blue(color), alpha);
        noStroke();

        // 繪製三角形箭頭
        push();
        translate(x, arrowY);
        triangle(-20, 0, 20, 0, 0, -40); // 尖端向上
        rect(-5, 0, 10, 50); // 箭頭的柄
        pop();
    }
}


/**
 * 重置測驗狀態
 */
function resetQuiz() {
    currentQuestionIndex = 0;
    score = 0;
    selectedOption = -1;
    feedbackMessage = '';
    confetti = []; // 清空紙屑
    quizState = 'QUIZ';
}

/**
 * 繪製載入畫面
 */
function drawLoadingScreen() {
    fill(50);
    textSize(32);
    text("載入題庫中...", width / 2, height / 2);
}

/**
 * 繪製錯誤畫面
 */
function drawErrorScreen() {
    fill(200, 50, 50);
    textSize(32);
    text("⚠️ 題庫載入失敗或為空！請檢查 questions.csv 檔案。", width / 2, height / 2);
}