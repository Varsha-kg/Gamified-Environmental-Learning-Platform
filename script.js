script.js ----                                                                                                                                                                                                                                      // Game Engine for EcoLearn Platform
class GameEngine {
    constructor() {
        this.currentGame = null;
        this.gameState = {
            score: 0,
            timeLeft: 60,
            lives: 3,
            coins: 1500,
            level: 5,
            badges: 12,
            health: 3,
            gamesPlayed: 0,
            correctAnswers: 0,
            currentStreak: 0,
            achievements: []
        };
        
        this.games = {
            quiz: {
                name: "Quick Quiz",
                difficulty: "Medium",
                questions: this.getQuizQuestions(),
                currentQuestion: 0
            },
            recycle: {
                name: "Recycle Sort",
                difficulty: "Easy",
                items: this.getRecycleItems(),
                score: 0
            },
            match: {
                name: "Eco Match",
                difficulty: "Medium",
                pairs: this.getMatchPairs(),
                flippedCards: [],
                matchedPairs: 0
            },
            trivia: {
                name: "Eco Trivia",
                difficulty: "Hard",
                questions: this.getTriviaQuestions(),
                currentQuestion: 0
            }
        };
        
        this.initialize();
    }
    
    initialize() {
        this.loadGameState();
        this.updateUI();
        this.setupEventListeners();
        this.loadBadges();
        this.loadLeaderboard();
    }
    
