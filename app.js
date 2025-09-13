// SecurePass Student - Frontend Application
class SecurePassStudent {
    constructor() {
        this.currentUser = null;
        this.userProgress = null;
        this.passwords = [];
        this.modules = [];
        
        this.init();
    }

    init() {
        // Initialize event listeners
        this.setupEventListeners();
        
        // Load initial data
        this.loadModules();
        this.loadBreachAlerts();
        
        // Setup navigation
        this.setupNavigation();
    }

    setupEventListeners() {
        // Authentication
        document.getElementById('login-btn').addEventListener('click', () => this.showAuthModal('login'));
        document.getElementById('register-btn').addEventListener('click', () => this.showAuthModal('register'));
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());
        
        // Auth modal
        document.getElementById('close-auth').addEventListener('click', () => this.hideAuthModal());
        document.getElementById('toggle-auth').addEventListener('click', () => this.toggleAuthMode());
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('register-form').addEventListener('submit', (e) => this.handleRegister(e));
        
        // Password management
        document.getElementById('add-password-btn').addEventListener('click', () => this.showPasswordModal());
        document.getElementById('close-password-modal').addEventListener('click', () => this.hidePasswordModal());
        document.getElementById('password-form').addEventListener('submit', (e) => this.handleAddPassword(e));
        document.getElementById('generate-for-form').addEventListener('click', () => this.generatePasswordForForm());
        
        // Password search and filter
        document.getElementById('password-search').addEventListener('input', (e) => this.filterPasswords());
        document.getElementById('category-filter').addEventListener('change', (e) => this.filterPasswords());
        
        // Password generator
        document.getElementById('length-slider').addEventListener('input', (e) => this.updateLengthValue(e));
        document.getElementById('generate-password-btn').addEventListener('click', () => this.generatePassword());
        document.getElementById('copy-password').addEventListener('click', () => this.copyGeneratedPassword());
        
        // Password strength checker
        document.getElementById('check-password').addEventListener('input', (e) => this.checkPasswordStrength(e));
        
