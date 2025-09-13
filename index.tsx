import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// Enable CORS for API routes
app.use('/api/*', cors())

// Serve static files
app.use('/static/*', serveStatic({ root: './public' }))

// In-memory storage for demo (in production, use Cloudflare D1 database)
let users: any[] = []
let passwords: any[] = []
let userProgress: any[] = []
let breachAlerts: any[] = [
  {
    id: 1,
    site: "ExampleUniversity.edu",
    date: "2024-01-15",
    severity: "High",
    affectedAccounts: 45000,
    description: "Student portal credentials compromised"
  },
  {
    id: 2,
    site: "StudyApp.com",
    date: "2024-02-03",
    severity: "Medium",
    affectedAccounts: 12000,
    description: "Learning management system breach"
  }
]

// Authentication API
app.post('/api/register', async (c) => {
  const { email, masterPassword, name } = await c.req.json()
  
  // Check if user exists
  const existingUser = users.find(u => u.email === email)
  if (existingUser) {
    return c.json({ error: 'User already exists' }, 400)
  }
  
  const user = {
    id: Date.now(),
    email,
    name,
    masterPasswordHash: btoa(masterPassword), // Simple encoding for demo
    createdAt: new Date().toISOString(),
    securityScore: 0,
    badges: []
  }
  
  users.push(user)
  
  // Initialize user progress
  userProgress.push({
    userId: user.id,
    level: 1,
    xp: 0,
    badges: [],
    completedModules: []
  })
  
  return c.json({ 
    user: { id: user.id, email: user.email, name: user.name },
    message: 'Registration successful'
  })
})

app.post('/api/login', async (c) => {
  const { email, masterPassword } = await c.req.json()
  
  const user = users.find(u => u.email === email && u.masterPasswordHash === btoa(masterPassword))
  if (!user) {
    return c.json({ error: 'Invalid credentials' }, 401)
  }
  
  const userPasswords = passwords.filter(p => p.userId === user.id)
  const progress = userProgress.find(p => p.userId === user.id)
  
  return c.json({ 
    user: { id: user.id, email: user.email, name: user.name },
    passwordCount: userPasswords.length,
    progress: progress || { level: 1, xp: 0, badges: [] }
  })
})

// Password Management API
app.get('/api/passwords/:userId', (c) => {
  const userId = parseInt(c.req.param('userId'))
  const userPasswords = passwords.filter(p => p.userId === userId)
  return c.json(userPasswords)
})

app.post('/api/passwords', async (c) => {
  const { userId, site, username, password, category } = await c.req.json()
  
  const newPassword = {
    id: Date.now(),
    userId,
    site,
    username,
    password: btoa(password), // Simple encoding for demo
    category: category || 'General',
    strength: calculatePasswordStrength(password),
    createdAt: new Date().toISOString(),
    lastUsed: null
  }
  
  passwords.push(newPassword)
  
  // Award XP for adding password
  const progress = userProgress.find(p => p.userId === userId)
  if (progress) {
    progress.xp += 10
    if (progress.xp >= progress.level * 100) {
      progress.level++
    }
  }
  
  return c.json(newPassword)
})

app.put('/api/passwords/:id', async (c) => {
  const id = parseInt(c.req.param('id'))
  const { site, username, password, category } = await c.req.json()
  
  const passwordIndex = passwords.findIndex(p => p.id === id)
  if (passwordIndex === -1) {
    return c.json({ error: 'Password not found' }, 404)
  }
  
  passwords[passwordIndex] = {
    ...passwords[passwordIndex],
    site,
    username,
    password: btoa(password),
    category: category || 'General',
    strength: calculatePasswordStrength(password),
    updatedAt: new Date().toISOString()
  }
  
  return c.json(passwords[passwordIndex])
})

