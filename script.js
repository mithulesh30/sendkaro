// Application State
class SendKaroApp {
    constructor() {
        this.currentRoomCode = null;
        this.qrCodeInstance = null;
        this.fileListeners = [];
        this.db = null;
        this.storage = null;
        
        this.init();
    }

    async init() {
        // Wait for Firebase to be initialized
        await this.waitForFirebase();
        
        // Initialize event listeners
        this.initEventListeners();
        
        // Show landing section
        this.showSection('landingSection');
    }

    async waitForFirebase() {
        const maxWaitTime = 5000; // 5 seconds
        const startTime = Date.now();
        
        while ((!window.firebaseDB || !window.firebaseStorage) && (Date.now() - startTime) < maxWaitTime) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        if (window.firebaseDB && window.firebaseStorage) {
            this.db = window.firebaseDB;
            this.storage = window.firebaseStorage;
            console.log('Firebase initialized successfully');
        } else {
            console.error('Firebase initialization failed');
            this.showToast('Failed to initialize Firebase. Please refresh the page.', 'error');
        }
    }

    initEventListeners() {
        // Navigation buttons
        document.getElementById('createRoomBtn').addEventListener('click', () => this.showSection('createRoomSection'));
        document.getElementById('joinRoomBtn').addEventListener('click', () => this.showSection('joinRoomSection'));
        document.getElementById('backToLandingBtn').addEventListener('click', () => this.showSection('landingSection'));
        document.getElementById('backToLandingFromJoinBtn').addEventListener('click', () => this.showSection('landingSection'));
        
        // Room creation
        document.getElementById('generateRoomBtn').addEventListener('click', () => this.generateRoomCode());
        document.getElementById('copyCodeBtn').addEventListener('click', () => this.copyRoomCode());
        document.getElementById('enterRoomBtn').addEventListener('click', () => this.enterCreatedRoom());
        
        // Room joining
        document.getElementById('joinBtn').addEventListener('click', () => this.joinRoom());
        document.getElementById('roomCodeInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoom();
        });
        
        // Room functionality
        document.getElementById('leaveRoomBtn').addEventListener('click', () => this.leaveRoom());
        
        // File upload
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');
        
