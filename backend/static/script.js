const API_BASE = "http://localhost:8000";

let currentToken = localStorage.getItem("token");
let currentRole = localStorage.getItem("role");
let currentUsername = localStorage.getItem("username");

// --- UI & Utilities ---

function showTab(tabId) {
    document.querySelectorAll(".tab-section").forEach(sec => sec.classList.remove("active"));
    document.querySelectorAll(".nav-links a").forEach(link => link.classList.remove("active"));
    
    document.getElementById(tabId).classList.add("active");
    
    // Find nav link corresponding to this tab
    const activeLink = document.querySelector(`.nav-links a[onclick="showTab('${tabId}')"]`);
    if (activeLink) activeLink.classList.add("active");
}

function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let iconClass = "fa-circle-info";
    if (type === "success") iconClass = "fa-circle-check";
    if (type === "error") iconClass = "fa-circle-xmark";

    toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    // Trigger reflow for transition
    setTimeout(() => toast.classList.add("show"), 10);

    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// File input display name logic
document.addEventListener("DOMContentLoaded", () => {
    const sopFileInput = document.getElementById("sop-file");
    if (sopFileInput) {
        sopFileInput.addEventListener("change", function() {
            const fileNameDisplay = document.getElementById("file-name-display");
            if (this.files && this.files.length > 0) {
                fileNameDisplay.textContent = this.files[0].name;
            } else {
                fileNameDisplay.textContent = "Choose PDF File";
            }
        });
    }
});

// --- Auth & Navigation ---

function updateNav() {
    document.getElementById("nav-login").style.display = currentToken ? "none" : "flex";
    document.getElementById("nav-logout").style.display = currentToken ? "flex" : "none";
    document.getElementById("nav-home").style.display = currentToken ? "flex" : "none";
    
    document.getElementById("nav-admin").style.display = currentRole === "Admin" ? "flex" : "none";
    document.getElementById("nav-hr").style.display = currentRole === "HR" ? "flex" : "none";
    document.getElementById("nav-assistant").style.display = currentRole === "Doctor" ? "flex" : "none";

    const userInfoPanel = document.getElementById("user-info-panel");

    if (currentToken) {
        userInfoPanel.style.display = "flex";
        document.getElementById("display-username").textContent = currentUsername || "User";
        document.getElementById("user-role-display").textContent = currentRole || "Role";

        if (currentRole === "Admin") {
            showTab("admin-dash");
            loadAdminData();
        } else if (currentRole === "HR") {
            showTab("hr-dash");
            loadHRData();
        } else if (currentRole === "Doctor") {
            showTab("assistant");
        } else {
            showTab("home");
        }
    } else {
        userInfoPanel.style.display = "none";
        showTab("login");
    }
}

async function login() {
    const user = document.getElementById("username").value;
    const pass = document.getElementById("password").value;
    const btn = document.getElementById("btn-login");
    
    if (!user || !pass) {
        showToast("Please enter username and password", "error");
        return;
    }

    btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> <span>Signing In...</span>`;
    btn.disabled = true;
    
    const params = new URLSearchParams();
    params.append('username', user);
    params.append('password', pass);

    try {
        const res = await fetch(`${API_BASE}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: params
        });
        
        if (res.ok) {
            const data = await res.json();
            currentToken = data.access_token;
            currentRole = data.role;
            currentUsername = user;
            localStorage.setItem("token", currentToken);
            localStorage.setItem("role", currentRole);
            localStorage.setItem("username", currentUsername);
            
            showToast("Login successful!", "success");
            
            // Clear inputs
            document.getElementById("username").value = "";
            document.getElementById("password").value = "";
            
            updateNav();
        } else {
            showToast("Invalid credentials", "error");
        }
    } catch (err) {
        console.error(err);
        showToast("Server connection error", "error");
    } finally {
        btn.innerHTML = `<span>Sign In</span> <i class="fa-solid fa-arrow-right"></i>`;
        btn.disabled = false;
    }
}

function logout() {
    currentToken = null;
    currentRole = null;
    currentUsername = null;
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("username");
    
    showToast("Logged out successfully", "info");
    updateNav();
}

async function makeAuthRequest(url, options = {}) {
    if (!options.headers) options.headers = {};
    options.headers['Authorization'] = `Bearer ${currentToken}`;
    const res = await fetch(url, options);
    if (res.status === 401) {
        logout();
        throw new Error("Unauthorized");
    }
    return res;
}