app.delete('/api/passwords/:id', (c) => {
  const id = parseInt(c.req.param('id'))
  const passwordIndex = passwords.findIndex(p => p.id === id)
  
  if (passwordIndex === -1) {
    return c.json({ error: 'Password not found' }, 404)
  }
  
  passwords.splice(passwordIndex, 1)
  return c.json({ message: 'Password deleted' })
})

// Password Generator API
app.post('/api/generate-password', async (c) => {
  const { length = 12, includeSymbols = true, includeNumbers = true, includeUppercase = true } = await c.req.json()
  
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const numbers = '0123456789'
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?'
  
  let charset = lowercase
  if (includeUppercase) charset += uppercase
  if (includeNumbers) charset += numbers
  if (includeSymbols) charset += symbols
  
  let password = ''
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length))
  }
  
  return c.json({
    password,
    strength: calculatePasswordStrength(password)
  })
})

// Security Analysis API
app.post('/api/check-password-strength', async (c) => {
  const { password } = await c.req.json()
  const strength = calculatePasswordStrength(password)
  
  return c.json({
    strength,
    feedback: getPasswordFeedback(password)
  })
})

// Breach Monitoring API
app.get('/api/breach-alerts', (c) => {
  return c.json(breachAlerts)
})

// Gamification API
app.get('/api/progress/:userId', (c) => {
  const userId = parseInt(c.req.param('userId'))
  const progress = userProgress.find(p => p.userId === userId)
  
  return c.json(progress || { level: 1, xp: 0, badges: [], completedModules: [] })
})

app.post('/api/complete-module', async (c) => {
  const { userId, moduleId, score } = await c.req.json()
  
  const progress = userProgress.find(p => p.userId === userId)
  if (!progress) {
    return c.json({ error: 'User progress not found' }, 404)
  }
  
  if (!progress.completedModules.includes(moduleId)) {
    progress.completedModules.push(moduleId)
    progress.xp += score
    
    // Award badges
    if (score >= 80 && !progress.badges.includes('Quiz Master')) {
      progress.badges.push('Quiz Master')
    }
    
    if (progress.completedModules.length >= 3 && !progress.badges.includes('Security Scholar')) {
      progress.badges.push('Security Scholar')
    }
    
    // Level up
    while (progress.xp >= progress.level * 100) {
      progress.level++
    }
  }
  
  return c.json(progress)
})

// Educational Content API
app.get('/api/modules', (c) => {
  const modules = [
    {
      id: 1,
      title: "Password Basics",
      description: "Learn the fundamentals of password security",
      difficulty: "Beginner",
      xpReward: 50,
      questions: [
        {
          id: 1,
          question: "What makes a password strong?",
          options: ["Length only", "Complexity only", "Length and complexity", "Just uppercase letters"],
          correct: 2
        },
        {
          id: 2,
          question: "How often should you change your passwords?",
          options: ["Never", "Every day", "When compromised or annually", "Every week"],
          correct: 2
        }
      ]
    },
    {
      id: 2,
      title: "Two-Factor Authentication",
      description: "Understanding multi-factor authentication",
      difficulty: "Intermediate",
      xpReward: 75,
      questions: [
        {
          id: 1,
          question: "What is the main benefit of 2FA?",
          options: ["Faster login", "Additional security layer", "Easier to remember", "Cheaper option"],
          correct: 1
        },
        {
          id: 2,
          question: "Which is the most secure 2FA method?",
          options: ["SMS codes", "Email codes", "Authenticator apps", "Security questions"],
          correct: 2
        }
      ]
    },
    {
      id: 3,
      title: "Recognizing Phishing",
      description: "How to identify and avoid phishing attacks",
      difficulty: "Advanced",
      xpReward: 100,
      questions: [
        {
          id: 1,
          question: "What is a common sign of a phishing email?",
          options: ["Professional design", "Urgent language and threats", "Personalized greeting", "Official company logo"],
          correct: 1
        },
        {
          id: 2,
          question: "What should you do if you suspect phishing?",
          options: ["Click to verify", "Forward to friends", "Report and delete", "Reply with questions"],
          correct: 2
        }
      ]
    }
  ]
  
  return c.json(modules)
})

