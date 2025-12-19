// User credentials database
const users = [
    {
        username: 'admin',
        password: 'admin123',
        role: 'Admin',
        fullName: 'Main Administrator'
    },
    {
        username: 'controller1',
        password: 'ctrl123',
        role: 'Controller',
        fullName: 'Controller 1'
    },
    {
        username: 'controller2',
        password: 'ctrl123',
        role: 'Controller',
        fullName: 'Controller 2'
    },
    {
        username: 'controller3',
        password: 'ctrl123',
        role: 'Controller',
        fullName: 'Controller 3'
    },
    {
        username: 'controller4',
        password: 'ctrl123',
        role: 'Controller',
        fullName: 'Controller 4'
    },
    {
        username: 'controller5',
        password: 'ctrl123',
        role: 'Controller',
        fullName: 'Controller 5'
    }
];

// Check if user is already logged in
function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser && window.location.pathname.includes('index.html')) {
        window.location.href = 'dashboard.html';
    }
}

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.textContent = message;
    errorDiv.classList.add('show');
    
    setTimeout(function() {
        errorDiv.classList.remove('show');
    }, 4000);
}

// Handle login form submission
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    
    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            
            // Validate credentials
            const user = users.find(function(u) {
                return u.username === username && u.password === password;
            });
            
            if (user) {
                // Store user session
                const userSession = {
                    username: user.username,
                    role: user.role,
                    fullName: user.fullName,
                    loginTime: new Date().toISOString()
                };
                
                localStorage.setItem('currentUser', JSON.stringify(userSession));
                
                // Redirect to dashboard
                window.location.href = 'dashboard.html';
            } else {
                showError('Invalid username or password. Please try again.');
            }
        });
    }
});