// --- Admin Dashboard ---

async function loadAdminData() {
    // Load SOPs
    try {
        const sopRes = await makeAuthRequest(`${API_BASE}/admin/sops`);
        if (sopRes.ok) {
            const sops = await sopRes.json();
            const sopList = document.getElementById("sop-list");
            sopList.innerHTML = "";
            if (sops.length === 0) {
                sopList.innerHTML = "<li style='justify-content:center;color:var(--text-muted)'>No SOPs uploaded yet.</li>";
            }
            sops.forEach(sop => {
                const li = document.createElement("li");
                li.innerHTML = `
                    <span><i class="fa-solid fa-file-pdf" style="color:var(--danger);margin-right:8px;"></i> ${sop}</span>
                    <button class="btn-icon" onclick="deleteSOP('${sop}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
                `;
                sopList.appendChild(li);
            });
        }
    } catch (e) {
        console.error("Failed to load SOPs", e);
    }

    // Load HRs
    try {
        const hrRes = await makeAuthRequest(`${API_BASE}/admin/hr`);
        if (hrRes.ok) {
            const hrs = await hrRes.json();
            const hrList = document.getElementById("hr-list");
            hrList.innerHTML = "";
            if (hrs.length === 0) {
                hrList.innerHTML = "<li style='justify-content:center;color:var(--text-muted)'>No HR users found.</li>";
            }
            hrs.forEach(hr => {
                const li = document.createElement("li");
                li.innerHTML = `
                    <span><i class="fa-solid fa-user-tie" style="color:var(--accent-primary);margin-right:8px;"></i> ${hr.username}</span>
                `;
                hrList.appendChild(li);
            });
        }
    } catch (e) {
        console.error("Failed to load HRs", e);
    }
}

async function uploadSOP() {
    const fileInput = document.getElementById("sop-file");
    const btn = document.getElementById("btn-upload");

    if (!fileInput.files.length) {
        showToast("Please select a PDF file first", "error");
        return;
    }
    
    const formData = new FormData();
    formData.append("file", fileInput.files[0]);
    
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
    btn.disabled = true;

    try {
        const res = await makeAuthRequest(`${API_BASE}/admin/sops`, {
            method: "POST",
            body: formData,
            headers: {} // Omit Content-Type so browser sets boundary
        });
        delete res.headers;
        
        if (res.ok) {
            showToast("SOP uploaded successfully", "success");
            fileInput.value = "";
            document.getElementById("file-name-display").textContent = "Choose PDF File";
            loadAdminData();
        } else {
            showToast("Upload failed", "error");
        }
    } catch (e) {
        showToast("Upload error", "error");
    } finally {
        btn.innerHTML = `Upload`;
        btn.disabled = false;
    }
}

async function deleteSOP(filename) {
    if (!confirm(`Are you sure you want to delete ${filename}?`)) return;
    try {
        const res = await makeAuthRequest(`${API_BASE}/admin/sops/${filename}`, { method: "DELETE" });
        if (res.ok) {
            showToast("SOP deleted", "success");
            loadAdminData();
        } else {
            showToast("Failed to delete SOP", "error");
        }
    } catch (e) {
        showToast("Error deleting SOP", "error");
    }
}

async function createHR() {
    const user = document.getElementById("hr-username").value;
    const pass = document.getElementById("hr-password").value;
    const btn = document.getElementById("btn-create-hr");

    if (!user || !pass) {
        showToast("Enter username and password", "error");
        return;
    }

    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
    btn.disabled = true;

    try {
        const res = await makeAuthRequest(`${API_BASE}/admin/hr`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: user, password: pass })
        });
        
        if (res.ok) {
            showToast("HR user created successfully", "success");
            document.getElementById("hr-username").value = "";
            document.getElementById("hr-password").value = "";
            loadAdminData();
        } else {
            const d = await res.json();
            showToast(d.detail || "Failed to create HR", "error");
        }
    } catch (e) {
        showToast("Error creating HR", "error");
    } finally {
        btn.innerHTML = `Create`;
        btn.disabled = false;
    }
}

// --- HR Dashboard ---