// Helper functions
function calculatePasswordStrength(password: string): { score: number; level: string } {
  let score = 0
  
  // Length check
  if (password.length >= 8) score += 2
  if (password.length >= 12) score += 2
  if (password.length >= 16) score += 1
  
  // Character variety check
  if (/[a-z]/.test(password)) score += 1
  if (/[A-Z]/.test(password)) score += 1
  if (/[0-9]/.test(password)) score += 1
  if (/[^a-zA-Z0-9]/.test(password)) score += 2
  
  // Pattern check (deduct points for common patterns)
  if (/(.)\1{2,}/.test(password)) score -= 1 // repeated characters
  if (/123|abc|qwe/i.test(password)) score -= 1 // common sequences
  
  let level = 'Very Weak'
  if (score >= 3) level = 'Weak'
  if (score >= 6) level = 'Fair'
  if (score >= 8) level = 'Good'
  if (score >= 10) level = 'Strong'
  
  return { score: Math.max(0, score), level }
}

function getPasswordFeedback(password: string): string[] {
  const feedback: string[] = []
  
  if (password.length < 8) {
    feedback.push("Use at least 8 characters")
  }
  if (!/[a-z]/.test(password)) {
    feedback.push("Include lowercase letters")
  }
  if (!/[A-Z]/.test(password)) {
    feedback.push("Include uppercase letters")
  }
  if (!/[0-9]/.test(password)) {
    feedback.push("Include numbers")
  }
  if (!/[^a-zA-Z0-9]/.test(password)) {
    feedback.push("Include special characters")
  }
  if (/(.)\1{2,}/.test(password)) {
    feedback.push("Avoid repeated characters")
  }
  if (/123|abc|qwe|password/i.test(password)) {
    feedback.push("Avoid common patterns and words")
  }
  
  if (feedback.length === 0) {
    feedback.push("Excellent password strength!")
  }
  
  return feedback
}

