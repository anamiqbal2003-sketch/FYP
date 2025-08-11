function setupAuthHandlers() {
    const loginForm = document.getElementById("auth-form");
    const loginBtn = document.getElementById("login-btn");
    const signupBtn = document.getElementById("signup-btn");
    const errorDiv = document.getElementById("auth-error");

    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        console.log("Form submission prevented");
    });

    loginBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        console.log("Login attempt started");
        
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!email || !password) {
            errorDiv.textContent = "Please enter both email and password";
            errorDiv.style.display = "block";
            return;
        }

        try {
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
            
            const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
            console.log("Login successful:", userCredential.user.email);
            
            errorDiv.style.display = "none";
            loginForm.reset();
            
        } catch (error) {
            console.error("Login error:", error);
            errorDiv.textContent = error.message;
            errorDiv.style.display = "block";
        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = "Login";
        }
    });

    signupBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        console.log("Signup attempt started");
        
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!email || !password) {
            errorDiv.textContent = "Please enter both email and password";
            errorDiv.style.display = "block";
            return;
        }

        try {
            signupBtn.disabled = true;
            signupBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';
            
            const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
            console.log("Signup successful:", userCredential.user.email);
            
            errorDiv.style.display = "none";
            loginForm.reset();
            
        } catch (error) {
            console.error("Signup error:", error);
            errorDiv.textContent = error.message;
            errorDiv.style.display = "block";
        } finally {
            signupBtn.disabled = false;
            signupBtn.textContent = "Sign Up";
        }
    });
}

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM fully loaded');
    initializeApp();
});

async function initializeApp() {
    try {
        // Make sure Firebase is not already initialized
        if (firebase.apps.length) {
            await firebase.app().delete();
        }
        
        // Firebase configuration
        const firebaseConfig = {
            apiKey: "AIzaSyATgD2eqD862o1snAdLddcxa-PRLfHIdbE",
            authDomain: "personal-learning-tracker.firebaseapp.com",
            projectId: "personal-learning-tracker",
            storageBucket: "personal-learning-tracker.firebasestorage.app",
            messagingSenderId: "674543596910",
            appId: "1:674543596910:web:e85eabbc1359fda56c7d7f",
            measurementId: "G-0CTV192KP3"
        };

        // Initialize Firebase
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }
        
        // Initialize auth and db
        auth = firebase.auth();
        db = firebase.firestore();
        5
        // Enable offline persistence
        db.enablePersistence()
            .catch((err) => {
                if (err.code == 'failed-precondition') {
                    console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
                } else if (err.code == 'unimplemented') {
                    console.warn('The current browser does not support offline persistence');
                }
            });
            
        // Wait for auth to be ready before setting up listeners
        auth.onAuthStateChanged(async (user) => {
            console.log("Auth state changed:", user ? user.email : "No user");
            if (user) {
                console.log("User is signed in:", user.email);
                // Create or update user profile
                try {
                    // First check if the user document exists
                    const userDoc = await db.collection("users").doc(user.uid).get();
                    
                    if (!userDoc.exists) {
                        // Create new user profile
                        await db.collection("users").doc(user.uid).set({
                            email: user.email,
                            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                            lastLogin: firebase.firestore.FieldValue.serverTimestamp()
                        });
                        console.log("Created new user profile");
                    } else {
                        // Update last login
                        await db.collection("users").doc(user.uid).update({
                            lastLogin: firebase.firestore.FieldValue.serverTimestamp()
                        });
                        console.log("Updated user last login");
                    }
                } catch (error) {
                    console.error("Error managing user profile:", error);
                    if (error.code === 'permission-denied') {
                        console.error("Permission denied. Attempting to deploy Firestore rules...");
                        alert("First-time setup: Please wait while we configure your account...");
                        
                        // Wait a moment before trying again
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        
                        try {
                            await db.collection("users").doc(user.uid).set({
                                email: user.email,
                                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                                lastLogin: firebase.firestore.FieldValue.serverTimestamp()
                            });
                            console.log("Successfully created user profile after delay");
                        } catch (retryError) {
                            console.error("Final error creating user profile:", retryError);
                            alert("Error: Unable to set up your account. Please try logging out and back in.");
                        }
                    }
                }
            } else {
                console.log("User is signed out");
                // Clean up any existing listeners
                if (window.unsubscribeSkills) window.unsubscribeSkills();
                if (window.unsubscribeSessions) window.unsubscribeSessions();
                if (window.unsubscribeResources) window.unsubscribeResources();
            }
            updateUI(user);
        });

        console.log("Firebase initialized successfully");
        
        // Set up form handlers after Firebase is initialized
        setupSkillForm();
        setupAuthHandlers();
        
        // Set up single authentication state observer
        auth.onAuthStateChanged((user) => {
            console.log("Auth state changed:", user ? user.email : "No user");
            if (user) {
                console.log("User is signed in:", user.email);
            } else {
                console.log("User is signed out");
                // Clean up any existing listeners
                if (window.unsubscribeSkills) window.unsubscribeSkills();
                if (window.unsubscribeSessions) window.unsubscribeSessions();
                if (window.unsubscribeResources) window.unsubscribeResources();
            }
            updateUI(user);
        });

    } catch (error) {
        console.error("Error initializing app:", error);
    }
}