async function loadHRData() {
    try {
        const docRes = await makeAuthRequest(`${API_BASE}/hr/doctors`);
        if (docRes.ok) {
            const docs = await docRes.json();
            const docList = document.getElementById("doc-list");
            docList.innerHTML = "";
            if (docs.length === 0) {
                docList.innerHTML = "<li style='justify-content:center;color:var(--text-muted)'>No Doctors registered yet.</li>";
            }
            docs.forEach(doc => {
                const li = document.createElement("li");
                li.innerHTML = `
                    <span><i class="fa-solid fa-stethoscope" style="color:var(--success);margin-right:8px;"></i> Dr. ${doc.username}</span>
                `;
                docList.appendChild(li);
            });
        }
    } catch (e) {
        console.error("Failed to load Doctors", e);
    }
}

async function createDoctor() {
    const user = document.getElementById("doc-username").value;
    const pass = document.getElementById("doc-password").value;
    const btn = document.getElementById("btn-create-doc");

    if (!user || !pass) {
        showToast("Enter username and password", "error");
        return;
    }

    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Creating...`;
    btn.disabled = true;

    try {
        const res = await makeAuthRequest(`${API_BASE}/hr/doctors`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: user, password: pass })
        });
        
        if (res.ok) {
            showToast("Doctor account created successfully", "success");
            document.getElementById("doc-username").value = "";
            document.getElementById("doc-password").value = "";
            loadHRData();
        } else {
            const d = await res.json();
            showToast(d.detail || "Failed to create Doctor", "error");
        }
    } catch (e) {
        showToast("Error creating Doctor", "error");
    } finally {
        btn.innerHTML = `Create Account`;
        btn.disabled = false;
    }
}

// --- Doctor AI Assistant ---

function clearChat() {
    if (confirm("Clear the chat history?")) {
        const history = document.getElementById("chat-history");
        history.innerHTML = `
            <div class="message ai-message">
                <div class="msg-avatar"><i class="fa-solid fa-robot"></i></div>
                <div class="msg-bubble">
                    Chat history cleared. How can I help you today?
                </div>
            </div>
        `;
    }
}

function appendMessage(role, text) {
    const history = document.getElementById("chat-history");
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${role}-message`;
    
    const icon = role === 'ai' ? '<i class="fa-solid fa-robot"></i>' : '<i class="fa-solid fa-user-doctor"></i>';
    
    // Very simple bold and line break parsing for basic markdown support in answers
    let formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    formattedText = formattedText.replace(/\n/g, '<br>');
    
    msgDiv.innerHTML = `
        <div class="msg-avatar">${icon}</div>
        <div class="msg-bubble markdown-body">${formattedText}</div>
    `;
    
    history.appendChild(msgDiv);
    history.scrollTop = history.scrollHeight;
}

function showTypingIndicator() {
    const history = document.getElementById("chat-history");
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ai-message`;
    msgDiv.id = "typing-indicator";
    
    msgDiv.innerHTML = `
        <div class="msg-avatar"><i class="fa-solid fa-robot"></i></div>
        <div class="msg-bubble">
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        </div>
    `;
    
    history.appendChild(msgDiv);
    history.scrollTop = history.scrollHeight;
}

function removeTypingIndicator() {
    const el = document.getElementById("typing-indicator");
    if (el) el.remove();
}

async function ask() {
    const qInput = document.getElementById("question");
    const question = qInput.value.trim();
    const btn = document.getElementById("btn-ask");

    if (!question) return;

    // Add user message to UI
    appendMessage("user", question);
    qInput.value = "";
    
    // Disable input while thinking
    qInput.disabled = true;
    btn.disabled = true;
    
    showTypingIndicator();

    try {
        const response = await makeAuthRequest(`${API_BASE}/ask`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ question: question })
        });

        removeTypingIndicator();

        if (response.ok) {
            const data = await response.json();
            appendMessage("ai", data.answer);
        } else {
            appendMessage("ai", "<span style='color:var(--danger)'>Failed to fetch answer. Please try again later.</span>");
        }
    } catch (error) {
        removeTypingIndicator();
        appendMessage("ai", "<span style='color:var(--danger)'>Error connecting to server. Make sure you have the Doctor role.</span>");
    } finally {
        qInput.disabled = false;
        btn.disabled = false;
        qInput.focus();
    }
}

// Init
window.onload = updateNav;