    setupEventListeners() {
        // Play buttons for each game
        document.querySelectorAll('.play-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const game = e.target.dataset.game;
                this.startGame(game);
                this.playSound('click');
            });
        });
        
        // Game control buttons
        document.getElementById('pauseGame').addEventListener('click', () => this.pauseGame());
        document.getElementById('hintBtn').addEventListener('click', () => this.useHint());
        document.getElementById('restartGame').addEventListener('click', () => this.restartGame());
        
        // Shop buttons
        document.querySelectorAll('.buy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const item = e.target.dataset.item;
                this.buyItem(item);
            });
        });
        
        // Level up button
        document.getElementById('levelUpBtn').addEventListener('click', () => this.levelUp());
        
        // Info buttons
        document.getElementById('howToPlay').addEventListener('click', () => this.showHowToPlay());
        document.getElementById('viewStats').addEventListener('click', () => this.showStats());
        document.getElementById('resetProgress').addEventListener('click', () => this.resetProgress());
        
        // Refresh leaderboard
        document.getElementById('refreshLeaderboard').addEventListener('click', () => this.loadLeaderboard());
        
        // Close modals
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.game-modal');
                this.closeModal(modal);
            });
        });
    }
    
    // Game Management
    startGame(gameType) {
        this.currentGame = gameType;
        this.gameState.score = 0;
        this.gameState.timeLeft = 60;
        this.gameState.lives = 3;
        
        // Update UI
        document.getElementById('currentGameTitle').textContent = this.games[gameType].name;
        this.updateGameUI();
        
        // Clear previous game content
        const gameArea = document.getElementById('gameContent');
        gameArea.innerHTML = '';
        
        // Load specific game
        switch(gameType) {
            case 'quiz':
                this.loadQuizGame();
                break;
            case 'recycle':
                this.loadRecycleGame();
                break;
            case 'match':
                this.loadMatchGame();
                break;
            case 'trivia':
                this.loadTriviaGame();
                break;
        }
        
        // Start timer
        this.startTimer();
        
        // Update games played
        this.gameState.gamesPlayed++;
        document.getElementById('games-played').textContent = this.gameState.gamesPlayed;
    }
    
    updateGameUI() {
        document.getElementById('gameScore').textContent = this.gameState.score;
        document.getElementById('gameTimer').textContent = this.gameState.timeLeft;
        document.getElementById('gameLives').textContent = this.gameState.lives;
    }
    
    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        this.timerInterval = setInterval(() => {
            this.gameState.timeLeft--;
            document.getElementById('gameTimer').textContent = this.gameState.timeLeft;
            
            if (this.gameState.timeLeft <= 0) {
                this.endGame(false, "Time's up!");
            }
        }, 1000);
    }
    
    pauseGame() {
        if (this.isPaused) {
            this.isPaused = false;
            this.startTimer();
            document.getElementById('pauseGame').innerHTML = '<i class="fas fa-pause"></i> Pause';
        } else {
            this.isPaused = true;
            clearInterval(this.timerInterval);
            document.getElementById('pauseGame').innerHTML = '<i class="fas fa-play"></i> Resume';
        }
    }
    
    useHint() {
        if (this.gameState.coins >= 50) {
            this.gameState.coins -= 50;
            this.updateUI();
            
            switch(this.currentGame) {
                case 'quiz':
                    this.provideQuizHint();
                    break;
                case 'match':
                    this.provideMatchHint();
                    break;
            }
            
            this.showNotification("Hint used! -50 coins", "info");
            this.playSound('coin');
        } else {
            this.showNotification("Not enough coins!", "error");
        }
    }
    
    restartGame() {
        if (this.currentGame) {
            this.startGame(this.currentGame);
        }
    }
    
    endGame(isWin, message) {
        clearInterval(this.timerInterval);
        
        // Calculate rewards
        const baseReward = isWin ? 200 : 50;
        const timeBonus = Math.floor(this.gameState.timeLeft / 10) * 20;
        const streakBonus = this.gameState.currentStreak * 25;
        const totalReward = baseReward + timeBonus + streakBonus;
        
        // Update game state
        if (isWin) {
            this.gameState.coins += totalReward;
            this.gameState.currentStreak++;
            
            // Check for level up
            if (this.gameState.score > 1000) {
                this.gameState.level++;
                this.showNotification(`Level Up! You're now level ${this.gameState.level}`, "success");
            }
        } else {
            this.gameState.currentStreak = 0;
            this.gameState.lives--;
        }
        
        // Update UI
        this.updateUI();
        document.getElementById('streak-counter').textContent = this.gameState.currentStreak;
        
        // Show results modal
        this.showResults(isWin, message, totalReward);
    }
    
    // Game Implementations
    loadQuizGame() {
        const game = this.games.quiz;
        game.currentQuestion = 0;
        
        const gameArea = document.getElementById('gameContent');
        gameArea.innerHTML = `
            <div class="quiz-container">
                <div class="quiz-progress">
                    Question <span id="currentQuestion">1</span> of <span id="totalQuestions">${game.questions.length}</span>
                </div>
                <div class="quiz-question" id="quizQuestion">
                    ${game.questions[0].question}
                </div>
                <div class="quiz-options" id="quizOptions">
                    ${game.questions[0].options.map((opt, index) => `
                        <button class="option-btn" data-index="${index}">
                            <span class="option-number">${String.fromCharCode(65 + index)}</span>
                            ${opt}
                        </button>
                    `).join('')}
                </div>
                <button class="quiz-submit" id="submitQuiz">Submit Answer</button>
            </div>
        `;
        
        // Add event listeners for quiz
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
                e.target.closest('.option-btn').classList.add('selected');
            });
        });
        
        document.getElementById('submitQuiz').addEventListener('click', () => this.checkQuizAnswer());
    }
    
    checkQuizAnswer() {
        const selected = document.querySelector('.option-btn.selected');
        if (!selected) {
            this.showNotification("Please select an answer!", "error");
            return;
        }
        
        const game = this.games.quiz;
        const selectedIndex = parseInt(selected.dataset.index);
        const isCorrect = selectedIndex === game.questions[game.currentQuestion].correct;
        
        if (isCorrect) {
            selected.classList.add('correct');
            this.gameState.score += 100;
            this.gameState.correctAnswers++;
            document.getElementById('correct-answers').textContent = this.gameState.correctAnswers;
            this.playSound('correct');
            
            setTimeout(() => {
                game.currentQuestion++;
                
                if (game.currentQuestion < game.questions.length) {
                    this.loadNextQuizQuestion();
                } else {
                    this.endGame(true, "Quiz completed!");
                }
            }, 1500);
        } else {
            selected.classList.add('wrong');
            document.querySelectorAll('.option-btn')[game.questions[game.currentQuestion].correct].classList.add('correct');
            this.gameState.lives--;
            this.playSound('wrong');
            
            setTimeout(() => {
                if (this.gameState.lives > 0) {
                    game.currentQuestion++;
                    
                    if (game.currentQuestion < game.questions.length) {
                        this.loadNextQuizQuestion();
                    } else {
                        this.endGame(false, "Quiz failed!");
                    }
                } else {
                    this.endGame(false, "No lives left!");
                }
            }, 2000);
        }
        
        this.updateGameUI();
    }
    
    loadNextQuizQuestion() {
        const game = this.games.quiz;
        const question = game.questions[game.currentQuestion];
        
        document.getElementById('currentQuestion').textContent = game.currentQuestion + 1;
        document.getElementById('quizQuestion').textContent = question.question;
        
        const optionsHTML = question.options.map((opt, index) => `
            <button class="option-btn" data-index="${index}">
                <span class="option-number">${String.fromCharCode(65 + index)}</span>
                ${opt}
            </button>
        `).join('');
        
        document.getElementById('quizOptions').innerHTML = optionsHTML;
        
        // Re-add event listeners
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
                e.target.closest('.option-btn').classList.add('selected');
            });
        });
    }
    
    loadRecycleGame() {
        const game = this.games.recycle;
        game.score = 0;
        
        const gameArea = document.getElementById('gameContent');
        gameArea.innerHTML = `
            <div class="recycle-game">
                <h3>Sort the waste into correct bins</h3>
                <div class="bins-container">
                    <div class="bin" data-type="plastic">
                        <div class="bin-title">♻️ Plastic</div>
                        <div class="bin-content"></div>
                    </div>
                    <div class="bin" data-type="paper">
                        <div class="bin-title">📄 Paper</div>
                        <div class="bin-content"></div>
                    </div>
                    <div class="bin" data-type="glass">
                        <div class="bin-title">🥛 Glass</div>
                        <div class="bin-content"></div>
                    </div>
                    <div class="bin" data-type="organic">
                        <div class="bin-title">🍎 Organic</div>
                        <div class="bin-content"></div>
                    </div>
                </div>
                <div class="items-container" id="itemsContainer">
                    ${game.items.map(item => `
                        <div class="draggable-item" data-type="${item.type}" draggable="true">
                            ${item.name}
                        </div>
                    `).join('')}
                </div>
                <div class="recycle-score">
                    Sorted: <span id="sortedCount">0</span> / ${game.items.length}
                </div>
            </div>
        `;
        
        this.setupDragAndDrop();
    }
    
    setupDragAndDrop() {
        const items = document.querySelectorAll('.draggable-item');
        const bins = document.querySelectorAll('.bin');
        
        items.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', item.dataset.type);
                item.classList.add('dragging');
            });
            
            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
            });
        });
        
        bins.forEach(bin => {
            bin.addEventListener('dragover', (e) => {
                e.preventDefault();
                bin.classList.add('active');
            });
            
            bin.addEventListener('dragleave', () => {
                bin.classList.remove('active');
            });
            
            bin.addEventListener('drop', (e) => {
                e.preventDefault();
                bin.classList.remove('active');
                
                const itemType = e.dataTransfer.getData('text/plain');
                const binType = bin.dataset.type;
                
                if (itemType === binType) {
                    // Correct placement
                    const item = document.querySelector(`.draggable-item[data-type="${itemType}"]:not(.sorted)`);
                    if (item) {
                        item.classList.add('sorted');
                        item.style.opacity = '0.5';
                        item.style.pointerEvents = 'none';
                        
                        this.gameState.score += 50;
                        this.games.recycle.score++;
                        
                        // Check if all items are sorted
                        const sortedCount = document.querySelectorAll('.draggable-item.sorted').length;
                        document.getElementById('sortedCount').textContent = sortedCount;
                        
                        if (sortedCount === this.games.recycle.items.length) {
                            setTimeout(() => {
                                this.endGame(true, "All items sorted correctly!");
                            }, 1000);
                        }
                        
                        this.updateGameUI();
                        this.playSound('correct');
                    }
                } else {
                    // Wrong placement
                    this.gameState.lives--;
                    if (this.gameState.lives <= 0) {
                        this.endGame(false, "No lives left!");
                    }
                    this.updateGameUI();
                    this.playSound('wrong');
                }
            });
        });
    }
    
    loadMatchGame() {
        const game = this.games.match;
        game.flippedCards = [];
        game.matchedPairs = 0;
        
        // Create cards array
        const cards = [];
        game.pairs.forEach(pair => {
            cards.push({ type: 'term', value: pair.term });
            cards.push({ type: 'definition', value: pair.definition });
        });
        
        // Shuffle cards
        this.shuffleArray(cards);
        
        const gameArea = document.getElementById('gameContent');
        gameArea.innerHTML = `
            <div class="match-game">
                <h3>Match environmental terms with their definitions</h3>
                <div class="match-grid" id="matchGrid">
                    ${cards.map((card, index) => `
                        <div class="match-card" data-index="${index}" data-type="${card.type}" data-value="${card.value}">
                            ${card.type === 'term' ? '❓' : '💡'}
                        </div>
                    `).join('')}
                </div>
                <div class="match-score">
                    Matched: <span id="matchedCount">0</span> / ${game.pairs.length}
                </div>
            </div>
        `;
        
        // Add click event to cards
        document.querySelectorAll('.match-card').forEach(card => {
            card.addEventListener('click', () => this.flipCard(card));
        });
    }
    
    flipCard(card) {
        const game = this.games.match;
        
        // Don't flip if already flipped or matched
        if (card.classList.contains('flipped') || card.classList.contains('matched')) {
            return;
        }
        
        // Don't flip more than 2 cards
        if (game.flippedCards.length >= 2) {
            return;
        }
        
        // Flip the card
        card.classList.add('flipped');
        card.textContent = card.dataset.value;
        game.flippedCards.push(card);
        
        if (game.flippedCards.length === 2) {
            this.checkMatch();
        }
    }
    
    checkMatch() {
        const game = this.games.match;
        const [card1, card2] = game.flippedCards;
        
        // Find the corresponding pair
        const pair = game.pairs.find(p => 
            (p.term === card1.dataset.value && p.definition === card2.dataset.value) ||
            (p.term === card2.dataset.value && p.definition === card1.dataset.value)
        );
        
        setTimeout(() => {
            if (pair) {
                // Match found
                card1.classList.add('matched');
                card2.classList.add('matched');
                game.matchedPairs++;
                
                this.gameState.score += 100;
                document.getElementById('matchedCount').textContent = game.matchedPairs;
                
                if (game.matchedPairs === game.pairs.length) {
                    this.endGame(true, "All pairs matched!");
                }
                
                this.playSound('correct');
            } else {
                // No match
                card1.classList.remove('flipped');
                card2.classList.remove('flipped');
                card1.textContent = card1.dataset.type === 'term' ? '❓' : '💡';
                card2.textContent = card2.dataset.type === 'term' ? '❓' : '💡';
                
                this.gameState.lives--;
                if (this.gameState.lives <= 0) {
                    this.endGame(false, "No lives left!");
                }
                
                this.playSound('wrong');
            }
            
            game.flippedCards = [];
            this.updateGameUI();
        }, 1000);
    }
    
    loadTriviaGame() {
        const game = this.games.trivia;
        game.currentQuestion = 0;
        
        const gameArea = document.getElementById('gameContent');
        gameArea.innerHTML = `
            <div class="trivia-container">
                <div class="trivia-question" id="triviaQuestion">
                    ${game.questions[0].question}
                </div>
                <div class="trivia-options">
                    <button class="trivia-option" data-answer="true">True</button>
                    <button class="trivia-option" data-answer="false">False</button>
                </div>
                <div class="trivia-fact" id="triviaFact">
                    ${game.questions[0].fact}
                </div>
            </div>
        `;
        
        // Add event listeners
        document.querySelectorAll('.trivia-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const isTrue = e.target.dataset.answer === 'true';
                this.checkTriviaAnswer(isTrue);
            });
        });
    }
    
    checkTriviaAnswer(userAnswer) {
        const game = this.games.trivia;
        const question = game.questions[game.currentQuestion];
        const isCorrect = userAnswer === question.answer;
        
        if (isCorrect) {
            this.gameState.score += 150;
            this.gameState.correctAnswers++;
            this.playSound('correct');
            
            // Show next question
            game.currentQuestion++;
            
            if (game.currentQuestion < game.questions.length) {
                setTimeout(() => {
                    this.loadNextTriviaQuestion();
                }, 1500);
            } else {
                this.endGame(true, "Trivia completed!");
            }
        } else {
            this.gameState.lives--;
            this.playSound('wrong');
            
            if (this.gameState.lives <= 0) {
                this.endGame(false, "No lives left!");
            } else {
                // Move to next question anyway
                game.currentQuestion++;
                
                if (game.currentQuestion < game.questions.length) {
                    setTimeout(() => {
                        this.loadNextTriviaQuestion();
                    }, 1500);
                } else {
                    this.endGame(false, "Trivia failed!");
                }
            }
        }
        
        this.updateGameUI();
        document.getElementById('correct-answers').textContent = this.gameState.correctAnswers;
    }
    
    loadNextTriviaQuestion() {
        const game = this.games.trivia;
        const question = game.questions[game.currentQuestion];
        
        document.getElementById('triviaQuestion').textContent = question.question;
        document.getElementById('triviaFact').textContent = question.fact;
    }
    
    // Helper Methods
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    
    provideQuizHint() {
        const game = this.games.quiz;
        const question = game.questions[game.currentQuestion];
        const correctIndex = question.correct;
        
        // Highlight the correct answer
        const options = document.querySelectorAll('.option-btn');
        options[correctIndex].style.borderColor = 'var(--success-color)';
        options[correctIndex].style.backgroundColor = '#e8f5e9';
        
        setTimeout(() => {
            options[correctIndex].style.borderColor = '';
            options[correctIndex].style.backgroundColor = '';
        }, 3000);
    }
    
    provideMatchHint() {
        // Flip two matching cards briefly
        const game = this.games.match;
        const unmatchedCards = Array.from(document.querySelectorAll('.match-card:not(.matched)'));
        
        if (unmatchedCards.length >= 2) {
            // Find a pair
            const cardsByValue = {};
            unmatchedCards.forEach(card => {
                const value = card.dataset.value;
                if (!cardsByValue[value]) cardsByValue[value] = [];
                cardsByValue[value].push(card);
            });
            
            // Find a value with 2 cards
            for (const value in cardsByValue) {
                if (cardsByValue[value].length >= 2) {
                    const [card1, card2] = cardsByValue[value];
                    
                    // Show hint
                    card1.style.boxShadow = '0 0 20px var(--accent-color)';
                    card2.style.boxShadow = '0 0 20px var(--accent-color)';
                    
                    setTimeout(() => {
                        card1.style.boxShadow = '';
                        card2.style.boxShadow = '';
                    }, 2000);
                    
                    break;
                }
            }
        }
    }
    
    buyItem(item) {
        const prices = {
            hint: 100,
            life: 200,
            time: 150
        };
        
        if (this.gameState.coins >= prices[item]) {
            this.gameState.coins -= prices[item];
            
            switch(item) {
                case 'hint':
                    this.showNotification("Hint pack purchased!", "success");
                    break;
                case 'life':
                    this.gameState.health++;
                    document.getElementById('health-counter').textContent = this.gameState.health;
                    this.showNotification("Extra life purchased!", "success");
                    break;
                case 'time':
                    this.gameState.timeLeft += 30;
                    this.showNotification("Time boost activated! +30 seconds", "success");
                    break;
            }
            
            this.updateUI();
            this.playSound('coin');
        } else {
            this.showNotification("Not enough coins!", "error");
        }
    }
    
    levelUp() {
        if (this.gameState.coins >= 1000) {
            this.gameState.coins -= 1000;
            this.gameState.level++;
            
            // Add random badge
            const newBadges = this.getNewBadges();
            if (newBadges.length > 0) {
                this.gameState.badges += newBadges.length;
                newBadges.forEach(badge => {
                    this.gameState.achievements.push(badge);
                    this.showNotification(`New Badge: ${badge}`, "success");
                });
            }
            
            this.updateUI();
            this.loadBadges();
            this.showNotification(`Level Up! You're now level ${this.gameState.level}`, "success");
            this.playSound('correct');
        } else {
            this.showNotification("Need 1000 coins to level up!", "error");
        }
    }
    
    // UI Updates
    updateUI() {
        document.getElementById('coin-counter').textContent = this.gameState.coins;
        document.getElementById('level-counter').textContent = this.gameState.level;
        document.getElementById('badge-counter').textContent = this.gameState.badges;
        document.getElementById('health-counter').textContent = this.gameState.health;
        
        // Update progress bar
        const progress = (this.gameState.level / 10) * 100;
        document.getElementById('learningProgress').style.width = `${Math.min(progress, 100)}%`;
    }
    
    loadBadges() {
        const badges = [
            { name: "Green Starter", earned: true, icon: "fas fa-seedling" },
            { name: "Recycling Pro", earned: true, icon: "fas fa-recycle" },
            { name: "Quiz Master", earned: this.gameState.correctAnswers >= 10, icon: "fas fa-brain" },
            { name: "Match Champion", earned: this.games.match.matchedPairs > 0, icon: "fas fa-puzzle-piece" },
            { name: "Eco Warrior", earned: this.gameState.level >= 3, icon: "fas fa-shield-alt" },
            { name: "Coin Collector", earned: this.gameState.coins >= 2000, icon: "fas fa-coins" },
            { name: "Streak King", earned: this.gameState.currentStreak >= 5, icon: "fas fa-fire" },
            { name: "Time Saver", earned: this.gameState.timeLeft > 0, icon: "fas fa-clock" },
            { name: "Environmentalist", earned: this.gameState.badges >= 8, icon: "fas fa-leaf" }
        ];
        
        const badgesGrid = document.getElementById('badgesGrid');
        badgesGrid.innerHTML = badges.map(badge => `
            <div class="badge ${badge.earned ? 'earned' : 'locked'}">
                <i class="${badge.icon}"></i>
                <span>${badge.name}</span>
            </div>
        `).join('');
    }
    
    loadLeaderboard() {
        const leaderboard = [
            { name: "Alex Green", score: 2450 },
            { name: "Sarah Earth", score: 2100 },
            { name: "Eco Max", score: 1950 },
            { name: "Your Score", score: this.gameState.score },
            { name: "Nature Lover", score: 1600 },
            { name: "Recycle King", score: 1450 }
        ];
        
        // Sort by score
        leaderboard.sort((a, b) => b.score - a.score);
        
        const leaderboardList = document.getElementById('leaderboardList');
        leaderboardList.innerHTML = leaderboard.map((player, index) => `
            <div class="leaderboard-item ${index < 3 ? 'top' : ''}">
                <span class="rank">${index + 1}</span>
                <span class="name">${player.name}</span>
                <span class="score">${player.score} pts</span>
            </div>
        `).join('');
    }
    
    showResults(isWin, message, reward) {
        const modal = document.getElementById('resultModal');
        const title = document.getElementById('resultTitle');
        const body = document.getElementById('resultBody');
        
        title.textContent = isWin ? "🎉 Victory!" : "💔 Game Over";
        
        body.innerHTML = `
            <div class="result-content">
                <div class="result-icon ${isWin ? 'success' : 'failure'}">
                    ${isWin ? '🏆' : '❌'}
                </div>
                <h2>${message}</h2>
                
                <div class="result-score">
                    Score: ${this.gameState.score}
                </div>
                
                <div class="result-details">
                    <div class="result-row">
                        <span>Time Remaining:</span>
                        <span>${this.gameState.timeLeft} seconds</span>
                    </div>
                    <div class="result-row">
                        <span>Correct Answers:</span>
                        <span>${this.gameState.correctAnswers}</span>
                    </div>
                    <div class="result-row">
                        <span>Current Streak:</span>
                        <span>${this.gameState.currentStreak}</span>
                    </div>
                    ${isWin ? `
                        <div class="result-row">
                            <span>Coins Earned:</span>
                            <span class="coin-reward">+${reward} 🪙</span>
                        </div>
                    ` : ''}
                </div>
                
                ${isWin ? `
                    <div class="reward-badge">
                        +${reward} Eco-Coins!
                    </div>
                ` : ''}
                
                <button class="quiz-submit" onclick="game.closeModal(document.getElementById('resultModal'))">
                    Continue
                </button>
            </div>
        `;
        
        modal.style.display = 'flex';
        this.playSound(isWin ? 'coin' : 'wrong');
    }
    
    showHowToPlay() {
        const overlay = document.getElementById('gameOverlay');
        const content = document.getElementById('overlayContent');
        
        content.innerHTML = `
            <h2><i class="fas fa-question-circle"></i> How to Play</h2>
            
            <div class="instructions">
                <h3>🎮 Game Instructions</h3>
                <p>Welcome to EcoLearn! Here's how to play:</p>
                
                <div class="instruction-step">
                    <h4>1. Choose a Game</h4>
                    <p>Select from 4 different educational games:
                        <ul>
                            <li><strong>Quick Quiz:</strong> Answer multiple-choice questions</li>
                            <li><strong>Recycle Sort:</strong> Drag items to correct bins</li>
                            <li><strong>Eco Match:</strong> Match terms with definitions</li>
                            <li><strong>Eco Trivia:</strong> True/False environmental facts</li>
                        </ul>
                    </p>
                </div>
                
                <div class="instruction-step">
                    <h4>2. Earn Points</h4>
                    <p>Earn points by:
                        <ul>
                            <li>Correct answers: +100 points</li>
                            <li>Correct sorting: +50 points</li>
                            <li>Matching pairs: +100 points</li>
                            <li>Time bonus: Extra points for remaining time</li>
                        </ul>
                    </p>
                </div>
                
                <div class="instruction-step">
                    <h4>3. Collect Rewards</h4>
                    <p>Use coins to:
                        <ul>
                            <li>Buy hints when stuck</li>
                            <li>Purchase extra lives</li>
                            <li>Get time boosts</li>
                            <li>Level up for special badges</li>
                        </ul>
                    </p>
                </div>
                
                <div class="instruction-step">
                    <h4>4. Track Progress</h4>
                    <p>Monitor your:
                        <ul>
                            <li>Learning journey progress</li>
                            <li>Badges and achievements</li>
                            <li>Leaderboard ranking</li>
                            <li>Environmental impact</li>
                        </ul>
                    </p>
                </div>
            </div>
            
            <button class="close-overlay-btn" onclick="game.closeOverlay()">
                <i class="fas fa-times"></i> Close
            </button>
        `;
        
        overlay.style.display = 'flex';
    }
    
    showStats() {
        const overlay = document.getElementById('gameOverlay');
        const content = document.getElementById('overlayContent');
        
        content.innerHTML = `
            <h2><i class="fas fa-chart-bar"></i> Player Statistics</h2>
            
            <div class="stats-grid-overlay">
                <div class="stat-overlay">
                    <div class="stat-value-overlay">${this.gameState.gamesPlayed}</div>
                    <div class="stat-label-overlay">Games Played</div>
                </div>
                <div class="stat-overlay">
                    <div class="stat-value-overlay">${this.gameState.correctAnswers}</div>
                    <div class="stat-label-overlay">Correct Answers</div>
                </div>
                <div class="stat-overlay">
                    <div class="stat-value-overlay">${this.gameState.currentStreak}</div>
                    <div class="stat-label-overlay">Current Streak</div>
                </div>
                <div class="stat-overlay">
                    <div class="stat-value-overlay">${this.gameState.coins}</div>
                    <div class="stat-label-overlay">Total Coins</div>
                </div>
            </div>
            
            <div class="achievements-overlay">
                <h3>Recent Achievements</h3>
                <div class="achievements-list-overlay">
                    ${this.gameState.achievements.map(ach => `
                        <div class="achievement-overlay">
                            <i class="fas fa-trophy"></i>
                            <span>${ach}</span>
                        </div>
                    `).join('')}
                    ${this.gameState.achievements.length === 0 ? 
                        '<p>No achievements yet. Play games to earn badges!</p>' : ''}
                </div>
            </div>
            
            <button class="close-overlay-btn" onclick="game.closeOverlay()">
                <i class="fas fa-times"></i> Close
            </button>
        `;
        
        overlay.style.display = 'flex';
    }
    
    resetProgress() {
        if (confirm("Are you sure you want to reset all progress? This cannot be undone.")) {
            this.gameState = {
                score: 0,
                timeLeft: 60,
                lives: 3,
                coins: 1500,
                level: 5,
                badges: 12,
                health: 3,
                gamesPlayed: 0,
                correctAnswers: 0,
                currentStreak: 0,
                achievements: []
            };
            
            this.updateUI();
            this.loadBadges();
            this.loadLeaderboard();
            
            this.showNotification("Progress reset successfully!", "info");
        }
    }
    
    closeModal(modal) {
        modal.style.display = 'none';
    }
    
    closeOverlay() {
        document.getElementById('gameOverlay').style.display = 'none';
    }
    
    showNotification(message, type = "info") {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        const notificationArea = document.querySelector('.notification-area');
        if (!notificationArea) {
            // Create notification area if it doesn't exist
            const area = document.createElement('div');
            area.className = 'notification-area';
            area.style.position = 'fixed';
            area.style.top = '20px';
            area.style.right = '20px';
            area.style.zIndex = '1000';
            document.body.appendChild(area);
        }
        
        document.querySelector('.notification-area').appendChild(notification);
        
        // Remove after 5 seconds
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }
    
    playSound(sound) {
        const audio = document.getElementById(sound + 'Sound');
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(e => console.log("Audio play failed:", e));
        }
    }
    
    // Data for games
    getQuizQuestions() {
        return [
            {
                question: "What percentage of students retain information through traditional lecture-based teaching?",
                options: ["10-20%", "30-40%", "50-60%", "70-80%"],
                correct: 0
            },
            {
                question: "Which of these is a renewable energy source?",
                options: ["Coal", "Natural Gas", "Solar Power", "Nuclear"],
                correct: 2
            },
            {
                question: "How long does it take for a plastic bottle to decompose?",
                options: ["50 years", "100 years", "450 years", "1000 years"],
                correct: 2
            },
            {
                question: "Which country produces the most solar energy?",
                options: ["USA", "Germany", "China", "India"],
                correct: 2
            },
            {
                question: "What is the main cause of ocean acidification?",
                options: ["Plastic pollution", "CO2 absorption", "Oil spills", "Overfishing"],
                correct: 1
            }
        ];
    }
    
    getRecycleItems() {
        return [
            { name: "Plastic Bottle", type: "plastic" },
            { name: "Newspaper", type: "paper" },
            { name: "Glass Jar", type: "glass" },
            { name: "Banana Peel", type: "organic" },
            { name: "Aluminum Can", type: "metal" },
            { name: "Cardboard Box", type: "paper" },
            { name: "Egg Shells", type: "organic" },
            { name: "Plastic Bag", type: "plastic" }
        ];
    }
    
    getMatchPairs() {
        return [
            { term: "Carbon Footprint", definition: "Total greenhouse gas emissions caused by an individual" },
            { term: "Renewable Energy", definition: "Energy from sources that naturally replenish" },
            { term: "Composting", definition: "Natural process of recycling organic matter" },
            { term: "Biodiversity", definition: "Variety of life in a particular habitat" },
            { term: "Deforestation", definition: "Clearing of forests for other land uses" },
            { term: "Sustainability", definition: "Meeting needs without compromising future generations" }
        ];
    }
    
    getTriviaQuestions() {
        return [
            {
                question: "A single tree can absorb up to 48 pounds of CO2 per year.",
                answer: true,
                fact: "True! Trees are amazing carbon sinks and help combat climate change."
            },
            {
                question: "Recycling one aluminum can saves enough energy to run a TV for 3 hours.",
                answer: true,
                fact: "True! Aluminum recycling saves 95% of the energy needed to make new aluminum."
            },
            {
                question: "Electric cars produce zero emissions.",
                answer: false,
                fact: "False! While they produce no tailpipe emissions, electricity generation may create emissions."
            },
            {
                question: "The Great Pacific Garbage Patch is twice the size of Texas.",
                answer: true,
                fact: "True! It's the largest accumulation of ocean plastic in the world."
            },
            {
                question: "Solar panels don't work on cloudy days.",
                answer: false,
                fact: "False! They still generate electricity, just at reduced efficiency."
            }
        ];
    }
    
    getNewBadges() {
        const possibleBadges = [
            "Climate Champion",
            "Energy Expert",
            "Waste Warrior",
            "Water Guardian",
            "Air Quality Advocate"
        ];
        
        // Return 1-2 random badges
        const count = Math.floor(Math.random() * 2) + 1;
        return possibleBadges
            .sort(() => Math.random() - 0.5)
            .slice(0, count);
    }
    
    loadGameState() {
        const saved = localStorage.getItem('ecolearn-game-state');
        if (saved) {
            this.gameState = JSON.parse(saved);
        }
    }
    
    saveGameState() {
        localStorage.setItem('ecolearn-game-state', JSON.stringify(this.gameState));
    }
}

// Initialize game when page loads
let game;
document.addEventListener('DOMContentLoaded', () => {
    game = new GameEngine();
    
    // Save game state when leaving
    window.addEventListener('beforeunload', () => {
        game.saveGameState();
    });
});