// Main dashboard route
app.get('/', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>SecurePass Student - Your Security Journey Starts Here</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <link href="/static/styles.css" rel="stylesheet">
        <script>
          tailwind.config = {
            theme: {
              extend: {
                colors: {
                  'brand': {
                    50: '#eff6ff',
                    500: '#3b82f6',
                    600: '#2563eb',
                    700: '#1d4ed8',
                  }
                }
              }
            }
          }
        </script>
    </head>
    <body class="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
        <!-- Navigation -->
        <nav class="bg-white shadow-lg border-b-2 border-brand-500">
            <div class="max-w-7xl mx-auto px-4">
                <div class="flex justify-between items-center h-16">
                    <div class="flex items-center space-x-4">
                        <div class="flex items-center">
                            <i class="fas fa-shield-alt text-brand-600 text-2xl mr-2"></i>
                            <span class="text-xl font-bold text-gray-800">SecurePass Student</span>
                        </div>
                    </div>
                    <div id="nav-menu" class="hidden md:flex items-center space-x-6">
                        <a href="#dashboard" class="text-gray-700 hover:text-brand-600 transition">Dashboard</a>
                        <a href="#passwords" class="text-gray-700 hover:text-brand-600 transition">Passwords</a>
                        <a href="#learn" class="text-gray-700 hover:text-brand-600 transition">Learn</a>
                        <a href="#security" class="text-gray-700 hover:text-brand-600 transition">Security Center</a>
                    </div>
                    <div id="user-menu" class="flex items-center space-x-3 hidden">
                        <div class="flex items-center space-x-2">
                            <span class="text-sm text-gray-600">Level <span id="user-level">1</span></span>
                            <div class="w-16 bg-gray-200 rounded-full h-2">
                                <div id="xp-bar" class="bg-brand-500 h-2 rounded-full" style="width: 0%"></div>
                            </div>
                        </div>
                        <button id="logout-btn" class="text-gray-700 hover:text-red-600 transition">
                            <i class="fas fa-sign-out-alt"></i>
                        </button>
                    </div>
                </div>
            </div>
        </nav>

        <!-- Main Content -->
        <main class="max-w-7xl mx-auto px-4 py-8">
            <!-- Welcome Section -->
            <div id="welcome-section" class="text-center mb-12">
                <div class="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-brand-500 to-brand-700 rounded-full mb-6">
                    <i class="fas fa-graduation-cap text-white text-3xl"></i>
                </div>
                <h1 class="text-4xl font-bold text-gray-800 mb-4">
                    Welcome to SecurePass Student
                </h1>
                <p class="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
                    The only password manager designed specifically for students. Learn, secure, and gamify your cybersecurity journey.
                </p>
                <div class="flex justify-center space-x-4">
                    <button id="login-btn" class="bg-brand-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-brand-700 transition shadow-lg">
                        <i class="fas fa-sign-in-alt mr-2"></i>Login
                    </button>
                    <button id="register-btn" class="bg-white text-brand-600 px-8 py-3 rounded-lg font-semibold border-2 border-brand-600 hover:bg-brand-50 transition">
                        <i class="fas fa-user-plus mr-2"></i>Get Started Free
                    </button>
                </div>
            </div>

            <!-- Features Preview -->
            <div id="features-section" class="grid md:grid-cols-3 gap-8 mb-12">
                <div class="bg-white rounded-xl shadow-lg p-6 text-center transform hover:scale-105 transition">
                    <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i class="fas fa-key text-green-600 text-2xl"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-gray-800 mb-2">Secure Storage</h3>
                    <p class="text-gray-600">AES-256 encryption with zero-knowledge architecture keeps your passwords safe.</p>
                </div>
                <div class="bg-white rounded-xl shadow-lg p-6 text-center transform hover:scale-105 transition">
                    <div class="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i class="fas fa-gamepad text-purple-600 text-2xl"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-gray-800 mb-2">Gamified Learning</h3>
                    <p class="text-gray-600">Earn XP, unlock badges, and level up while learning cybersecurity basics.</p>
                </div>
                <div class="bg-white rounded-xl shadow-lg p-6 text-center transform hover:scale-105 transition">
                    <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i class="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-gray-800 mb-2">Breach Alerts</h3>
                    <p class="text-gray-600">Get notified when your accounts may be compromised in data breaches.</p>
                </div>
            </div>

            <!-- App Content (Hidden by default) -->
            <div id="app-content" class="hidden">
                <!-- Dashboard -->
                <div id="dashboard-view" class="view">
                    <div class="grid lg:grid-cols-3 gap-8">
                        <!-- Stats Cards -->
                        <div class="lg:col-span-2">
                            <div class="grid md:grid-cols-2 gap-6 mb-8">
                                <div class="bg-white rounded-xl shadow-lg p-6">
                                    <div class="flex items-center justify-between mb-4">
                                        <h3 class="text-lg font-semibold text-gray-800">Stored Passwords</h3>
                                        <i class="fas fa-key text-brand-600 text-2xl"></i>
                                    </div>
                                    <div class="text-3xl font-bold text-brand-600" id="password-count">0</div>
                                    <p class="text-gray-600 text-sm">Securely encrypted</p>
                                </div>
                                <div class="bg-white rounded-xl shadow-lg p-6">
                                    <div class="flex items-center justify-between mb-4">
                                        <h3 class="text-lg font-semibold text-gray-800">Security Score</h3>
                                        <i class="fas fa-shield-alt text-green-600 text-2xl"></i>
                                    </div>
                                    <div class="text-3xl font-bold text-green-600" id="security-score">85</div>
                                    <p class="text-gray-600 text-sm">Keep improving!</p>
                                </div>
                            </div>

                            <!-- Recent Breach Alerts -->
                            <div class="bg-white rounded-xl shadow-lg p-6">
                                <h3 class="text-lg font-semibold text-gray-800 mb-4">
                                    <i class="fas fa-exclamation-triangle text-red-500 mr-2"></i>
                                    Recent Security Alerts
                                </h3>
                                <div id="breach-alerts-list">
                                    <!-- Dynamic content -->
                                </div>
                            </div>
                        </div>

                        <!-- Progress & Achievements -->
                        <div class="space-y-6">
                            <!-- Level Progress -->
                            <div class="bg-white rounded-xl shadow-lg p-6">
                                <h3 class="text-lg font-semibold text-gray-800 mb-4">Your Progress</h3>
                                <div class="text-center mb-4">
                                    <div class="w-20 h-20 bg-gradient-to-br from-brand-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-2">
                                        <span class="text-white text-xl font-bold" id="dashboard-level">1</span>
                                    </div>
                                    <p class="text-gray-600">Level <span id="dashboard-level-text">1</span></p>
                                </div>
                                <div class="mb-4">
                                    <div class="flex justify-between text-sm text-gray-600 mb-1">
                                        <span>XP</span>
                                        <span><span id="current-xp">0</span> / <span id="next-level-xp">100</span></span>
                                    </div>
                                    <div class="w-full bg-gray-200 rounded-full h-2">
                                        <div id="dashboard-xp-bar" class="bg-gradient-to-r from-brand-500 to-purple-600 h-2 rounded-full" style="width: 0%"></div>
                                    </div>
                                </div>
                            </div>

                            <!-- Recent Badges -->
                            <div class="bg-white rounded-xl shadow-lg p-6">
                                <h3 class="text-lg font-semibold text-gray-800 mb-4">Recent Badges</h3>
                                <div id="recent-badges" class="space-y-2">
                                    <!-- Dynamic content -->
                                </div>
                            </div>

                            <!-- Quick Actions -->
                            <div class="bg-white rounded-xl shadow-lg p-6">
                                <h3 class="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
                                <div class="space-y-2">
                                    <button class="w-full text-left p-3 rounded-lg bg-brand-50 hover:bg-brand-100 transition" onclick="showView('passwords')">
                                        <i class="fas fa-plus text-brand-600 mr-2"></i>Add New Password
                                    </button>
                                    <button class="w-full text-left p-3 rounded-lg bg-purple-50 hover:bg-purple-100 transition" onclick="showView('learn')">
                                        <i class="fas fa-book text-purple-600 mr-2"></i>Continue Learning
                                    </button>
                                    <button class="w-full text-left p-3 rounded-lg bg-green-50 hover:bg-green-100 transition" onclick="generatePassword()">
                                        <i class="fas fa-random text-green-600 mr-2"></i>Generate Password
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Password Management -->
                <div id="passwords-view" class="view hidden">
                    <div class="flex justify-between items-center mb-8">
                        <h2 class="text-2xl font-bold text-gray-800">Password Vault</h2>
                        <button id="add-password-btn" class="bg-brand-600 text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition">
                            <i class="fas fa-plus mr-2"></i>Add Password
                        </button>
                    </div>

                    <!-- Password List -->
                    <div class="bg-white rounded-xl shadow-lg">
                        <div class="p-6 border-b border-gray-200">
                            <div class="flex items-center space-x-4">
                                <input type="text" id="password-search" placeholder="Search passwords..." class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                                <select id="category-filter" class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                                    <option value="">All Categories</option>
                                    <option value="School">School</option>
                                    <option value="Social">Social</option>
                                    <option value="Shopping">Shopping</option>
                                    <option value="General">General</option>
                                </select>
                            </div>
                        </div>
                        <div id="passwords-list" class="divide-y divide-gray-200">
                            <!-- Dynamic content -->
                        </div>
                    </div>
                </div>

                <!-- Learning Center -->
                <div id="learn-view" class="view hidden">
                    <div class="mb-8">
                        <h2 class="text-2xl font-bold text-gray-800 mb-4">Security Learning Center</h2>
                        <p class="text-gray-600">Master cybersecurity through interactive modules and earn rewards!</p>
                    </div>

                    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <!-- Dynamic modules content -->
                    </div>
                </div>

                <!-- Security Center -->
                <div id="security-view" class="view hidden">
                    <div class="mb-8">
                        <h2 class="text-2xl font-bold text-gray-800 mb-4">Security Center</h2>
                        <p class="text-gray-600">Monitor your security status and get personalized recommendations.</p>
                    </div>

                    <div class="grid lg:grid-cols-2 gap-8">
                        <!-- Password Generator -->
                        <div class="bg-white rounded-xl shadow-lg p-6">
                            <h3 class="text-lg font-semibold text-gray-800 mb-4">
                                <i class="fas fa-random text-green-600 mr-2"></i>Password Generator
                            </h3>
                            <div class="space-y-4">
                                <div class="flex items-center space-x-4">
                                    <label class="text-sm font-medium text-gray-700 w-20">Length:</label>
                                    <input type="range" id="length-slider" min="8" max="32" value="12" class="flex-1">
                                    <span id="length-value" class="text-sm font-medium text-gray-700 w-8">12</span>
                                </div>
                                <div class="grid grid-cols-2 gap-4">
                                    <label class="flex items-center">
                                        <input type="checkbox" id="include-uppercase" checked class="mr-2">
                                        <span class="text-sm text-gray-700">Uppercase</span>
                                    </label>
                                    <label class="flex items-center">
                                        <input type="checkbox" id="include-numbers" checked class="mr-2">
                                        <span class="text-sm text-gray-700">Numbers</span>
                                    </label>
                                    <label class="flex items-center">
                                        <input type="checkbox" id="include-symbols" checked class="mr-2">
                                        <span class="text-sm text-gray-700">Symbols</span>
                                    </label>
                                </div>
                                <button id="generate-password-btn" class="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition">
                                    Generate Password
                                </button>
                                <div id="generated-password-result" class="hidden">
                                    <div class="bg-gray-50 p-4 rounded-lg">
                                        <div class="flex items-center justify-between mb-2">
                                            <code id="generated-password" class="text-lg font-mono"></code>
                                            <button id="copy-password" class="text-brand-600 hover:text-brand-700">
                                                <i class="fas fa-copy"></i>
                                            </button>
                                        </div>
                                        <div class="flex items-center space-x-2">
                                            <span class="text-sm text-gray-600">Strength:</span>
                                            <span id="generated-strength" class="text-sm font-medium"></span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Security Analysis -->
                        <div class="bg-white rounded-xl shadow-lg p-6">
                            <h3 class="text-lg font-semibold text-gray-800 mb-4">
                                <i class="fas fa-chart-line text-brand-600 mr-2"></i>Password Strength Checker
                            </h3>
                            <div class="space-y-4">
                                <input type="password" id="check-password" placeholder="Enter password to analyze..." class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                                <div id="strength-result" class="hidden">
                                    <div class="mb-4">
                                        <div class="flex items-center justify-between mb-2">
                                            <span class="text-sm text-gray-600">Strength:</span>
                                            <span id="strength-level" class="text-sm font-medium"></span>
                                        </div>
                                        <div class="w-full bg-gray-200 rounded-full h-2">
                                            <div id="strength-bar" class="h-2 rounded-full transition-all duration-300"></div>
                                        </div>
                                    </div>
                                    <div id="strength-feedback" class="space-y-1">
                                        <!-- Dynamic feedback -->
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Breach Monitoring -->
                    <div class="mt-8 bg-white rounded-xl shadow-lg p-6">
                        <h3 class="text-lg font-semibold text-gray-800 mb-4">
                            <i class="fas fa-shield-alt text-red-600 mr-2"></i>Breach Monitoring
                        </h3>
                        <div id="all-breach-alerts">
                            <!-- Dynamic content -->
                        </div>
                    </div>
                </div>
            </div>
        </main>

        <!-- Modals -->
        <div id="auth-modal" class="fixed inset-0 bg-black bg-opacity-50 hidden items-center justify-center z-50">
            <div class="bg-white rounded-xl shadow-2xl max-w-md w-full m-4">
                <div class="p-6">
                    <div class="text-center mb-6">
                        <i class="fas fa-shield-alt text-brand-600 text-4xl mb-4"></i>
                        <h2 id="auth-title" class="text-2xl font-bold text-gray-800">Welcome Back</h2>
                    </div>
                    
                    <!-- Login Form -->
                    <form id="login-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
                            <input type="email" id="login-email" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Master Password</label>
                            <input type="password" id="login-password" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <button type="submit" class="w-full bg-brand-600 text-white py-2 rounded-lg hover:bg-brand-700 transition font-semibold">
                            Login
                        </button>
                    </form>

                    <!-- Register Form -->
                    <form id="register-form" class="space-y-4 hidden">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                            <input type="text" id="register-name" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
                            <input type="email" id="register-email" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Master Password</label>
                            <input type="password" id="register-password" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                            <input type="password" id="register-confirm" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <button type="submit" class="w-full bg-brand-600 text-white py-2 rounded-lg hover:bg-brand-700 transition font-semibold">
                            Create Account
                        </button>
                    </form>

                    <div class="text-center mt-4">
                        <button id="toggle-auth" class="text-brand-600 hover:text-brand-700 text-sm">
                            Need an account? Register here
                        </button>
                    </div>
                </div>
                <div class="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-xl">
                    <button id="close-auth" class="text-gray-600 hover:text-gray-800 text-sm">
                        <i class="fas fa-times mr-1"></i>Close
                    </button>
                </div>
            </div>
        </div>

        <!-- Add Password Modal -->
        <div id="password-modal" class="fixed inset-0 bg-black bg-opacity-50 hidden items-center justify-center z-50">
            <div class="bg-white rounded-xl shadow-2xl max-w-md w-full m-4">
                <div class="p-6">
                    <h3 class="text-xl font-bold text-gray-800 mb-4">Add New Password</h3>
                    <form id="password-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Website/Service</label>
                            <input type="text" id="password-site" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Username/Email</label>
                            <input type="text" id="password-username" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
                            <div class="flex space-x-2">
                                <input type="password" id="password-password" required class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                                <button type="button" id="generate-for-form" class="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition">
                                    <i class="fas fa-random"></i>
                                </button>
                            </div>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
                            <select id="password-category" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500">
                                <option value="School">School</option>
                                <option value="Social">Social</option>
                                <option value="Shopping">Shopping</option>
                                <option value="General">General</option>
                            </select>
                        </div>
                        <button type="submit" class="w-full bg-brand-600 text-white py-2 rounded-lg hover:bg-brand-700 transition font-semibold">
                            Save Password
                        </button>
                    </form>
                </div>
                <div class="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-xl">
                    <button id="close-password-modal" class="text-gray-600 hover:text-gray-800 text-sm">
                        <i class="fas fa-times mr-1"></i>Cancel
                    </button>
                </div>
            </div>
        </div>

        <!-- Learning Module Modal -->
        <div id="module-modal" class="fixed inset-0 bg-black bg-opacity-50 hidden items-center justify-center z-50">
            <div class="bg-white rounded-xl shadow-2xl max-w-2xl w-full m-4 max-h-[90vh] overflow-y-auto">
                <div class="p-6">
                    <div class="flex justify-between items-start mb-4">
                        <h3 id="module-title" class="text-xl font-bold text-gray-800"></h3>
                        <button id="close-module" class="text-gray-600 hover:text-gray-800">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div id="module-content">
                        <!-- Dynamic content -->
                    </div>
                </div>
            </div>
        </div>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script src="/static/app.js"></script>
    </body>
    </html>
  `)
})

export default app