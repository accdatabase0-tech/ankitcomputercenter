 // JavaScript (inline for blogger)
    // Replace WEB_APP_URL with your Apps Script Web App URL
    const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwxYSjsJ-Q5FG_Ci6B8uz-c6pe3ABZNPl9igxZCI8J8SWewiwvUZa3qnZFoHrH15WLF/exec';

    const initialQuestions = [
      { q: "कौन-सा सॉफ्टवेयर कम्प्यूटर के स्टार्ट होने पर कम्प्यूटर प्रणाली का नियन्त्रण करता है?\nWhich software controls the computer system when the computer starts up?", options: ["कम्पाइलर/Compiler","एप्लीकेशन सॉफ्टवेयर/Application software","ऑपरेटिंग सिस्टम/Operating System","इनमें से कोई नहीं/None of these"], ans: "ऑपरेटिंग सिस्टम/Operating System" },
      { q: "कम्प्यूटर की लाइट जलने के बाद ROM से कम्प्यूटर की मुख्य मेमोरी में लोड होने की प्रक्रिया को क्या कहते हैं?\nAfter the computer lights up, the ROM is loaded into the main memory of the computer, this process is called:", options: ["एप्लीकेशन्स/Applications","सिस्टम/System","स्ट्रैप/Strap","बूटिंग/Booting"], ans: "बूटिंग/Booting" },
      { q: "ऑपरेटिंग सिस्टम का क्या कार्य है?\nWhat is the function of the operating system?", options: ["प्रोसेसिंग प्रबन्धन/Processing management","मेमोरी प्रबन्धन/Memory management","फाइल प्रबन्धन/File Management","ये सभी/All of these"], ans: "ये सभी/All of these" }
    ];

    // UI refs
    const playerForm = document.getElementById('player-form');
    const playerNameInput = document.getElementById('player-name');
    const playerMobileInput = document.getElementById('player-mobile');
    const startQuizBtn = document.getElementById('start-quiz-btn');

    const quizControls = document.getElementById('quiz-controls');
    const quizBox = document.getElementById('quiz-box');
    const resultBox = document.getElementById('result-box');
    const questionElement = document.getElementById('question-text');
    const optionsElement = document.getElementById('options-container');
    const nextButton = document.getElementById('next-button');
    const questionCountElement = document.getElementById('question-count');
    const timerElement = document.getElementById('timer');

    // State
    let currentQuestions = [...initialQuestions];
    let currentQuestionIndex = 0;
    let score = 0;
    let startTime = null;
    let endTime = null;
    let participant = { name: '', mobile: '' };
    let activeSeconds = 0, timerInterval = null, lastTick = null;
    let reloadScheduled = false;

    // Helper: format timer
    function updateTimerDisplay() {
      const mins = Math.floor(activeSeconds/60).toString().padStart(2,'0');
      const secs = (activeSeconds%60).toString().padStart(2,'0');
      timerElement.textContent = 'समय: ' + mins + ':' + secs;
    }

    // Timer
    function startTimer() {
      lastTick = Date.now();
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        const now = Date.now();
        const diff = now - lastTick;
        if (diff >= 1000) {
          activeSeconds += Math.floor(diff/1000);
          lastTick = now;
          updateTimerDisplay();
        }
      }, 500);
    }
    function stopTimer() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }

    // Load question
    function loadQuestion() {
      if (currentQuestionIndex >= currentQuestions.length) { showResult(); return; }
      const currentQ = currentQuestions[currentQuestionIndex];
      const currentQNumber = currentQuestionIndex + 1;
      questionCountElement.textContent = `प्रश्न ${currentQNumber} / ${currentQuestions.length}`;
      questionElement.textContent = currentQ.q;
      optionsElement.innerHTML = '';
      currentQ.options.forEach(option => {
        const btn = document.createElement('button');
        btn.textContent = option;
        btn.className = 'btn';
        btn.addEventListener('click', () => checkAnswer(btn, option, currentQ.ans));
        optionsElement.appendChild(btn);
      });
      nextButton.style.display = 'none';
      nextButton.textContent = (currentQuestionIndex === currentQuestions.length - 1) ? 'सबमिट' : 'अगला प्रश्न';
    }

    // Check answer
    function checkAnswer(selectedButton, selectedOption, correctAnswer) {
      selectedButton.classList.add(selectedOption === correctAnswer ? 'correct' : 'incorrect');
      Array.from(optionsElement.children).forEach(btn => {
        btn.disabled = true;
        if (btn.textContent === correctAnswer) btn.classList.add('correct');
      });
      if (selectedOption === correctAnswer) score++;
      nextButton.style.display = 'block';
    }

    // Next / Submit handler
    nextButton.addEventListener('click', () => {
      if (currentQuestionIndex === currentQuestions.length - 1) {
        showResult();
      } else {
        currentQuestionIndex++;
        loadQuestion();
      }
    });

    // Show result and send to sheet
    function showResult() {
      endTime = new Date().toISOString();
      stopTimer();
      quizBox.style.display = 'none';
      quizControls.style.display = 'none';
      resultBox.style.display = 'block';
      nextButton.style.display = 'none';
      resultBox.innerHTML = '';
      const scoreHeading = document.createElement('h3');
      scoreHeading.textContent = `आपका स्कोर: ${score} / ${currentQuestions.length}`;
      resultBox.appendChild(scoreHeading);
      const meta = document.createElement('p');
      meta.textContent = `सक्रिय समय: ${Math.floor(activeSeconds/60)} मिनट ${activeSeconds%60} सेकंड`;
      resultBox.appendChild(meta);
      const payload = {
        name: participant.name,
        mobile: participant.mobile,
        startTime: startTime,
        endTime: endTime,
        activeSeconds: activeSeconds,
        score: `${score} / ${currentQuestions.length}`
      };
      const qs = new URLSearchParams(payload).toString();
      const url = WEB_APP_URL + '?' + qs;
      fetch(url, { method: 'GET', mode: 'cors' })
        .then(r => r.json().catch(()=>({})))
        .then(() => {
          const p = document.createElement('p'); p.textContent = 'परिणाम सुरक्षित कर दिए गए हैं'; resultBox.appendChild(p);
        })
        .catch(() => {
          const p = document.createElement('p'); p.textContent = 'परिणाम भेजने में त्रुटि हुई'; resultBox.appendChild(p);
        });
    }

    // Start quiz
    startQuizBtn.addEventListener('click', () => {
      const name = (playerNameInput.value||'').trim();
      const mobile = (playerMobileInput.value||'').trim();
      if (!name) { alert('कृपया नाम दर्ज करें'); return; }
      if (!/^\d{10}$/.test(mobile)) { alert('कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें'); return; }
      participant.name = name; participant.mobile = mobile;
      startTime = new Date().toISOString();
      playerForm.style.display = 'none';
      quizControls.style.display = 'block';
      quizBox.style.display = 'block';
      resultBox.style.display = 'none';
      currentQuestions = [...initialQuestions];
      currentQuestionIndex = 0; score = 0; activeSeconds = 0; reloadScheduled = false;
      startTimer(); loadQuestion();
    });

    // Reload-on-switch to reset if user switches app/window
    function scheduleReload() {
      if (reloadScheduled) return;
      reloadScheduled = true;
      setTimeout(() => { try { location.reload(); } catch(e){} }, 300);
    }
    document.addEventListener('visibilitychange', ()=>{ if (document.hidden) scheduleReload(); });
    window.addEventListener('blur', ()=> scheduleReload());
    window.addEventListener('pagehide', ()=> scheduleReload());

    // Prevent blogger from mangling scripts that expect same-origin navigation
    // End of script
