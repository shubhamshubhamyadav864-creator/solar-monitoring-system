// Authentication JavaScript Module

class AuthManager {
    constructor() {
        this.token = localStorage.getItem('solarToken');
        this.user = JSON.parse(localStorage.getItem('solarUser') || '{}');
        this.baseURL = 'http://localhost:5001/api';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkAuthStatus();
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Register form
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }

        // Navigation between auth pages
        const showRegister = document.getElementById('showRegister');
        if (showRegister) {
            showRegister.addEventListener('click', (e) => {
                e.preventDefault();
                this.showRegisterPage();
            });
        }

        const showLogin = document.getElementById('showLogin');
        if (showLogin) {
            showLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.showLoginPage();
            });
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }

        // Real-time validation
        this.setupRealTimeValidation();
    }

    setupRealTimeValidation() {
        // Email validation
        const emailInputs = document.querySelectorAll('input[type="email"]');
        emailInputs.forEach(input => {
            input.addEventListener('blur', () => this.validateEmail(input));
            input.addEventListener('input', () => this.clearError(input));
        });

        // Password validation
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        passwordInputs.forEach(input => {
            input.addEventListener('blur', () => this.validatePassword(input));
            input.addEventListener('input', () => {
                this.clearError(input);
                if (input.id === 'registerPassword') {
                    this.checkPasswordStrength(input.value);
                }
                if (input.id === 'confirmPassword') {
                    this.validatePasswordMatch();
                }
            });
        });

        // Name validation
        const nameInput = document.getElementById('registerName');
        if (nameInput) {
            nameInput.addEventListener('blur', () => this.validateName(nameInput));
            nameInput.addEventListener('input', () => this.clearError(nameInput));
        }
    }

    validateEmail(input) {
        const email = input.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!email) {
            this.showError(input, 'Email is required');
            return false;
        }
        
        if (!emailRegex.test(email)) {
            this.showError(input, 'Please enter a valid email address');
            return false;
        }
        
        this.showSuccess(input);
        return true;
    }

    validatePassword(input) {
        const password = input.value;
        
        if (!password) {
            this.showError(input, 'Password is required');
            return false;
        }
        
        if (password.length < 6) {
            this.showError(input, 'Password must be at least 6 characters long');
            return false;
        }
        
        this.showSuccess(input);
        return true;
    }

    validateName(input) {
        const name = input.value.trim();
        
        if (!name) {
            this.showError(input, 'Name is required');
            return false;
        }
        
        if (name.length < 2) {
            this.showError(input, 'Name must be at least 2 characters long');
            return false;
        }
        
        this.showSuccess(input);
        return true;
    }

    validatePasswordMatch() {
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const confirmInput = document.getElementById('confirmPassword');
        
        if (!confirmPassword) {
            this.showError(confirmInput, 'Please confirm your password');
            return false;
        }
        
        if (password !== confirmPassword) {
            this.showError(confirmInput, 'Passwords do not match');
            return false;
        }
        
        this.showSuccess(confirmInput);
        return true;
    }

    checkPasswordStrength(password) {
        const strengthIndicator = document.querySelector('.password-strength');
        if (!strengthIndicator) return;

        const strengthBars = strengthIndicator.querySelectorAll('.strength-bar');
        const strengthText = strengthIndicator.querySelector('.strength-text');
        
        let strength = 0;
        
        // Length check
        if (password.length >= 8) strength++;
        if (password.length >= 12) strength++;
        
        // Character variety checks
        if (/[a-z]/.test(password)) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^a-zA-Z0-9]/.test(password)) strength++;

        // Update visual indicators
        strengthBars.forEach((bar, index) => {
            bar.classList.remove('active', 'weak', 'medium', 'strong');
            if (index < strength) {
                bar.classList.add('active');
                if (strength <= 2) {
                    bar.classList.add('weak');
                } else if (strength <= 4) {
                    bar.classList.add('medium');
                } else {
                    bar.classList.add('strong');
                }
            }
        });

        // Update text
        if (strengthText) {
            strengthText.classList.remove('weak', 'medium', 'strong');
            if (strength <= 2) {
                strengthText.textContent = 'Weak password';
                strengthText.classList.add('weak');
            } else if (strength <= 4) {
                strengthText.textContent = 'Medium strength';
                strengthText.classList.add('medium');
            } else {
                strengthText.textContent = 'Strong password';
                strengthText.classList.add('strong');
            }
        }
    }

    showError(input, message) {
        const formGroup = input.closest('.form-group');
        const errorElement = formGroup.querySelector('.error-message');
        
        formGroup.classList.remove('success');
        formGroup.classList.add('error');
        
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
        }
    }

    showSuccess(input) {
        const formGroup = input.closest('.form-group');
        const errorElement = formGroup.querySelector('.error-message');
        
        formGroup.classList.remove('error');
        formGroup.classList.add('success');
        
        if (errorElement) {
            errorElement.classList.remove('show');
        }
    }

    clearError(input) {
        const formGroup = input.closest('.form-group');
        const errorElement = formGroup.querySelector('.error-message');
        
        formGroup.classList.remove('error', 'success');
        
        if (errorElement) {
            errorElement.classList.remove('show');
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const form = e.target;
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        
        // Validate inputs
        const emailValid = this.validateEmail(document.getElementById('loginEmail'));
        const passwordValid = this.validatePassword(document.getElementById('loginPassword'));
        
        if (!emailValid || !passwordValid) {
            return;
        }

        // Show loading state
        this.setFormLoading(form, true);

        try {
            console.log('Attempting login with:', { email, passwordLength: password.length });
            console.log('API URL:', `${this.baseURL}/auth/login`);
            
            const response = await fetch(`${this.baseURL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            console.log('Login response status:', response.status);
            console.log('Login response headers:', response.headers);

            const data = await response.json();
            console.log('Login response data:', data);

            if (data.success) {
                // Store auth data
                this.token = data.data.token;
                this.user = data.data.user;
                
                localStorage.setItem('solarToken', this.token);
                localStorage.setItem('solarUser', JSON.stringify(this.user));
                
                // Show success
                this.showToast('Login successful!', 'success');
                form.classList.add('success');
                
                // Redirect to dashboard after delay
                setTimeout(() => {
                    this.showDashboard();
                }, 1000);
            } else {
                this.showToast(data.message || 'Login failed', 'error');
                form.classList.add('error');
                setTimeout(() => form.classList.remove('error'), 500);
            }
        } catch (error) {
            console.error('Login error:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
            
            // More specific error handling
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                this.showToast('Network error - unable to connect to server', 'error');
            } else if (error.name === 'AbortError') {
                this.showToast('Request timed out. Please try again.', 'error');
            } else {
                this.showToast(`Login failed: ${error.message || 'Unknown error'}`, 'error');
            }
            
            form.classList.add('error');
            setTimeout(() => form.classList.remove('error'), 500);
        } finally {
            this.setFormLoading(form, false);
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        
        const form = e.target;
        const name = document.getElementById('registerName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Validate all inputs
        const nameValid = this.validateName(document.getElementById('registerName'));
        const emailValid = this.validateEmail(document.getElementById('registerEmail'));
        const passwordValid = this.validatePassword(document.getElementById('registerPassword'));
        const matchValid = this.validatePasswordMatch();
        
        if (!nameValid || !emailValid || !passwordValid || !matchValid) {
            return;
        }

        // Show loading state
        this.setFormLoading(form, true);

        try {
            console.log('Attempting registration with:', { name, email, passwordLength: password.length });
            console.log('API URL:', `${this.baseURL}/auth/register`);
            
            const response = await fetch(`${this.baseURL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email, password })
            });

            console.log('Registration response status:', response.status);
            console.log('Registration response headers:', response.headers);

            const data = await response.json();
            console.log('Registration response data:', data);

            if (data.success) {
                // Store auth data
                this.token = data.data.token;
                this.user = data.data.user;
                
                localStorage.setItem('solarToken', this.token);
                localStorage.setItem('solarUser', JSON.stringify(this.user));
                
                // Show success
                this.showToast('Account created successfully!', 'success');
                form.classList.add('success');
                
                // Redirect to dashboard after delay
                setTimeout(() => {
                    this.showDashboard();
                }, 1000);
            } else {
                this.showToast(data.message || 'Registration failed', 'error');
                form.classList.add('error');
                setTimeout(() => form.classList.remove('error'), 500);
            }
        } catch (error) {
            console.error('Registration error:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
            
            // More specific error handling
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                this.showToast('Network error - unable to connect to server', 'error');
            } else if (error.name === 'AbortError') {
                this.showToast('Request timed out. Please try again.', 'error');
            } else {
                this.showToast(`Registration failed: ${error.message || 'Unknown error'}`, 'error');
            }
            
            form.classList.add('error');
            setTimeout(() => form.classList.remove('error'), 500);
        } finally {
            this.setFormLoading(form, false);
        }
    }

    setFormLoading(form, loading) {
        const submitBtn = form.querySelector('button[type="submit"]');
        const btnText = submitBtn.querySelector('.btn-text');
        const btnLoader = submitBtn.querySelector('.btn-loader');
        
        if (loading) {
            form.classList.add('loading');
            submitBtn.disabled = true;
            btnText.style.opacity = '0';
            if (btnLoader) btnLoader.style.display = 'block';
        } else {
            form.classList.remove('loading');
            submitBtn.disabled = false;
            btnText.style.opacity = '1';
            if (btnLoader) btnLoader.style.display = 'none';
        }
    }

    handleLogout() {
        // Clear stored data
        localStorage.removeItem('solarToken');
        localStorage.removeItem('solarUser');
        
        this.token = null;
        this.user = {};
        
        // Show notification
        this.showToast('Logged out successfully', 'info');
        
        // Redirect to login
        this.showLoginPage();
    }

    checkAuthStatus() {
        if (this.token && this.user.id) {
            this.showDashboard();
        } else {
            this.showLoginPage();
        }
    }

    showLoginPage() {
        document.getElementById('loginPage').style.display = 'flex';
        document.getElementById('registerPage').style.display = 'none';
        document.getElementById('dashboardPage').style.display = 'none';
        document.getElementById('loadingScreen').classList.add('hidden');
    }

    showRegisterPage() {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('registerPage').style.display = 'flex';
        document.getElementById('dashboardPage').style.display = 'none';
        document.getElementById('loadingScreen').classList.add('hidden');
    }

    showDashboard() {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('registerPage').style.display = 'none';
        document.getElementById('dashboardPage').style.display = 'flex';
        document.getElementById('loadingScreen').classList.add('hidden');
        
        // Update user info in dashboard
        this.updateUserInfo();
    }

    updateUserInfo() {
        const userName = document.getElementById('userName');
        const userEmail = document.getElementById('userEmail');
        const userInitial = document.getElementById('userInitial');
        
        if (userName && this.user.name) {
            userName.textContent = this.user.name;
        }
        
        if (userEmail && this.user.email) {
            userEmail.textContent = this.user.email;
        }
        
        if (userInitial && this.user.name) {
            userInitial.textContent = this.user.name.charAt(0).toUpperCase();
        }
    }

    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const title = type.charAt(0).toUpperCase() + type.slice(1);
        
        toast.innerHTML = `
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        `;
        
        toastContainer.appendChild(toast);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 5000);
    }

    // Utility method for authenticated API calls
    async authenticatedFetch(url, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`
            }
        };

        const mergedOptions = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, mergedOptions);
            
            // Handle 401 unauthorized
            if (response.status === 401) {
                this.handleLogout();
                return null;
            }
            
            return response;
        } catch (error) {
            console.error('API fetch error:', error);
            this.showToast('Network error occurred', 'error');
            return null;
        }
    }

    // Check if user is authenticated
    isAuthenticated() {
        return !!(this.token && this.user.id);
    }

    // Get current user
    getCurrentUser() {
        return this.user;
    }

    // Get auth token
    getToken() {
        return this.token;
    }
}

// Initialize auth manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});