        uploadZone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => this.handleFileSelect(e.target.files));
        
        // Drag and drop
        uploadZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadZone.classList.add('dragover');
        });
        
        uploadZone.addEventListener('dragleave', () => {
            uploadZone.classList.remove('dragover');
        });
        
        uploadZone.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadZone.classList.remove('dragover');
            this.handleFileSelect(e.dataTransfer.files);
        });
    }

    // Navigation
    showSection(sectionId) {
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(sectionId).classList.add('active');
    }

    // Room Management
    generateRoomCode() {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        document.getElementById('roomCode').textContent = code;
        this.currentRoomCode = code;
        
        // Generate QR code
        this.generateQRCode(code);
        
        // Show room code display
        document.getElementById('roomCodeDisplay').classList.remove('hidden');
        
        // Create room in Firebase
        this.createRoomInFirebase(code);
        
        this.showToast('Room created successfully!', 'success');
    }

    generateQRCode(roomCode) {
        const qrContainer = document.getElementById('qrcode');
        qrContainer.innerHTML = ''; // Clear previous QR code
        
        // Create room URL
        const roomUrl = `${window.location.origin}${window.location.pathname}#room-${roomCode}`;
        
        this.qrCodeInstance = new QRCode(qrContainer, {
            text: roomUrl,
            width: 200,
            height: 200,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
    }

    async createRoomInFirebase(roomCode) {
        if (!this.db) return;
        
        try {
            const roomRef = doc(this.db, 'rooms', roomCode);
            await setDoc(roomRef, {
                code: roomCode,
                createdAt: new Date().toISOString(),
                participants: 1,
                files: []
            });
        } catch (error) {
            console.error('Error creating room:', error);
            this.showToast('Failed to create room in database', 'error');
        }
    }

    copyRoomCode() {
        const roomCode = document.getElementById('roomCode').textContent;
        navigator.clipboard.writeText(roomCode).then(() => {
            this.showToast('Room code copied to clipboard!', 'success');
        }).catch(() => {
            this.showToast('Failed to copy room code', 'error');
        });
    }

    enterCreatedRoom() {
        if (this.currentRoomCode) {
            this.joinRoomByCode(this.currentRoomCode);
        }
    }

    async joinRoom() {
        const roomCode = document.getElementById('roomCodeInput').value.trim();
        
        if (!roomCode) {
            this.showToast('Please enter a room code', 'warning');
            return;
        }
        
        if (roomCode.length !== 6 || !/^\d+$/.test(roomCode)) {
            this.showToast('Please enter a valid 6-digit room code', 'warning');
            return;
        }
        
        await this.joinRoomByCode(roomCode);
    }

    async joinRoomByCode(roomCode) {
        if (!this.db) {
            this.showToast('Firebase not initialized', 'error');
            return;
        }
        
        try {
            const roomRef = doc(this.db, 'rooms', roomCode);
            const roomSnap = await getDoc(roomRef);
            
            if (!roomSnap.exists()) {
                this.showToast('Room not found', 'error');
                return;
            }
            
            this.currentRoomCode = roomCode;
            document.getElementById('currentRoomCode').textContent = roomCode;
            
            // Show room section
            this.showSection('roomSection');
            
            // Start listening for files
            this.startFileListener(roomCode);
            
            // Update participant count
            this.updateParticipantCount(roomCode);
            
            this.showToast(`Joined room ${roomCode}`, 'success');
        } catch (error) {
            console.error('Error joining room:', error);
            this.showToast('Failed to join room', 'error');
        }
    }

    leaveRoom() {
        if (this.fileListeners.length > 0) {
            this.fileListeners.forEach(unsubscribe => unsubscribe());
            this.fileListeners = [];
        }
        
        this.currentRoomCode = null;
        this.showSection('landingSection');
        this.showToast('Left the room', 'success');
    }

    async updateParticipantCount(roomCode) {
        // This is a simplified version. In production, you'd want to track
        // actual participants with presence system
        try {
            const roomRef = doc(this.db, 'rooms', roomCode);
            const roomSnap = await getDoc(roomRef);
            
            if (roomSnap.exists()) {
                const participants = roomSnap.data().participants || 1;
                document.getElementById('participantCount').textContent = `${participants} participant${participants > 1 ? 's' : ''}`;
            }
        } catch (error) {
            console.error('Error updating participant count:', error);
        }
    }

    // File Management
    async handleFileSelect(files) {
        if (!this.currentRoomCode) {
            this.showToast('Please join a room first', 'warning');
            return;
        }
        
        if (!this.storage || !this.db) {
            this.showToast('Firebase not initialized', 'error');
            return;
        }
        
        const supportedTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/plain',
            'text/rtf'
        ];
        
        for (let file of files) {
            if (!supportedTypes.includes(file.type) && !file.name.match(/\.(txt|text|rtf)$/i)) {
                this.showToast(`Unsupported file type: ${file.name}`, 'warning');
                continue;
            }
            
            if (file.size > 50 * 1024 * 1024) { // 50MB limit
                this.showToast(`File too large: ${file.name} (max 50MB)`, 'warning');
                continue;
            }
            
            await this.uploadFile(file);
        }
    }

    async uploadFile(file) {
        this.showLoading(true);
        
        try {
            // Upload file to Firebase Storage
            const fileName = `${Date.now()}_${file.name}`;
            const storageRef = ref(this.storage, `rooms/${this.currentRoomCode}/${fileName}`);
            
            const snapshot = await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(snapshot.ref);
            
            // Save file metadata to Firestore
            const fileData = {
                id: fileName,
                name: file.name,
                size: file.size,
                type: file.type,
                url: downloadURL,
                uploadedAt: new Date().toISOString(),
                uploadedBy: 'Anonymous' // In production, you'd use user authentication
            };
            
            const roomRef = doc(this.db, 'rooms', this.currentRoomCode);
            const roomSnap = await getDoc(roomRef);
            
            if (roomSnap.exists()) {
                const roomData = roomSnap.data();
                const updatedFiles = [...(roomData.files || []), fileData];
                
                await setDoc(roomRef, {
                    ...roomData,
                    files: updatedFiles
                }, { merge: true });
            }
            
            this.showToast(`Uploaded: ${file.name}`, 'success');
        } catch (error) {
            console.error('Error uploading file:', error);
            this.showToast(`Failed to upload: ${file.name}`, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    startFileListener(roomCode) {
        if (!this.db) return;
        
        const roomRef = doc(this.db, 'rooms', roomCode);
        const unsubscribe = onSnapshot(roomRef, (docSnap) => {
            if (docSnap.exists()) {
                const files = docSnap.data().files || [];
                this.displayFiles(files);
            }
        });
        
        this.fileListeners.push(unsubscribe);
    }

    displayFiles(files) {
        const filesList = document.getElementById('filesList');
        
        if (files.length === 0) {
            filesList.innerHTML = `
                <div class="empty-state">
                    <p>No files shared yet. Be the first to upload!</p>
                </div>
            `;
            return;
        }
        
        filesList.innerHTML = files.map(file => `
            <div class="file-item">
                <div class="file-icon">${this.getFileIcon(file.type, file.name)}</div>
                <div class="file-info">
                    <div class="file-name">${file.name}</div>
                    <div class="file-meta">
                        ${this.formatFileSize(file.size)} • ${this.formatDate(file.uploadedAt)}
                    </div>
                </div>
                <div class="file-actions">
                    <button class="file-action-btn" onclick="app.downloadFile('${file.url}', '${file.name}')" title="Download">
                        ⬇️
                    </button>
                </div>
            </div>
        `).join('');
    }

    getFileIcon(type, name) {
        if (type.includes('pdf') || name.endsWith('.pdf')) return '📄';
        if (type.includes('word') || name.match(/\.(doc|docx)$/)) return '📝';
        if (type.includes('powerpoint') || name.match(/\.(ppt|pptx)$/)) return '📊';
        if (type.includes('excel') || name.match(/\.(xls|xlsx)$/)) return '📈';
        if (type.includes('text') || name.match(/\.(txt|text|rtf)$/)) return '📃';
        return '📎';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleString();
    }

    downloadFile(url, filename) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // UI Helpers
    showLoading(show) {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (show) {
            loadingOverlay.classList.remove('hidden');
        } else {
            loadingOverlay.classList.add('hidden');
        }
    }

    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
        
        toast.innerHTML = `
            <span>${icon}</span>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease-out reverse';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new SendKaroApp();
    
    // Check if there's a room code in the URL hash
    const hash = window.location.hash;
    if (hash.startsWith('#room-')) {
        const roomCode = hash.substring(6);
        if (roomCode.length === 6 && /^\d+$/.test(roomCode)) {
            setTimeout(() => {
                app.joinRoomByCode(roomCode);
            }, 1000);
        }
    }
});

// Make app globally available for inline event handlers
window.app = app;
