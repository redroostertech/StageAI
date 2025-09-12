/**
 * Edit History Component - Manages edit history and timeline
 */
class EditHistory {
    constructor(stateManager) {
        this.state = stateManager;
        this.setupEventListeners();
    }
    
    // Setup event listeners
    setupEventListeners() {
        // Subscribe to edit history changes
        this.state.subscribe('chatState.editHistory', (history) => this.renderEditHistory(history));
        this.state.subscribe('chatState.currentEditIndex', (index) => this.updateCurrentEdit(index));
    }
    
    // Add edit to history
    addEdit(editData) {
        const edit = {
            id: Date.now().toString(),
            prompt: editData.prompt,
            imageUrl: editData.imageUrl,
            createdAt: new Date().toISOString(),
            type: editData.type || 'generated',
            approved: editData.approved || false,
            approvedAt: editData.approvedAt || null,
            metadata: editData.metadata || {}
        };
        
        this.state.addEdit(edit);
        
        // Update selected image
        this.state.set('selectedImage', {
            url: edit.imageUrl,
            prompt: edit.prompt,
            variationIndex: -1,
            selectedAt: edit.createdAt
        });
        
        return edit;
    }
    
    // Get edit by index
    getEdit(index) {
        const history = this.state.get('chatState.editHistory');
        return history && history[index] ? history[index] : null;
    }
    
    // Get current edit
    getCurrentEdit() {
        const currentIndex = this.state.get('chatState.currentEditIndex');
        return this.getEdit(currentIndex);
    }
    
    // Navigate to edit
    navigateToEdit(index) {
        const history = this.state.get('chatState.editHistory');
        
        if (index >= 0 && index < history.length) {
            this.state.set('chatState.currentEditIndex', index);
            
            const edit = history[index];
            
            // Update selected image
            this.state.set('selectedImage', {
                url: edit.imageUrl,
                prompt: edit.prompt,
                variationIndex: -1,
                selectedAt: edit.createdAt
            });
            
            this.state.addMessage('system', `Switched to edit: "${edit.prompt}"`);
        }
    }
    
    // Navigate to previous edit
    navigatePrevious() {
        const currentIndex = this.state.get('chatState.currentEditIndex');
        if (currentIndex > 0) {
            this.navigateToEdit(currentIndex - 1);
        }
    }
    
    // Navigate to next edit
    navigateNext() {
        const history = this.state.get('chatState.editHistory');
        const currentIndex = this.state.get('chatState.currentEditIndex');
        
        if (currentIndex < history.length - 1) {
            this.navigateToEdit(currentIndex + 1);
        }
    }
    
    // Navigate to first edit
    navigateFirst() {
        this.navigateToEdit(0);
    }
    
    // Navigate to last edit
    navigateLast() {
        const history = this.state.get('chatState.editHistory');
        this.navigateToEdit(history.length - 1);
    }
    
    // Remove edit
    removeEdit(index) {
        const history = this.state.get('chatState.editHistory');
        
        if (index >= 0 && index < history.length) {
            const removedEdit = history.splice(index, 1)[0];
            
            // Update current index if necessary
            const currentIndex = this.state.get('chatState.currentEditIndex');
            if (currentIndex >= index) {
                this.state.set('chatState.currentEditIndex', Math.max(0, currentIndex - 1));
            }
            
            this.state.set('chatState.editHistory', history);
            this.state.addMessage('system', `Removed edit: "${removedEdit.prompt}"`);
        }
    }
    
    // Clear all edits
    clearHistory() {
        this.state.set('chatState.editHistory', []);
        this.state.set('chatState.currentEditIndex', 0);
        this.state.addMessage('system', 'Edit history cleared');
    }
    
    // Get edit statistics
    getStats() {
        const history = this.state.get('chatState.editHistory');
        
        if (!history || history.length === 0) {
            return {
                totalEdits: 0,
                approvedEdits: 0,
                pendingEdits: 0,
                averageEditTime: 0,
                mostRecentEdit: null
            };
        }
        
        const approvedEdits = history.filter(edit => edit.approved).length;
        const pendingEdits = history.length - approvedEdits;
        
        // Calculate average time between edits
        let totalTime = 0;
        for (let i = 1; i < history.length; i++) {
            const timeDiff = new Date(history[i].createdAt) - new Date(history[i - 1].createdAt);
            totalTime += timeDiff;
        }
        const averageEditTime = history.length > 1 ? totalTime / (history.length - 1) : 0;
        
        return {
            totalEdits: history.length,
            approvedEdits,
            pendingEdits,
            averageEditTime: Math.round(averageEditTime / 1000), // in seconds
            mostRecentEdit: history[history.length - 1]
        };
    }
    
