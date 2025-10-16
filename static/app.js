// Receipt Itemizer App JavaScript

class ReceiptApp {
    constructor() {
        this.receiptData = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadReceiptData();
    }

    bindEvents() {
        // Setup form
        document.getElementById('setup-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.setupReceipt();
        });

        // Add item form
        document.getElementById('add-item-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addItem();
        });

        // Reset button
        document.getElementById('reset-btn').addEventListener('click', () => {
            this.resetReceipt();
        });

        // Select all checkbox
        document.getElementById('select-all').addEventListener('change', (e) => {
            this.toggleAllPeople(e.target.checked);
        });

        // Upload area (future feature)
        const uploadArea = document.getElementById('upload-area');
        const fileInput = document.getElementById('file-input');

        if (uploadArea && fileInput) {
            uploadArea.addEventListener('click', () => fileInput.click());
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('drag-over');
            });
            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('drag-over');
            });
            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('drag-over');
                this.handleFileUpload(e.dataTransfer.files[0]);
            });
            fileInput.addEventListener('change', (e) => {
                this.handleFileUpload(e.target.files[0]);
            });
        }
    }

    async loadReceiptData() {
        try {
            const response = await fetch('/api/receipt');
            this.receiptData = await response.json();
            this.updateUI();
        } catch (error) {
            console.error('Error loading receipt data:', error);
            this.showToast('Error loading receipt data', 'error');
        }
    }

    async setupReceipt() {
        const name = document.getElementById('receipt-name').value.trim();
        const people = document.getElementById('people-input').value.trim();

        if (!name || !people) {
            this.showToast('Please fill in all fields', 'error');
            return;
        }

        try {
            const response = await fetch('/api/receipt/setup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, people }),
            });

            const result = await response.json();

            if (result.success) {
                this.receiptData = result.data;
                this.showItemsSection();
                this.updateUI();
                this.showToast('Receipt setup complete!', 'success');
            } else {
                this.showToast(result.error || 'Setup failed', 'error');
            }
        } catch (error) {
            console.error('Error setting up receipt:', error);
            this.showToast('Error setting up receipt', 'error');
        }
    }

    async addItem() {
        const name = document.getElementById('item-name').value.trim();
        const price = parseFloat(document.getElementById('item-price').value);

        if (!name || isNaN(price) || price <= 0) {
            this.showToast('Please enter valid item details', 'error');
            return;
        }

        // Get selected people
        const selectedPeople = [];
        const peopleCheckboxes = document.querySelectorAll('#people-checkboxes input[type="checkbox"]');
        peopleCheckboxes.forEach(checkbox => {
            if (checkbox.checked) {
                selectedPeople.push(checkbox.value);
            }
        });

        const selectAllChecked = document.getElementById('select-all').checked;
        const sharedBy = selectAllChecked ? 'all' : selectedPeople;

        if (!selectAllChecked && selectedPeople.length === 0) {
            this.showToast('Please select at least one person', 'error');
            return;
        }

        try {
            const response = await fetch('/api/items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name,
                    price,
                    shared_by: sharedBy
                }),
            });

            const result = await response.json();

            if (result.success) {
                // Clear form
                document.getElementById('add-item-form').reset();
                document.getElementById('select-all').checked = true;
                this.toggleAllPeople(true);

                // Reload data
                await this.loadReceiptData();
                this.showToast('Item added successfully!', 'success');
            } else {
                this.showToast(result.error || 'Failed to add item', 'error');
            }
        } catch (error) {
            console.error('Error adding item:', error);
            this.showToast('Error adding item', 'error');
        }
    }

    async removeItem(itemId) {
        if (!confirm('Are you sure you want to remove this item?')) {
            return;
        }

        try {
            const response = await fetch(`/api/items/${itemId}`, {
                method: 'DELETE',
            });

            const result = await response.json();

            if (result.success) {
                await this.loadReceiptData();
                this.showToast('Item removed successfully!', 'success');
            } else {
                this.showToast(result.error || 'Failed to remove item', 'error');
            }
        } catch (error) {
            console.error('Error removing item:', error);
            this.showToast('Error removing item', 'error');
        }
    }

    async resetReceipt() {
        if (!confirm('Are you sure you want to reset the receipt? This will remove all data.')) {
            return;
        }

        try {
            const response = await fetch('/api/receipt/reset', {
                method: 'POST',
            });

            const result = await response.json();

            if (result.success) {
                this.receiptData = null;
                this.showSetupSection();
                document.getElementById('setup-form').reset();
                this.showToast('Receipt reset successfully!', 'success');
            } else {
                this.showToast('Failed to reset receipt', 'error');
            }
        } catch (error) {
            console.error('Error resetting receipt:', error);
            this.showToast('Error resetting receipt', 'error');
        }
    }

    updateUI() {
        // Update usage counter
        this.updateUsageCounter();

        if (!this.receiptData || !this.receiptData.receipt_name) {
            this.showSetupSection();
            return;
        }

        this.showItemsSection();
        this.updateReceiptTitle();
        this.updatePeopleCheckboxes();
        this.updateItemsList();
        this.updateSummary();
    }

    updateUsageCounter() {
        const usageCount = this.receiptData?.usage_count || 0;
        const usageCountElement = document.getElementById('usage-count');
        if (usageCountElement) {
            usageCountElement.textContent = usageCount.toLocaleString();
        }
    }

    showSetupSection() {
        document.getElementById('setup-section').style.display = 'block';
        document.getElementById('items-section').style.display = 'none';
    }

    showItemsSection() {
        document.getElementById('setup-section').style.display = 'none';
        document.getElementById('items-section').style.display = 'block';
    }

    updateReceiptTitle() {
        const titleElement = document.getElementById('receipt-title');
        titleElement.textContent = this.receiptData.receipt_name;
    }

    updatePeopleCheckboxes() {
        const container = document.getElementById('people-checkboxes');
        container.innerHTML = '';

        this.receiptData.people.forEach(person => {
            const label = document.createElement('label');
            label.className = 'checkbox-label';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = person;
            checkbox.checked = true;

            checkbox.addEventListener('change', () => {
                this.updateSelectAllCheckbox();
            });

            const span = document.createElement('span');
            span.className = 'checkmark';

            const text = document.createTextNode(person);

            label.appendChild(checkbox);
            label.appendChild(span);
            label.appendChild(text);
            container.appendChild(label);
        });
    }

    updateSelectAllCheckbox() {
        const allCheckboxes = document.querySelectorAll('#people-checkboxes input[type="checkbox"]');
        const checkedCheckboxes = document.querySelectorAll('#people-checkboxes input[type="checkbox"]:checked');
        const selectAllCheckbox = document.getElementById('select-all');

        selectAllCheckbox.checked = allCheckboxes.length === checkedCheckboxes.length;
    }

    toggleAllPeople(checked) {
        const peopleCheckboxes = document.querySelectorAll('#people-checkboxes input[type="checkbox"]');
        peopleCheckboxes.forEach(checkbox => {
            checkbox.checked = checked;
        });
    }

    updateItemsList() {
        const container = document.getElementById('items-list');

        if (!this.receiptData.items || this.receiptData.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-shopping-cart"></i>
                    <p>No items added yet</p>
                </div>
            `;
            return;
        }

        container.innerHTML = '';

        this.receiptData.items.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'item';

            itemElement.innerHTML = `
                <div class="item-info">
                    <div class="item-name">${this.escapeHtml(item.name)}</div>
                    <div class="item-price">£${item.price.toFixed(2)}</div>
                    <div class="item-shared-by">
                        Shared by: ${item.shared_by.join(', ')}
                        <br>
                        <small>£${item.price_per_person.toFixed(2)} per person</small>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="btn btn-danger" onclick="app.removeItem(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;

            container.appendChild(itemElement);
        });

        // Update counters
        document.getElementById('items-count').textContent =
            `${this.receiptData.items.length} item${this.receiptData.items.length !== 1 ? 's' : ''}`;
        document.getElementById('total-amount').textContent =
            `£${this.receiptData.totals.total.toFixed(2)}`;
    }

    updateSummary() {
        const container = document.getElementById('person-totals');

        if (!this.receiptData.totals.person_totals) {
            container.innerHTML = '<p>No data to display</p>';
            return;
        }

        container.innerHTML = '';

        Object.entries(this.receiptData.totals.person_totals).forEach(([person, amount]) => {
            const personElement = document.createElement('div');
            personElement.className = 'person-total';

            personElement.innerHTML = `
                <div class="person-name">${this.escapeHtml(person)}</div>
                <div class="person-amount">£${amount.toFixed(2)}</div>
            `;

            container.appendChild(personElement);
        });
    }

    handleFileUpload(file) {
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            this.showToast('Please select an image file', 'error');
            return;
        }

        // This would be implemented with OCR functionality
        this.showToast('Image upload feature coming soon!', 'warning');
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        container.appendChild(toast);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 5000);

        // Remove on click
        toast.addEventListener('click', () => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        });
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}

// Export functions
function exportReceipt(format) {
    window.open(`/api/export/${format}`, '_blank');
}

// Initialize app
const app = new ReceiptApp();