        // Module modal
        document.getElementById('close-module').addEventListener('click', () => this.hideModuleModal());
    }

    setupNavigation() {
        // Navigation links
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const view = e.target.getAttribute('href').substring(1);
                if (this.currentUser && view !== 'dashboard') {
                    this.showView(view);
                }
            });
        });
    }

    // Authentication Methods
    showAuthModal(mode = 'login') {
        const modal = document.getElementById('auth-modal');
        const title = document.getElementById('auth-title');
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        const toggleBtn = document.getElementById('toggle-auth');

        if (mode === 'login') {
            title.textContent = 'Welcome Back';
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
            toggleBtn.textContent = 'Need an account? Register here';
        } else {
            title.textContent = 'Create Your Account';
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
            toggleBtn.textContent = 'Have an account? Login here';
        }

        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    hideAuthModal() {
        document.getElementById('auth-modal').classList.add('hidden');
        document.getElementById('auth-modal').classList.remove('flex');
    }

    toggleAuthMode() {
        const loginForm = document.getElementById('login-form');
        const isLogin = !loginForm.classList.contains('hidden');
        this.showAuthModal(isLogin ? 'register' : 'login');
    }

    async handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const masterPassword = document.getElementById('login-password').value;

        try {
            const response = await axios.post('/api/login', {
                email,
                masterPassword
            });

            this.currentUser = response.data.user;
            this.userProgress = response.data.progress;
            
            this.hideAuthModal();
            this.showApp();
            this.loadUserData();
            
            this.showNotification('Welcome back! 🎉', 'success');
        } catch (error) {
            this.showNotification(error.response?.data?.error || 'Login failed', 'error');
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const masterPassword = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm').value;

        if (masterPassword !== confirmPassword) {
            this.showNotification('Passwords do not match', 'error');
            return;
        }

        if (masterPassword.length < 8) {
            this.showNotification('Master password must be at least 8 characters', 'error');
            return;
        }

        try {
            const response = await axios.post('/api/register', {
                name,
                email,
                masterPassword
            });

            this.showNotification('Account created successfully! Please login.', 'success');
            this.showAuthModal('login');
        } catch (error) {
            this.showNotification(error.response?.data?.error || 'Registration failed', 'error');
        }
    }

    logout() {
        this.currentUser = null;
        this.userProgress = null;
        this.passwords = [];
        this.hideApp();
        this.showNotification('Logged out successfully', 'success');
    }

    // App Display Methods
    showApp() {
        document.getElementById('welcome-section').classList.add('hidden');
        document.getElementById('features-section').classList.add('hidden');
        document.getElementById('app-content').classList.remove('hidden');
        document.getElementById('nav-menu').classList.remove('hidden');
        document.getElementById('user-menu').classList.remove('hidden');
        
        this.showView('dashboard');
    }

    hideApp() {
        document.getElementById('welcome-section').classList.remove('hidden');
        document.getElementById('features-section').classList.remove('hidden');
        document.getElementById('app-content').classList.add('hidden');
        document.getElementById('nav-menu').classList.add('hidden');
        document.getElementById('user-menu').classList.add('hidden');
    }

    showView(viewName) {
        // Hide all views
        document.querySelectorAll('.view').forEach(view => {
            view.classList.add('hidden');
        });

        // Show selected view
        document.getElementById(`${viewName}-view`).classList.remove('hidden');

        // Load view-specific data
        if (viewName === 'passwords') {
            this.loadPasswords();
        } else if (viewName === 'learn') {
            this.displayModules();
        } else if (viewName === 'security') {
            this.loadAllBreachAlerts();
        }
    }

    // User Data Methods
    async loadUserData() {
        await this.loadPasswords();
        await this.loadUserProgress();
        this.updateDashboard();
    }

    async loadPasswords() {
        try {
            const response = await axios.get(`/api/passwords/${this.currentUser.id}`);
            this.passwords = response.data;
            this.displayPasswords();
            this.updatePasswordCount();
        } catch (error) {
            this.showNotification('Failed to load passwords', 'error');
        }
    }

    async loadUserProgress() {
        try {
            const response = await axios.get(`/api/progress/${this.currentUser.id}`);
            this.userProgress = response.data;
            this.updateProgressDisplay();
        } catch (error) {
            console.error('Failed to load user progress:', error);
        }
    }

    updateDashboard() {
        document.getElementById('password-count').textContent = this.passwords.length;
        
        // Calculate security score based on password strength
        let totalStrength = 0;
        this.passwords.forEach(p => {
            totalStrength += p.strength?.score || 0;
        });
        const avgStrength = this.passwords.length > 0 ? Math.round((totalStrength / this.passwords.length) * 10) : 85;
        document.getElementById('security-score').textContent = avgStrength;
    }

    updateProgressDisplay() {
        if (!this.userProgress) return;

        const level = this.userProgress.level;
        const xp = this.userProgress.xp;
        const nextLevelXp = level * 100;
        const xpProgress = (xp % 100) / 100 * 100;

        // Update navigation bar
        document.getElementById('user-level').textContent = level;
        document.getElementById('xp-bar').style.width = `${xpProgress}%`;

        // Update dashboard
        document.getElementById('dashboard-level').textContent = level;
        document.getElementById('dashboard-level-text').textContent = level;
        document.getElementById('current-xp').textContent = xp;
        document.getElementById('next-level-xp').textContent = nextLevelXp;
        document.getElementById('dashboard-xp-bar').style.width = `${xpProgress}%`;

        // Display recent badges
        this.displayRecentBadges();
    }

    displayRecentBadges() {
        const badgesContainer = document.getElementById('recent-badges');
        if (!this.userProgress?.badges?.length) {
            badgesContainer.innerHTML = '<p class="text-gray-500 text-sm">No badges earned yet. Complete learning modules to earn your first badge!</p>';
            return;
        }

        const recentBadges = this.userProgress.badges.slice(-3);
        badgesContainer.innerHTML = recentBadges.map(badge => `
            <div class="flex items-center space-x-2 p-2 bg-yellow-50 rounded-lg">
                <i class="fas fa-medal text-yellow-600"></i>
                <span class="text-sm font-medium text-gray-800">${badge}</span>
            </div>
        `).join('');
    }

    updatePasswordCount() {
        document.getElementById('password-count').textContent = this.passwords.length;
    }

    // Password Management
    displayPasswords() {
        const container = document.getElementById('passwords-list');
        
        if (this.passwords.length === 0) {
            container.innerHTML = `
                <div class="p-8 text-center">
                    <i class="fas fa-key text-gray-300 text-4xl mb-4"></i>
                    <h3 class="text-lg font-medium text-gray-500 mb-2">No passwords stored yet</h3>
                    <p class="text-gray-400 mb-4">Add your first password to get started with SecurePass Student</p>
                    <button onclick="app.showPasswordModal()" class="bg-brand-600 text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition">
                        Add Your First Password
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = this.passwords.map(password => {
            const strengthColor = this.getStrengthColor(password.strength?.level || 'Weak');
            const categoryIcon = this.getCategoryIcon(password.category);
            
            return `
                <div class="p-4 hover:bg-gray-50 transition">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-3">
                            <div class="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                                <i class="${categoryIcon} text-gray-600"></i>
                            </div>
                            <div>
                                <h4 class="font-medium text-gray-800">${password.site}</h4>
                                <p class="text-sm text-gray-500">${password.username}</p>
                                <div class="flex items-center space-x-2 mt-1">
                                    <span class="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">${password.category}</span>
                                    <span class="text-xs px-2 py-1 rounded-full ${strengthColor}">${password.strength?.level || 'Unknown'}</span>
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center space-x-2">
                            <button onclick="app.copyPassword('${password.id}')" class="text-brand-600 hover:text-brand-700 p-2" title="Copy password">
                                <i class="fas fa-copy"></i>
                            </button>
                            <button onclick="app.editPassword('${password.id}')" class="text-gray-600 hover:text-gray-700 p-2" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button onclick="app.deletePassword('${password.id}')" class="text-red-600 hover:text-red-700 p-2" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    getStrengthColor(level) {
        const colors = {
            'Very Weak': 'bg-red-100 text-red-800',
            'Weak': 'bg-orange-100 text-orange-800',
            'Fair': 'bg-yellow-100 text-yellow-800',
            'Good': 'bg-blue-100 text-blue-800',
            'Strong': 'bg-green-100 text-green-800'
        };
        return colors[level] || colors['Weak'];
    }

    getCategoryIcon(category) {
        const icons = {
            'School': 'fas fa-graduation-cap',
            'Social': 'fas fa-users',
            'Shopping': 'fas fa-shopping-cart',
            'General': 'fas fa-globe'
        };
        return icons[category] || icons['General'];
    }

    filterPasswords() {
        const searchTerm = document.getElementById('password-search').value.toLowerCase();
        const categoryFilter = document.getElementById('category-filter').value;
        
        const filteredPasswords = this.passwords.filter(password => {
            const matchesSearch = password.site.toLowerCase().includes(searchTerm) || 
                                password.username.toLowerCase().includes(searchTerm);
            const matchesCategory = !categoryFilter || password.category === categoryFilter;
            
            return matchesSearch && matchesCategory;
        });
        
        // Temporarily store filtered passwords and display
        const originalPasswords = this.passwords;
        this.passwords = filteredPasswords;
        this.displayPasswords();
        this.passwords = originalPasswords;
    }

    showPasswordModal() {
        document.getElementById('password-modal').classList.remove('hidden');
        document.getElementById('password-modal').classList.add('flex');
        // Clear form
        document.getElementById('password-form').reset();
    }

    hidePasswordModal() {
        document.getElementById('password-modal').classList.add('hidden');
        document.getElementById('password-modal').classList.remove('flex');
    }

    async handleAddPassword(e) {
        e.preventDefault();
        
        const site = document.getElementById('password-site').value;
        const username = document.getElementById('password-username').value;
        const password = document.getElementById('password-password').value;
        const category = document.getElementById('password-category').value;

        try {
            const response = await axios.post('/api/passwords', {
                userId: this.currentUser.id,
                site,
                username,
                password,
                category
            });

            this.passwords.push(response.data);
            this.displayPasswords();
            this.updatePasswordCount();
            this.hidePasswordModal();
            
            // Update user progress
            await this.loadUserProgress();
            
            this.showNotification('Password added successfully! +10 XP earned', 'success');
        } catch (error) {
            this.showNotification('Failed to add password', 'error');
        }
    }

    async deletePassword(passwordId) {
        if (!confirm('Are you sure you want to delete this password?')) return;

        try {
            await axios.delete(`/api/passwords/${passwordId}`);
            this.passwords = this.passwords.filter(p => p.id != passwordId);
            this.displayPasswords();
            this.updatePasswordCount();
            this.showNotification('Password deleted successfully', 'success');
        } catch (error) {
            this.showNotification('Failed to delete password', 'error');
        }
    }

    copyPassword(passwordId) {
        const password = this.passwords.find(p => p.id == passwordId);
        if (password) {
            // Decode the password (in real app, this would be proper decryption)
            const decodedPassword = atob(password.password);
            navigator.clipboard.writeText(decodedPassword).then(() => {
                this.showNotification('Password copied to clipboard', 'success');
            });
        }
    }

    // Password Generator
    updateLengthValue(e) {
        document.getElementById('length-value').textContent = e.target.value;
    }

    async generatePassword() {
        const length = document.getElementById('length-slider').value;
        const includeUppercase = document.getElementById('include-uppercase').checked;
        const includeNumbers = document.getElementById('include-numbers').checked;
        const includeSymbols = document.getElementById('include-symbols').checked;

        try {
            const response = await axios.post('/api/generate-password', {
                length: parseInt(length),
                includeUppercase,
                includeNumbers,
                includeSymbols
            });

            const result = response.data;
            document.getElementById('generated-password').textContent = result.password;
            document.getElementById('generated-strength').textContent = result.strength.level;
            document.getElementById('generated-strength').className = `text-sm font-medium ${this.getStrengthTextColor(result.strength.level)}`;
            document.getElementById('generated-password-result').classList.remove('hidden');
        } catch (error) {
            this.showNotification('Failed to generate password', 'error');
        }
    }

    copyGeneratedPassword() {
        const password = document.getElementById('generated-password').textContent;
        navigator.clipboard.writeText(password).then(() => {
            this.showNotification('Password copied to clipboard', 'success');
        });
    }

    async generatePasswordForForm() {
        try {
            const response = await axios.post('/api/generate-password', {
                length: 12,
                includeUppercase: true,
                includeNumbers: true,
                includeSymbols: true
            });
            
            document.getElementById('password-password').value = response.data.password;
        } catch (error) {
            this.showNotification('Failed to generate password', 'error');
        }
    }

    getStrengthTextColor(level) {
        const colors = {
            'Very Weak': 'text-red-600',
            'Weak': 'text-orange-600',
            'Fair': 'text-yellow-600',
            'Good': 'text-blue-600',
            'Strong': 'text-green-600'
        };
        return colors[level] || colors['Weak'];
    }

    // Password Strength Checker
    async checkPasswordStrength(e) {
        const password = e.target.value;
        
        if (password.length === 0) {
            document.getElementById('strength-result').classList.add('hidden');
            return;
        }

        try {
            const response = await axios.post('/api/check-password-strength', { password });
            const result = response.data;
            
            document.getElementById('strength-level').textContent = result.strength.level;
            document.getElementById('strength-level').className = `text-sm font-medium ${this.getStrengthTextColor(result.strength.level)}`;
            
            // Update progress bar
            const percentage = (result.strength.score / 10) * 100;
            const bar = document.getElementById('strength-bar');
            bar.style.width = `${percentage}%`;
            bar.className = `h-2 rounded-full transition-all duration-300 ${this.getStrengthBgColor(result.strength.level)}`;
            
            // Display feedback
            const feedbackContainer = document.getElementById('strength-feedback');
            feedbackContainer.innerHTML = result.feedback.map(feedback => `
                <div class="flex items-start space-x-2">
                    <i class="fas fa-${feedback.includes('Excellent') ? 'check text-green-600' : 'info-circle text-blue-600'} text-sm mt-0.5"></i>
                    <span class="text-sm text-gray-700">${feedback}</span>
                </div>
            `).join('');
            
            document.getElementById('strength-result').classList.remove('hidden');
        } catch (error) {
            console.error('Password strength check failed:', error);
        }
    }

    getStrengthBgColor(level) {
        const colors = {
            'Very Weak': 'bg-red-500',
            'Weak': 'bg-orange-500',
            'Fair': 'bg-yellow-500',
            'Good': 'bg-blue-500',
            'Strong': 'bg-green-500'
        };
        return colors[level] || colors['Weak'];
    }

    // Learning Center
    async loadModules() {
        try {
            const response = await axios.get('/api/modules');
            this.modules = response.data;
        } catch (error) {
            console.error('Failed to load modules:', error);
        }
    }

    displayModules() {
        const container = document.querySelector('#learn-view .grid');
        
        container.innerHTML = this.modules.map(module => {
            const isCompleted = this.userProgress?.completedModules?.includes(module.id);
            const difficultyColor = this.getDifficultyColor(module.difficulty);
            
            return `
                <div class="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition transform hover:scale-105">
                    <div class="flex items-start justify-between mb-4">
                        <div class="flex items-center space-x-2">
                            <span class="text-xs px-2 py-1 rounded-full ${difficultyColor}">${module.difficulty}</span>
                            ${isCompleted ? '<i class="fas fa-check-circle text-green-600 text-lg"></i>' : ''}
                        </div>
                        <div class="text-right">
                            <div class="text-sm text-gray-500">+${module.xpReward} XP</div>
                        </div>
                    </div>
                    
                    <h3 class="text-lg font-semibold text-gray-800 mb-2">${module.title}</h3>
                    <p class="text-gray-600 text-sm mb-4">${module.description}</p>
                    
                    <div class="flex items-center justify-between">
                        <div class="text-sm text-gray-500">
                            ${module.questions.length} Questions
                        </div>
                        <button onclick="app.startModule(${module.id})" class="bg-brand-600 text-white px-4 py-2 rounded-lg hover:bg-brand-700 transition text-sm">
                            ${isCompleted ? 'Review' : 'Start'} Module
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    getDifficultyColor(difficulty) {
        const colors = {
            'Beginner': 'bg-green-100 text-green-800',
            'Intermediate': 'bg-yellow-100 text-yellow-800',
            'Advanced': 'bg-red-100 text-red-800'
        };
        return colors[difficulty] || colors['Beginner'];
    }

    startModule(moduleId) {
        const module = this.modules.find(m => m.id === moduleId);
        if (!module) return;

        this.currentModule = module;
        this.currentQuestionIndex = 0;
        this.moduleScore = 0;
        this.userAnswers = [];

        this.showModuleModal();
        this.displayCurrentQuestion();
    }

    showModuleModal() {
        document.getElementById('module-modal').classList.remove('hidden');
        document.getElementById('module-modal').classList.add('flex');
        document.getElementById('module-title').textContent = this.currentModule.title;
    }

    hideModuleModal() {
        document.getElementById('module-modal').classList.add('hidden');
        document.getElementById('module-modal').classList.remove('flex');
    }

    displayCurrentQuestion() {
        const question = this.currentModule.questions[this.currentQuestionIndex];
        const totalQuestions = this.currentModule.questions.length;
        
        document.getElementById('module-content').innerHTML = `
            <div class="mb-6">
                <div class="flex justify-between items-center mb-4">
                    <span class="text-sm text-gray-500">Question ${this.currentQuestionIndex + 1} of ${totalQuestions}</span>
                    <div class="w-32 bg-gray-200 rounded-full h-2">
                        <div class="bg-brand-500 h-2 rounded-full" style="width: ${((this.currentQuestionIndex + 1) / totalQuestions) * 100}%"></div>
                    </div>
                </div>
                
                <h4 class="text-lg font-semibold text-gray-800 mb-4">${question.question}</h4>
                
                <div class="space-y-3">
                    ${question.options.map((option, index) => `
                        <label class="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition">
                            <input type="radio" name="question-${question.id}" value="${index}" class="mr-3">
                            <span class="text-gray-700">${option}</span>
                        </label>
                    `).join('')}
                </div>
                
                <div class="flex justify-between mt-6">
                    <button onclick="app.prevQuestion()" ${this.currentQuestionIndex === 0 ? 'disabled' : ''} 
                        class="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed">
                        Previous
                    </button>
                    <button onclick="app.nextQuestion()" class="px-6 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition">
                        ${this.currentQuestionIndex === totalQuestions - 1 ? 'Finish' : 'Next'}
                    </button>
                </div>
            </div>
        `;
    }

    nextQuestion() {
        const selectedAnswer = document.querySelector(`input[name="question-${this.currentModule.questions[this.currentQuestionIndex].id}"]:checked`);
        
        if (!selectedAnswer) {
            this.showNotification('Please select an answer', 'error');
            return;
        }

        const answerIndex = parseInt(selectedAnswer.value);
        const question = this.currentModule.questions[this.currentQuestionIndex];
        const isCorrect = answerIndex === question.correct;
        
        this.userAnswers.push({
            questionId: question.id,
            selectedAnswer: answerIndex,
            correct: isCorrect
        });

        if (isCorrect) {
            this.moduleScore += Math.round(100 / this.currentModule.questions.length);
        }

        if (this.currentQuestionIndex === this.currentModule.questions.length - 1) {
            this.finishModule();
        } else {
            this.currentQuestionIndex++;
            this.displayCurrentQuestion();
        }
    }

    prevQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            // Remove the last answer
            this.userAnswers.pop();
            this.displayCurrentQuestion();
        }
    }

    async finishModule() {
        try {
            const response = await axios.post('/api/complete-module', {
                userId: this.currentUser.id,
                moduleId: this.currentModule.id,
                score: this.moduleScore
            });

            this.userProgress = response.data;
            this.updateProgressDisplay();
            
            this.showModuleResults();
        } catch (error) {
            this.showNotification('Failed to save module completion', 'error');
        }
    }

    showModuleResults() {
        const correctAnswers = this.userAnswers.filter(a => a.correct).length;
        const totalQuestions = this.currentModule.questions.length;
        
        document.getElementById('module-content').innerHTML = `
            <div class="text-center">
                <div class="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i class="fas fa-trophy text-white text-2xl"></i>
                </div>
                
                <h3 class="text-2xl font-bold text-gray-800 mb-2">Module Completed!</h3>
                <p class="text-gray-600 mb-6">Great job learning about ${this.currentModule.title}</p>
                
                <div class="grid grid-cols-2 gap-4 mb-6">
                    <div class="bg-green-50 p-4 rounded-lg">
                        <div class="text-2xl font-bold text-green-600">${correctAnswers}/${totalQuestions}</div>
                        <div class="text-sm text-green-700">Correct Answers</div>
                    </div>
                    <div class="bg-blue-50 p-4 rounded-lg">
                        <div class="text-2xl font-bold text-blue-600">${this.moduleScore}</div>
                        <div class="text-sm text-blue-700">Score</div>
                    </div>
                </div>
                
                <div class="bg-yellow-50 p-4 rounded-lg mb-6">
                    <div class="text-lg font-semibold text-yellow-800">+${this.currentModule.xpReward} XP Earned!</div>
                    <div class="text-sm text-yellow-700">Level ${this.userProgress.level} • ${this.userProgress.xp} total XP</div>
                </div>
                
                ${this.userProgress.badges.length > 0 ? `
                    <div class="bg-purple-50 p-4 rounded-lg mb-6">
                        <div class="text-sm font-medium text-purple-800 mb-2">New Badges Unlocked!</div>
                        <div class="flex justify-center space-x-2">
                            ${this.userProgress.badges.slice(-2).map(badge => `
                                <span class="inline-flex items-center px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-800">
                                    <i class="fas fa-medal mr-1"></i>${badge}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                <button onclick="app.hideModuleModal()" class="bg-brand-600 text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition">
                    Continue Learning
                </button>
            </div>
        `;
    }

    // Breach Monitoring
    async loadBreachAlerts() {
        try {
            const response = await axios.get('/api/breach-alerts');
            this.breachAlerts = response.data;
            this.displayDashboardBreachAlerts();
        } catch (error) {
            console.error('Failed to load breach alerts:', error);
        }
    }

    displayDashboardBreachAlerts() {
        const container = document.getElementById('breach-alerts-list');
        
        if (!this.breachAlerts?.length) {
            container.innerHTML = '<p class="text-gray-500 text-sm">No recent security alerts</p>';
            return;
        }

        const recentAlerts = this.breachAlerts.slice(0, 3);
        container.innerHTML = recentAlerts.map(alert => {
            const severityColor = alert.severity === 'High' ? 'text-red-600' : 
                                 alert.severity === 'Medium' ? 'text-orange-600' : 'text-yellow-600';
            
            return `
                <div class="flex items-start space-x-3 p-3 border-l-4 ${alert.severity === 'High' ? 'border-red-500 bg-red-50' : 
                    alert.severity === 'Medium' ? 'border-orange-500 bg-orange-50' : 'border-yellow-500 bg-yellow-50'} rounded-r-lg mb-3">
                    <i class="fas fa-exclamation-triangle ${severityColor} text-lg mt-0.5"></i>
                    <div class="flex-1">
                        <h4 class="font-medium text-gray-800">${alert.site}</h4>
                        <p class="text-sm text-gray-600">${alert.description}</p>
                        <div class="flex items-center space-x-4 mt-1">
                            <span class="text-xs text-gray-500">${alert.date}</span>
                            <span class="text-xs ${severityColor} font-medium">${alert.severity} Risk</span>
                            <span class="text-xs text-gray-500">${alert.affectedAccounts.toLocaleString()} accounts</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    loadAllBreachAlerts() {
        const container = document.getElementById('all-breach-alerts');
        
        if (!this.breachAlerts?.length) {
            container.innerHTML = '<p class="text-gray-500">No security alerts at this time</p>';
            return;
        }

        container.innerHTML = this.breachAlerts.map(alert => {
            const severityColor = alert.severity === 'High' ? 'text-red-600 bg-red-50 border-red-200' : 
                                 alert.severity === 'Medium' ? 'text-orange-600 bg-orange-50 border-orange-200' : 
                                 'text-yellow-600 bg-yellow-50 border-yellow-200';
            
            return `
                <div class="border ${severityColor} rounded-lg p-4 mb-4">
                    <div class="flex items-start justify-between">
                        <div class="flex-1">
                            <div class="flex items-center space-x-2 mb-2">
                                <h3 class="font-semibold text-gray-800">${alert.site}</h3>
                                <span class="text-xs px-2 py-1 rounded-full ${alert.severity === 'High' ? 'bg-red-100 text-red-800' : 
                                    alert.severity === 'Medium' ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'}">${alert.severity}</span>
                            </div>
                            <p class="text-gray-600 mb-3">${alert.description}</p>
                            <div class="grid grid-cols-3 gap-4 text-sm">
                                <div>
                                    <span class="text-gray-500">Date:</span>
                                    <div class="font-medium">${alert.date}</div>
                                </div>
                                <div>
                                    <span class="text-gray-500">Affected Accounts:</span>
                                    <div class="font-medium">${alert.affectedAccounts.toLocaleString()}</div>
                                </div>
                                <div>
                                    <span class="text-gray-500">Recommended Action:</span>
                                    <div class="font-medium">Change passwords immediately</div>
                                </div>
                            </div>
                        </div>
                        <i class="fas fa-shield-alt text-2xl ${alert.severity === 'High' ? 'text-red-400' : 
                            alert.severity === 'Medium' ? 'text-orange-400' : 'text-yellow-400'}"></i>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Utility Methods
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        const bgColor = type === 'success' ? 'bg-green-500' : 
                       type === 'error' ? 'bg-red-500' : 'bg-blue-500';
        
        notification.className = `fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 transform transition-transform duration-300 translate-x-full`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.classList.remove('translate-x-full');
        }, 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Global functions for onclick handlers
window.showView = function(view) {
    if (window.app) {
        window.app.showView(view);
    }
};

window.generatePassword = function() {
    if (window.app) {
        window.app.generatePassword();
    }
};

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new SecurePassStudent();
});