    // Export edit history
    exportHistory() {
        const history = this.state.get('chatState.editHistory');
        const stats = this.getStats();
        
        const exportData = {
            exportedAt: new Date().toISOString(),
            stats,
            edits: history.map(edit => ({
                id: edit.id,
                prompt: edit.prompt,
                createdAt: edit.createdAt,
                type: edit.type,
                approved: edit.approved,
                approvedAt: edit.approvedAt,
                metadata: edit.metadata
            }))
        };
        
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `edit-history-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.state.addMessage('system', 'Edit history exported successfully!');
    }
    
    // Render edit history
    renderEditHistory(history) {
        const historyList = $('#editHistoryList');
        historyList.empty();
        
        if (!history || history.length === 0) {
            historyList.append('<div class="text-sm text-gray-500 text-center py-4">No edits yet</div>');
            return;
        }
        
        const currentIndex = this.state.get('chatState.currentEditIndex');
        
        history.forEach((edit, index) => {
            const isCurrent = index === currentIndex;
            const historyItem = $(`
                <div class="edit-history-item ${isCurrent ? 'current' : ''}" onclick="editHistory.navigateToEdit(${index})">
                    <img src="${edit.imageUrl}" alt="Edit ${index + 1}" class="edit-history-thumbnail">
                    <div class="edit-history-content">
                        <div class="edit-history-prompt">${edit.prompt}</div>
                        <div class="edit-history-time">${new Date(edit.createdAt).toLocaleTimeString()}</div>
                        ${edit.approved ? '<div class="text-xs text-green-600"><svg class="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>Approved</div>' : ''}
                    </div>
                    ${isCurrent ? '<div class="edit-history-indicator"></div>' : ''}
                </div>
            `);
            historyList.append(historyItem);
        });
    }
    
    // Update current edit indicator
    updateCurrentEdit(index) {
        // Remove current class from all items
        $('.edit-history-item').removeClass('current');
        
        // Add current class to the selected item
        $(`.edit-history-item:nth-child(${index + 1})`).addClass('current');
    }
    
    // Get edit timeline
    getTimeline() {
        const history = this.state.get('chatState.editHistory');
        
        if (!history || history.length === 0) {
            return [];
        }
        
        return history.map((edit, index) => ({
            index,
            id: edit.id,
            prompt: edit.prompt,
            timestamp: edit.createdAt,
            type: edit.type,
            approved: edit.approved,
            isCurrent: index === this.state.get('chatState.currentEditIndex')
        }));
    }
    
    // Search edits
    searchEdits(query) {
        const history = this.state.get('chatState.editHistory');
        
        if (!history || !query) {
            return history || [];
        }
        
        const lowerQuery = query.toLowerCase();
        return history.filter(edit => 
            edit.prompt.toLowerCase().includes(lowerQuery) ||
            edit.type.toLowerCase().includes(lowerQuery)
        );
    }
    
    // Get edits by type
    getEditsByType(type) {
        const history = this.state.get('chatState.editHistory');
        
        if (!history) {
            return [];
        }
        
        return history.filter(edit => edit.type === type);
    }
    
    // Get approved edits
    getApprovedEdits() {
        const history = this.state.get('chatState.editHistory');
        
        if (!history) {
            return [];
        }
        
        return history.filter(edit => edit.approved);
    }
    
    // Get pending edits
    getPendingEdits() {
        const history = this.state.get('chatState.editHistory');
        
        if (!history) {
            return [];
        }
        
        return history.filter(edit => !edit.approved);
    }
    
    // Approve edit
    approveEdit(index) {
        const history = this.state.get('chatState.editHistory');
        
        if (index >= 0 && index < history.length) {
            history[index].approved = true;
            history[index].approvedAt = new Date().toISOString();
            this.state.set('chatState.editHistory', history);
            this.state.addMessage('system', `Edit approved: "${history[index].prompt}"`);
        }
    }
    
    // Reject edit
    rejectEdit(index) {
        const history = this.state.get('chatState.editHistory');
        
        if (index >= 0 && index < history.length) {
            history[index].approved = false;
            history[index].rejectedAt = new Date().toISOString();
            this.state.set('chatState.editHistory', history);
            this.state.addMessage('system', `Edit rejected: "${history[index].prompt}"`);
        }
    }
}

// Create global edit history instance
window.editHistory = new EditHistory(window.stateManager);
