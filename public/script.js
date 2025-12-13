console.log('✅ script.js loaded');

// API base URL
const API_BASE = '/api';

// Simple notification
function showMessage(message, type = 'info') {
    const div = document.createElement('div');
    div.textContent = message;
    div.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        background: ${type === 'success' ? '#48bb78' : type === 'error' ? '#f56565' : '#4299e1'};
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// Add animation style
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`;
document.head.appendChild(style);

// Simple fetch wrapper
async function apiFetch(endpoint, method = 'GET', data = null) {
    console.log(`📤 ${method} ${API_BASE}${endpoint}`);
    
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include' // Important for cookies
    };
    
    if (data) {
        options.body = JSON.stringify(data);
        console.log('Request data:', data);
    }
    
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, options);
        console.log(`📥 Response: ${response.status} ${response.statusText}`);
        
        const text = await response.text();
        console.log('Response text:', text);
        
        let result = {};
        if (text) {
            try {
                result = JSON.parse(text);
            } catch (e) {
                console.log('Not JSON response');
                result = { message: text };
            }
        }
        
        if (!response.ok) {
            throw new Error(result.error || `HTTP ${response.status}`);
        }
        
        return result;
        
    } catch (error) {
        console.error('❌ Fetch error:', error);
        showMessage(error.message, 'error');
        throw error;
    }
}

// Auth functions
async function register(username, email, password) {
    try {
        const result = await apiFetch('/auth/register', 'POST', {
            username,
            email,
            password
        });
        
        showMessage('✅ Registration successful! Please login.', 'success');
        setTimeout(() => {
            window.location.href = '/auth';
        }, 1500);
        
    } catch (error) {
        // Error already shown
    }
}

async function login(username, password) {
    try {
        const result = await apiFetch('/auth/login', 'POST', {
            username,
            password
        });
        
        showMessage('✅ Login successful!', 'success');
        setTimeout(() => {
            window.location.href = '/dashboard';
        }, 1000);
        
    } catch (error) {
        // Error already shown
    }
}

function logout() {
    document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    showMessage('Logged out', 'info');
    setTimeout(() => {
        window.location.href = '/';
    }, 1000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 Page loaded:', window.location.pathname);
    
    // Test backend connection
    apiFetch('/health', 'GET')
        .then(data => console.log('Backend health:', data))
        .catch(err => console.log('Backend not responding'));
    
    // Handle auth form
    const authForm = document.getElementById('authForm');
    if (authForm) {
        console.log('🔐 Auth form found');
        
        authForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            console.log('Form submitted');
            
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            
            // Check if email field exists (register page)
            const emailInput = document.getElementById('email');
            const email = emailInput ? emailInput.value.trim() : '';
            
            // Check if we're on register page
            const isRegister = window.location.search.includes('register=true') || emailInput;
            
            if (isRegister) {
                if (!email) {
                    showMessage('Email is required', 'error');
                    return;
                }
                await register(username, email, password);
            } else {
                await login(username, password);
            }
        });
    }
    
    // Handle logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
        });
    }
});