// Firebase will be initialized in initializeApp() function

// Declare Firebase auth and db variables
let auth;
let db;

// Navigation functionality
function switchPage(pageId) {
    console.log("Switching to page:", pageId);
    
    try {
        // Update sidebar menu
        document.querySelectorAll('.sidebar-menu li').forEach(item => {
            if (item.getAttribute('data-page') === pageId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
        
        // Hide all pages first
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
            console.log("Removing active from:", page.id);
        });
        
        // Show selected page
        const selectedPage = document.getElementById(pageId);
        if (!selectedPage) {
            console.error("Page not found:", pageId);
            return;
        }
        
        selectedPage.classList.add('active');
        console.log("Added active to:", pageId);
        
        // Update page title
        const menuItem = document.querySelector(`[data-page="${pageId}"]`);
        if (menuItem) {
            document.getElementById('page-title').textContent = 
                menuItem.querySelector('span').textContent;
        }
        
        // Refresh the page content
        switch(pageId) {
            case 'skill-management':
                loadSkills();
                break;
            case 'session-tracking':
                loadSessions();
                populateSkillSelect();
                break;
            case 'resource-library':
                loadResources();
                populateResourceSkillSelect();
                break;
            case 'dashboard':
                updateDashboard();
                break;
        }
    } catch (error) {
        console.error("Error switching page:", error);
    }
}

// Add click handlers to menu items
document.querySelectorAll('.sidebar-menu li').forEach(menuItem => {
    menuItem.addEventListener('click', () => {
        const pageId = menuItem.getAttribute('data-page');
        switchPage(pageId);
    });
});

// Authentication functions
document.getElementById("signup-btn").addEventListener("click", async () => {
    try {
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const errorDiv = document.getElementById("auth-error");
        const signupBtn = document.getElementById("signup-btn");

        // Clear previous errors
        errorDiv.style.display = "none";
        errorDiv.textContent = "";

        // Validate inputs
        if (!email || !password) {
            errorDiv.textContent = "Please enter both email and password";
            errorDiv.style.display = "block";
            return;
        }

        if (password.length < 6) {
            errorDiv.textContent = "Password must be at least 6 characters long";
            errorDiv.style.display = "block";
            return;
        }

        // Disable button and show loading state
        signupBtn.disabled = true;
        signupBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';

        // Create account
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        console.log("User signed up successfully:", user.email);
        
        // Update UI
        updateUI(user);
        document.getElementById("email").value = "";
        document.getElementById("password").value = "";

    } catch (error) {
        console.error("Sign up error:", error);
        const errorDiv = document.getElementById("auth-error");
        
        // Show user-friendly error message
        let errorMessage = "Failed to create account. ";
        switch (error.code) {
            case 'auth/email-already-in-use':
                errorMessage += "An account already exists with this email.";
                break;
            case 'auth/invalid-email':
                errorMessage += "Invalid email format.";
                break;
            case 'auth/weak-password':
                errorMessage += "Password is too weak.";
                break;
            default:
                errorMessage += error.message;
        }
        
        errorDiv.textContent = errorMessage;
        errorDiv.style.display = "block";
    } finally {
        // Reset button state
        const signupBtn = document.getElementById("signup-btn");
        signupBtn.disabled = false;
        signupBtn.textContent = "Sign Up";
    }
});

// Add event listener for form submission
document.getElementById("auth-form").addEventListener("submit", (e) => {
    e.preventDefault(); // Prevent default form submission
});

// Login button click handler
document.getElementById("login-btn").addEventListener("click", async (e) => {
    e.preventDefault();
    console.log("Login button clicked"); // Debug log
    
    try {
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const errorDiv = document.getElementById("auth-error");
        const loginBtn = document.getElementById("login-btn");

        console.log("Attempting login for email:", email); // Debug log

        // Clear previous errors
        errorDiv.style.display = "none";
        errorDiv.textContent = "";

        // Validate inputs
        if (!email || !password) {
            errorDiv.textContent = "Please enter both email and password";
            errorDiv.style.display = "block";
            return;
        }

        // Disable button and show loading state
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';

        // Attempt login
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        console.log("User logged in successfully:", user.email);
        
        // Update UI
        updateUI(user);
        document.getElementById("email").value = "";
        document.getElementById("password").value = "";

    } catch (error) {
        console.error("Login error:", error);
        const errorDiv = document.getElementById("auth-error");
        
        // Show user-friendly error message
        let errorMessage = "Failed to log in. ";
        switch (error.code) {
            case 'auth/user-not-found':
                errorMessage += "No account exists with this email.";
                break;
            case 'auth/wrong-password':
                errorMessage += "Incorrect password.";
                break;
            case 'auth/invalid-email':
                errorMessage += "Invalid email format.";
                break;
            default:
                errorMessage += error.message;
        }
        
        errorDiv.textContent = errorMessage;
        errorDiv.style.display = "block";
    } finally {
        // Reset button state
        const loginBtn = document.getElementById("login-btn");
        loginBtn.disabled = false;
        loginBtn.textContent = "Login";
    }
});

document.getElementById("logout-btn").addEventListener("click", async () => {
    try {
        // Clean up listeners before signing out
        if (window.unsubscribeSkills) {
            window.unsubscribeSkills();
            window.unsubscribeSkills = null;
        }
        if (window.unsubscribeSessions) {
            window.unsubscribeSessions();
            window.unsubscribeSessions = null;
        }
        if (window.unsubscribeResources) {
            window.unsubscribeResources();
            window.unsubscribeResources = null;
        }

        await auth.signOut();
        console.log("User logged out successfully");
        
        // Clear any cached data
        if (db) {
            await db.terminate();
            await db.clearPersistence();
        }
        
        updateUI(null);
        
        // Reset all lists
        document.getElementById("skill-list").innerHTML = '';
        document.getElementById("session-list").innerHTML = '';
        document.getElementById("resource-list").innerHTML = '';
        
    } catch (error) {
        console.error("Logout error:", error);
        alert(`Logout error: ${error.message}`);
    }
});

// Listen for authentication state changes
auth.onAuthStateChanged((user) => {
    updateUI(user);
});
// UI updates based on authentication state
function updateUI(user) {
    console.log("UpdateUI called with user:", user ? user.email : "No user");
    
    const authContainer = document.getElementById("auth-container");
    const appContainer = document.getElementById("app-container");
    const errorDiv = document.getElementById("auth-error");
    
    // Clear any auth errors when switching states
    if (errorDiv) {
        errorDiv.style.display = "none";
        errorDiv.textContent = "";
    }

    if (user) {
        // Hide auth container and show app
        if (authContainer) authContainer.style.display = "none";
        if (appContainer) appContainer.style.display = "flex";
        
        // Update all user email displays
        const userEmailElements = document.querySelectorAll("#user-email");
        userEmailElements.forEach(element => {
            element.textContent = user.email;
        });

        // Initialize all sections
        loadSkills();
        populateSkillSelect();
        loadSessions();
        populateResourceSkillSelect();
        loadResources();
        
        // Update dashboard visibility and content
        updateDashboardVisibility(user);
        
        console.log("UI updated for user:", user.email);
    } else {
        // Show auth container and hide app
        if (authContainer) authContainer.style.display = "block";
        if (appContainer) appContainer.style.display = "none";
        
        // Clear form fields
        const emailInput = document.getElementById("email");
        const passwordInput = document.getElementById("password");
        if (emailInput) emailInput.value = "";
        if (passwordInput) passwordInput.value = "";
        
        // Update dashboard visibility
        updateDashboardVisibility(null);
        
        console.log("UI reset for logout");
    }
}




// Skill Management Functions
let editingSkillId = null;

function setupSkillForm() {
    console.log("Setting up skill form");
    const addSkillBtn = document.getElementById("add-skill-btn");
    const skillForm = document.querySelector('.add-form');
    
    if (!addSkillBtn) {
        console.error("Add skill button not found");
        return;
    }

    // Prevent form submission
    if (skillForm) {
        skillForm.addEventListener('submit', (e) => {
            e.preventDefault();
        });
    }

    // Remove existing listeners to prevent duplicates
    const oldHandler = addSkillBtn.onclick;
    addSkillBtn.onclick = null;

    // Add click handler
    addSkillBtn.onclick = async function() {
        console.log("Add skill button clicked"); // Debug log
    
    const skillName = document.getElementById("skill-name").value.trim();
    const category = document.getElementById("skill-category").value;
    const target = document.getElementById("skill-target").value;
    const proficiency = document.getElementById("skill-proficiency").value;
    const hours = document.getElementById("skill-hours").value;
    const user = auth.currentUser;

    if (!skillName || !category || !target || !proficiency || !hours) {
        alert("Please fill in all fields");
        return;
    }

    if (!user) {
        alert("Please log in to manage skills");
        return;
    }

    const addButton = document.getElementById("add-skill-btn");
    addButton.disabled = true;
    addButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

    try {
        const skillData = {
            name: skillName,
            category: category,
            targetLevel: target,
            proficiency: proficiency,
            weeklyHours: parseInt(hours),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

            if (editingSkillId) {
                await db.collection("users").doc(user.uid)
                    .collection("skills").doc(editingSkillId)
                    .update(skillData);
                editingSkillId = null;
            } else {
                skillData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
                await db.collection("users").doc(user.uid)
                    .collection("skills").add(skillData);
            }

            // Reset form
            document.getElementById("skill-name").value = "";
            document.getElementById("skill-category").value = "";
            document.getElementById("skill-target").value = "beginner";
            document.getElementById("skill-proficiency").value = "beginner";
            document.getElementById("skill-hours").value = "";
            
            await loadSkills();
            
            // Reset button state
            addButton.disabled = false;
            addButton.innerHTML = "Add Skill";
        } catch (error) {
            console.error("Error managing skill:", error);
            alert(`Error managing skill: ${error.message}`);
        } finally {
            addButton.disabled = false;
            addButton.innerHTML = editingSkillId ? "Update Skill" : "Add Skill";
        }
}

function getProficiencyPercentage(level) {
    const levels = { beginner: 25, intermediate: 50, advanced: 75, expert: 100 };
    return levels[level] || 0;
}

function createSkillCard(doc) {
    const skill = doc.data();
    const div = document.createElement("div");
    div.className = "skill-card";
    
    div.innerHTML = `
        <div class="skill-header">
            <span class="skill-name">${skill.name}</span>
            <span class="skill-category">${skill.category}</span>
        </div>
        <div class="skill-details">
            <div class="skill-level">
                <span class="skill-level-label">Current Level: ${skill.proficiency}</span>
                <span class="skill-level-label">Target: ${skill.targetLevel}</span>
            </div>
            <div class="skill-progress">
                <div class="skill-progress-bar" style="width: ${getProficiencyPercentage(skill.proficiency)}%"></div>
            </div>
            <div class="skill-hours">
                <span class="skill-level-label">Weekly Target: ${skill.weeklyHours} hours</span>
            </div>
        </div>
        <div class="skill-actions">
            <button class="skill-btn edit-btn" onclick="editSkill('${doc.id}')">
                <i class="fas fa-edit"></i> Edit
            </button>
            <button class="skill-btn delete-btn" onclick="deleteSkill('${doc.id}')">
                <i class="fas fa-trash-alt"></i> Delete
            </button>
        </div>
    `;
    
    return div;
}

async function loadSkills() {
    const skillList = document.getElementById("skill-list");
    const user = auth.currentUser;
    if (!user) {
        console.log("No user signed in");
        skillList.innerHTML = '<div class="empty-state">Please sign in to view skills</div>';
        return;
    }
    
    // Show loading state
    skillList.innerHTML = '<div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Loading skills...</div>';
    
    // Verify user document exists
    try {
        const userDoc = await db.collection("users").doc(user.uid).get();
        if (!userDoc.exists) {
            // Create user document if it doesn't exist
            await db.collection("users").doc(user.uid).set({
                email: user.email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                lastLogin: firebase.firestore.FieldValue.serverTimestamp()
            });
            console.log("Created user document before loading skills");
        }
    
    try {
        // Clean up existing listener if it exists
        if (window.unsubscribeSkills) {
            window.unsubscribeSkills();
        }
        
        // Set up real-time listener
        const unsubscribe = db.collection("users").doc(user.uid)
            .collection("skills")
            .orderBy("createdAt", "desc")
            .onSnapshot((snapshot) => {
                    skillList.innerHTML = ""; // Clear current list
                    
                    if (snapshot.empty) {
                        skillList.innerHTML = '<div class="empty-state">No skills added yet. Add your first skill above!</div>';
                        return;
                    }
                    
                    snapshot.forEach((doc) => {
                        skillList.appendChild(createSkillCard(doc));
                    });
                }, (error) => {
                    console.error("Error loading skills:", error);
                    skillList.innerHTML = '<div class="error-state">Error loading skills. Please try again.</div>';
                });
                
            // Store the unsubscribe function
            window.unsubscribeSkills = unsubscribe;
        } catch (error) {
            console.error("Error setting up skills listener:", error);
            skillList.innerHTML = '<div class="error-state">Error loading skills. Please try again.</div>';
        }
    }

// Make loadSkills available globally
window.loadSkills = loadSkills;

async function editSkill(skillId) {
    const user = auth.currentUser;
    if (user) {
        try {
            const doc = await db.collection("users").doc(user.uid)
                .collection("skills").doc(skillId)
                .get();
            
            if (doc.exists) {
                const skill = doc.data();
                
                // Scroll form into view
                const addForm = document.querySelector('.add-form');
                addForm.scrollIntoView({ behavior: 'smooth' });
                
                // Populate form fields
                document.getElementById("skill-name").value = skill.name;
                document.getElementById("skill-category").value = skill.category;
                document.getElementById("skill-target").value = skill.targetLevel;
                document.getElementById("skill-proficiency").value = skill.proficiency;
                document.getElementById("skill-hours").value = skill.weeklyHours;
                
                // Update button and store editing state
                editingSkillId = skillId;
                const addButton = document.getElementById("add-skill-btn");
                addButton.textContent = "Update Skill";
                addButton.classList.add('editing');
                
                // Add cancel button if it doesn't exist
                if (!document.getElementById("cancel-edit-btn")) {
                    const cancelButton = document.createElement("button");
                    cancelButton.id = "cancel-edit-btn";
                    cancelButton.className = "secondary-btn";
                    cancelButton.style.marginLeft = "10px";
                    cancelButton.textContent = "Cancel";
                    cancelButton.onclick = cancelEdit;
                    addButton.parentNode.insertBefore(cancelButton, addButton.nextSibling);
                }
            }
        } catch (error) {
            console.error("Error loading skill for edit:", error);
            alert(`Error loading skill: ${error.message}`);
        }
    }
}

function cancelEdit() {
    // Reset form
    document.getElementById("skill-name").value = "";
    document.getElementById("skill-category").value = "";
    document.getElementById("skill-target").value = "beginner";
    document.getElementById("skill-proficiency").value = "beginner";
    document.getElementById("skill-hours").value = "";
    
    // Reset button
    const addButton = document.getElementById("add-skill-btn");
    addButton.textContent = "Add Skill";
    addButton.classList.remove('editing');
    editingSkillId = null;
    
    // Remove cancel button
    const cancelButton = document.getElementById("cancel-edit-btn");
    if (cancelButton) {
        cancelButton.remove();
    }
}

async function deleteSkill(skillId) {
    if (!confirm("Are you sure you want to delete this skill?")) {
        return;
    }

    const user = auth.currentUser;
    if (user) {
        try {
            await db.collection("users").doc(user.uid)
                .collection("skills").doc(skillId)
                .delete();
            
            loadSkills();
        } catch (error) {
            console.error("Error deleting skill:", error);
            alert(`Error deleting skill: ${error.message}`);
        }
    }
}

// Learning Session Tracking Functions
document.getElementById("add-session-btn").addEventListener("click", async () => {
    const skillId = document.getElementById("session-skill-select").value;
    const duration = document.getElementById("session-duration").value;
    const notes = document.getElementById("session-notes").value;
    const user = auth.currentUser;

    if (skillId && duration && user) {
        try {
            await db.collection("users").doc(user.uid).collection("sessions").add({
                skillId: skillId,
                duration: parseInt(duration),
                notes: notes,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });
            document.getElementById("session-duration").value = "";
            document.getElementById("session-notes").value = "";
            loadSessions();
        } catch (error) {
            console.error("Error adding session:", error);
            alert(`Error adding session: ${error.message}`);
        }
    } else if (!user) {
        alert("Please log in to add sessions.");
    } else {
        alert("Please select a skill and enter duration.");
    }
});

async function loadSessions() {
    const sessionList = document.getElementById("session-list");
    sessionList.innerHTML = ""; // Clear current list
    const user = auth.currentUser;
    if (user) {
        try {
            const snapshot = await db.collection("users").doc(user.uid).collection("sessions").orderBy("timestamp", "desc").get();
            const skillsSnapshot = await db.collection("users").doc(user.uid).collection("skills").get();
            const skillsMap = {};
            skillsSnapshot.forEach(doc => {
                skillsMap[doc.id] = doc.data().name;
            });

            snapshot.forEach((doc) => {
                const session = doc.data();
                const li = document.createElement("li");
                const skillName = skillsMap[session.skillId] || "Unknown Skill";
                const date = session.timestamp ? new Date(session.timestamp.toDate()).toLocaleString() : "N/A";
                li.textContent = `${skillName} - ${session.duration} minutes (${date}): ${session.notes}`;
                sessionList.appendChild(li);
            });
        } catch (error) {
            console.error("Error loading sessions:", error);
            alert(`Error loading sessions: ${error.message}`);
        }
    }
}

async function populateSkillSelect() {
    const skillSelect = document.getElementById("session-skill-select");
    skillSelect.innerHTML = "<option value=\"\">Select a Skill</option>"; // Clear and add default
    const user = auth.currentUser;
    if (user) {
        try {
            const snapshot = await db.collection("users").doc(user.uid).collection("skills").orderBy("name").get();
            snapshot.forEach((doc) => {
                const skill = doc.data();
                const option = document.createElement("option");
                option.value = doc.id;
                option.textContent = skill.name;
                skillSelect.appendChild(option);
            });
        } catch (error) {
            console.error("Error populating skills select:", error);
        }
    }
}

// Update UI to show/hide session tracking and populate skills
const originalUpdateUI_with_skills = updateUI;
updateUI = (user) => {
    originalUpdateUI_with_skills(user);
    const sessionTrackingContainer = document.getElementById("session-tracking");
    if (user) {
        sessionTrackingContainer.style.display = "block";
        populateSkillSelect();
        loadSessions();
    } else {
        sessionTrackingContainer.style.display = "none";
    }
};




// Progress Visualization and Dashboard Functions
async function updateDashboard() {
    const user = auth.currentUser;
    if (!user) {
        console.log("No user signed in for dashboard update");
        return;
    }

    const dashboardContainer = document.getElementById("dashboard");
    if (!dashboardContainer) {
        console.error("Dashboard container not found");
        return;
    }

    console.log("Updating dashboard for user:", user.email);
    
    try {
        // Show loading state
        dashboardContainer.innerHTML = '<div class="loading-state"><i class="fas fa-spinner fa-spin"></i> Loading dashboard...</div>';

        const sessionsSnapshot = await db.collection("users").doc(user.uid).collection("sessions").get();
        let totalLearningTime = 0;
        const learningTimeBySkill = {};

        const skillsSnapshot = await db.collection("users").doc(user.uid).collection("skills").get();
        const skillsMap = {};
        skillsSnapshot.forEach(doc => {
            skillsMap[doc.id] = doc.data().name;
        });

        sessionsSnapshot.forEach((doc) => {
            const session = doc.data();
            totalLearningTime += session.duration;
            const skillName = skillsMap[session.skillId] || "Unknown Skill";
            learningTimeBySkill[skillName] = (learningTimeBySkill[skillName] || 0) + session.duration;
        });

        // Create dashboard HTML
        dashboardContainer.innerHTML = `
            <div class="dashboard-section">
                <h3>Total Learning Time</h3>
                <div id="total-learning-time">${totalLearningTime} minutes</div>
            </div>
            <div class="dashboard-section">
                <h3>Time by Skill</h3>
                <ul id="learning-time-by-skill">
                    ${Object.entries(learningTimeBySkill)
                        .map(([skillName, time]) => `<li>${skillName}: ${time} minutes</li>`)
                        .join('')}
                </ul>
            </div>
        `;

        console.log("Dashboard updated successfully");

    } catch (error) {
        console.error("Error updating dashboard:", error);
        dashboardContainer.innerHTML = '<div class="error-state">Error loading dashboard. Please try again.</div>';
    }
}

// Function to check Firebase Auth state
function checkAuthState() {
    auth.onAuthStateChanged((user) => {
        console.log("Auth state changed:", user ? user.email : "No user");
        updateUI(user);
    });
}

// Ensure dashboard is updated and visible when user signs in
function updateDashboardVisibility(user) {
    const dashboardContainer = document.getElementById("dashboard");
    if (!dashboardContainer) {
        console.error("Dashboard container not found");
        return;
    }

    if (user) {
        console.log("Making dashboard visible for user:", user.email);
        dashboardContainer.style.display = "block";
        // Set dashboard as the default view
        switchPage('dashboard');
        updateDashboard();
    } else {
        console.log("Hiding dashboard for logged out user");
        dashboardContainer.style.display = "none";
    }
}




// Resource Library Functions
document.getElementById("add-resource-btn").addEventListener("click", async () => {
    const title = document.getElementById("resource-title").value;
    const url = document.getElementById("resource-url").value;
    const skillId = document.getElementById("resource-skill-select").value;
    const user = auth.currentUser;

    if (title && url && skillId && user) {
        try {
            await db.collection("users").doc(user.uid).collection("resources").add({
                title: title,
                url: url,
                skillId: skillId,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            document.getElementById("resource-title").value = "";
            document.getElementById("resource-url").value = "";
            loadResources();
        } catch (error) {
            console.error("Error adding resource:", error);
            alert(`Error adding resource: ${error.message}`);
        }
    } else if (!user) {
        alert("Please log in to add resources.");
    } else {
        alert("Please fill in all resource fields.");
    }
});

async function loadResources() {
    const resourceList = document.getElementById("resource-list");
    resourceList.innerHTML = ""; // Clear current list
    const user = auth.currentUser;
    if (user) {
        try {
            const snapshot = await db.collection("users").doc(user.uid).collection("resources").orderBy("createdAt", "desc").get();
            const skillsSnapshot = await db.collection("users").doc(user.uid).collection("skills").get();
            const skillsMap = {};
            skillsSnapshot.forEach(doc => {
                skillsMap[doc.id] = doc.data().name;
            });

            snapshot.forEach((doc) => {
                const resource = doc.data();
                const li = document.createElement("li");
                const skillName = skillsMap[resource.skillId] || "Unknown Skill";
                li.innerHTML = `<a href="${resource.url}" target="_blank">${resource.title}</a> (Skill: ${skillName})`;
                resourceList.appendChild(li);
            });
        } catch (error) {
            console.error("Error loading resources:", error);
            alert(`Error loading resources: ${error.message}`);
        }
    }
}

async function populateResourceSkillSelect() {
    const skillSelect = document.getElementById("resource-skill-select");
    skillSelect.innerHTML = "<option value=\"\">Select a Skill</option>"; // Clear and add default
    const user = auth.currentUser;
    if (user) {
        try {
            const snapshot = await db.collection("users").doc(user.uid).collection("skills").orderBy("name").get();
            snapshot.forEach((doc) => {
                const skill = doc.data();
                const option = document.createElement("option");
                option.value = doc.id;
                option.textContent = skill.name;
                skillSelect.appendChild(option);
            });
        } catch (error) {
            console.error("Error populating resource skills select:", error);
        }
    }
}

// Update UI to show/hide resource library and populate skills
const originalUpdateUI_with_dashboard = updateUI;
updateUI = (user) => {
    originalUpdateUI_with_dashboard(user);
    const resourceLibraryContainer = document.getElementById("resource-library");
    if (user) {
        resourceLibraryContainer.style.display = "block";
        populateResourceSkillSelect();
        loadResources();
    } else {
        resourceLibraryContainer.style.display = "none";
    }
};

}}
