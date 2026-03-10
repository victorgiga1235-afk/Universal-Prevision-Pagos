document.addEventListener('DOMContentLoaded', function() {
    // Elementos del DOM
    const form = document.getElementById('paymentForm');
    const documentInput = document.getElementById('document');
    const fullNameInput = document.getElementById('fullName');
    const continueBtn = document.getElementById('continueBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const paymentMethods = document.querySelectorAll('.payment-method');
    const successModal = document.getElementById('successModal');
    const closeModal = document.getElementById('closeModal');
    const paymentDetails = document.getElementById('paymentDetails');

    // Sistema de base de datos local usando localStorage
    class LocalDB {
        constructor() {
            this.paymentsKey = 'universal_payments';
            this.logsKey = 'universal_logs';
            this.initDB();
        }

        initDB() {
            if (!localStorage.getItem(this.paymentsKey)) {
                localStorage.setItem(this.paymentsKey, JSON.stringify([]));
            }
            if (!localStorage.getItem(this.logsKey)) {
                localStorage.setItem(this.logsKey, JSON.stringify([]));
            }
        }

        generateId() {
            return Date.now() + Math.floor(Math.random() * 1000);
        }

        addPayment(paymentData) {
            const payments = this.getPayments();
            const newPayment = {
                id: this.generateId(),
                ...paymentData,
                status: 'pending',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            payments.push(newPayment);
            localStorage.setItem(this.paymentsKey, JSON.stringify(payments));
            this.logAction('payment_registered', `Pago registrado: ${paymentData.payment_method} - ${paymentData.full_name}`);
            return newPayment;
        }

        getPayments() {
            return JSON.parse(localStorage.getItem(this.paymentsKey) || '[]');
        }

        updatePaymentStatus(id, status) {
            const payments = this.getPayments();
            const index = payments.findIndex(p => p.id == id);
            if (index !== -1) {
                payments[index].status = status;
                payments[index].updated_at = new Date().toISOString();
                localStorage.setItem(this.paymentsKey, JSON.stringify(payments));
                this.logAction('payment_status_updated', `Estado actualizado: ${status} - ID: ${id}`);
                return true;
            }
            return false;
        }

        deletePayment(id) {
            const payments = this.getPayments();
            const filteredPayments = payments.filter(p => p.id != id);
            if (filteredPayments.length !== payments.length) {
                localStorage.setItem(this.paymentsKey, JSON.stringify(filteredPayments));
                this.logAction('payment_deleted', `Pago eliminado - ID: ${id}`);
                return true;
            }
            return false;
        }

        getStats() {
            const payments = this.getPayments();
            const stats = {
                total: payments.length,
                completed: payments.filter(p => p.status === 'completed').length,
                pending: payments.filter(p => p.status === 'pending').length,
                failed: payments.filter(p => p.status === 'failed').length
            };
            return stats;
        }

        logAction(action, details) {
            const logs = JSON.parse(localStorage.getItem(this.logsKey) || '[]');
            const newLog = {
                id: this.generateId(),
                action,
                details,
                ip_address: 'client',
                user_agent: navigator.userAgent,
                created_at: new Date().toISOString()
            };
            logs.push(newLog);
            localStorage.setItem(this.logsKey, JSON.stringify(logs));
        }

        getLogs() {
            return JSON.parse(localStorage.getItem(this.logsKey) || '[]');
        }
    }

    // Inicializar base de datos local
    const db = new LocalDB();

    // Validar formulario en tiempo real
    function validateForm() {
        const document = documentInput.value.trim();
        const fullName = fullNameInput.value.trim();
        
        const isValid = document.length >= 6 && fullName.length >= 3;
        
        if (isValid) {
            continueBtn.disabled = false;
            continueBtn.classList.remove('bg-gray-400');
            continueBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');
        } else {
            continueBtn.disabled = true;
            continueBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
            continueBtn.classList.add('bg-gray-400');
        }
    }

    // Event listeners para validación
    documentInput.addEventListener('input', validateForm);
    fullNameInput.addEventListener('input', validateForm);

    // Validar que solo se ingresen números en el documento
    documentInput.addEventListener('input', function(e) {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
        validateForm();
    });

    // Event listeners para métodos de pago
    paymentMethods.forEach(button => {
        button.addEventListener('click', function() {
            const method = this.dataset.method;
            const document = documentInput.value.trim();
            const fullName = fullNameInput.value.trim();
            
            if (!validateUserData(document, fullName)) {
                return;
            }
            
            redirectToPayment(method, document, fullName);
        });
    });

    // Validar datos del usuario
    function validateUserData(document, fullName) {
        if (document.length < 6) {
            showError('El documento debe tener al menos 6 dígitos');
            return false;
        }
        
        if (fullName.length < 3) {
            showError('El nombre debe tener al menos 3 caracteres');
            return false;
        }
        
        return true;
    }

    // Redirigir al método de pago seleccionado
    function redirectToPayment(method, document, fullName) {
        const paymentUrls = {
            nequi: 'https://recarga.nequi.com.co',
            bancolombia: 'https://sucursal.personas.bancolombia.com',
            pse: 'https://www.pse.com.co',
            davivienda: 'https://www.davivienda.com/personas',
            supergiros: 'https://www.supergiros.com.co'
        };

        // Registrar pago en la base de datos local
        const paymentData = {
            document: document,
            fullName: fullName,
            paymentMethod: method,
            amount: 0
        };

        const registeredPayment = db.addPayment(paymentData);

        if (registeredPayment) {
            console.log('Pago registrado localmente:', registeredPayment);
            // Mostrar modal de confirmación con ID de transacción
            showPaymentConfirmation(method, document, fullName, paymentUrls[method], registeredPayment.id);
        } else {
            showError('Error al registrar el pago');
        }
    }

    // Mostrar confirmación de pago
    function showPaymentConfirmation(method, document, fullName, url, transactionId = null) {
        const methodNames = {
            nequi: 'Nequi',
            bancolombia: 'Bancolombia',
            pse: 'PSE',
            davivienda: 'Davivienda',
            supergiros: 'Supergiros'
        };

        paymentDetails.innerHTML = `
            <div class="space-y-3">
                <div class="flex justify-between">
                    <span class="text-gray-600">ID Transacción:</span>
                    <span class="font-semibold text-blue-600">#${transactionId || 'N/A'}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-600">Documento:</span>
                    <span class="font-semibold">${document}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-600">Nombre:</span>
                    <span class="font-semibold">${fullName}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-600">Método de pago:</span>
                    <span class="font-semibold">${methodNames[method]}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-600">Estado:</span>
                    <span class="font-semibold text-yellow-600">Pendiente</span>
                </div>
                <div class="mt-4 p-3 bg-blue-50 rounded-lg">
                    <p class="text-sm text-blue-800">
                        <i class="fas fa-info-circle mr-2"></i>
                        Será redirigido a ${methodNames[method]} para completar el pago.
                    </p>
                </div>
                ${transactionId ? `
                <div class="mt-2 p-2 bg-green-50 rounded-lg">
                    <p class="text-xs text-green-800">
                        <i class="fas fa-check-circle mr-1"></i>
                        Pago registrado en el sistema
                    </p>
                </div>
                ` : ''}
            </div>
        `;

        successModal.classList.remove('hidden');

        // Redirigir después de 3 segundos
        setTimeout(() => {
            window.open(url, '_blank');
            successModal.classList.add('hidden');
        }, 3000);
    }

    // Botón continuar
    continueBtn.addEventListener('click', function() {
        const document = documentInput.value.trim();
        const fullName = fullNameInput.value.trim();
        
        if (validateUserData(document, fullName)) {
            // Mostrar métodos de pago disponibles
            paymentMethods.forEach(method => {
                method.style.display = 'flex';
                method.classList.add('animate-fade-in');
            });
            
            // Desplazarse a los métodos de pago
            document.querySelector('.payment-method').scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center' 
            });
        }
    });

    // Cancelar
    cancelBtn.addEventListener('click', function() {
        if (confirm('¿Está seguro de que desea cancelar?')) {
            form.reset();
            validateForm();
            paymentMethods.forEach(method => {
                method.style.display = 'none';
            });
        }
    });

    // Mostrar error
    function showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4 animate-fade-in';
        errorDiv.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-exclamation-circle mr-2"></i>
                <span>${message}</span>
            </div>
        `;
        
        form.insertBefore(errorDiv, form.firstChild);
        
        setTimeout(() => {
            errorDiv.remove();
        }, 5000);
    }

    // Cerrar modal
    closeModal.addEventListener('click', function() {
        successModal.classList.add('hidden');
    });

    // Cerrar modal al hacer clic fuera
    successModal.addEventListener('click', function(e) {
        if (e.target === successModal) {
            successModal.classList.add('hidden');
        }
    });

    // Inicializar
    validateForm();
    paymentMethods.forEach(method => {
        method.style.display = 'none';
    });

    // Exponer base de datos global para el panel de administración
    window.universalDB = db;
});
