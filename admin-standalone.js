// Panel de Administración - Versión Standalone (localStorage)
document.addEventListener('DOMContentLoaded', function() {
    let currentPaymentId = null;
    let allPayments = [];

    // Cargar datos al iniciar
    function initializeAdmin() {
        loadPayments();
        loadStats();
        loadLogs();
    }

    // Cargar pagos desde localStorage
    function loadPayments() {
        try {
            if (window.universalDB) {
                allPayments = window.universalDB.getPayments();
                renderPaymentsTable(allPayments);
            }
        } catch (error) {
            console.error('Error al cargar pagos:', error);
        }
    }

    // Renderizar tabla de pagos
    function renderPaymentsTable(payments) {
        const tbody = document.getElementById('paymentsTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (payments.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="px-6 py-4 text-center text-gray-500">
                        No hay pagos registrados
                    </td>
                </tr>
            `;
            return;
        }

        payments.forEach(payment => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">#${payment.id}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${payment.document}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${payment.fullName}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span class="px-2 py-1 text-xs rounded-full ${getMethodColor(payment.paymentMethod)}">
                        ${getMethodName(payment.paymentMethod)}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">$${payment.amount.toFixed(2)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span class="px-2 py-1 text-xs rounded-full ${getStatusColor(payment.status)}">
                        ${getStatusText(payment.status)}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${new Date(payment.created_at).toLocaleString('es-ES')}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <button onclick="openStatusModal(${payment.id})" class="text-blue-600 hover:text-blue-900 mr-2">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deletePayment(${payment.id})" class="text-red-600 hover:text-red-900">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    // Obtener color del método
    function getMethodColor(method) {
        const colors = {
            nequi: 'bg-green-100 text-green-800',
            bancolombia: 'bg-yellow-100 text-yellow-800',
            pse: 'bg-blue-100 text-blue-800',
            davivienda: 'bg-red-100 text-red-800',
            supergiros: 'bg-purple-100 text-purple-800'
        };
        return colors[method] || 'bg-gray-100 text-gray-800';
    }

    // Obtener nombre del método
    function getMethodName(method) {
        const names = {
            nequi: 'Nequi',
            bancolombia: 'Bancolombia',
            pse: 'PSE',
            davivienda: 'Davivienda',
            supergiros: 'Supergiros'
        };
        return names[method] || method;
    }

    // Obtener color del estado
    function getStatusColor(status) {
        const colors = {
            pending: 'bg-yellow-100 text-yellow-800',
            completed: 'bg-green-100 text-green-800',
            failed: 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    }

    // Obtener texto del estado
    function getStatusText(status) {
        const texts = {
            pending: 'Pendiente',
            completed: 'Completado',
            failed: 'Fallido'
        };
        return texts[status] || status;
    }

    // Cargar estadísticas
    function loadStats() {
        try {
            if (window.universalDB) {
                const stats = window.universalDB.getStats();
                updateStatsDisplay(stats);
            }
        } catch (error) {
            console.error('Error al cargar estadísticas:', error);
        }
    }

    // Actualizar display de estadísticas
    function updateStatsDisplay(stats) {
        const totalEl = document.getElementById('totalPayments');
        const completedEl = document.getElementById('completedPayments');
        const pendingEl = document.getElementById('pendingPayments');
        const failedEl = document.getElementById('failedPayments');

        if (totalEl) totalEl.textContent = stats.total || 0;
        if (completedEl) completedEl.textContent = stats.completed || 0;
        if (pendingEl) pendingEl.textContent = stats.pending || 0;
        if (failedEl) failedEl.textContent = stats.failed || 0;
    }

    // Cargar logs
    function loadLogs() {
        try {
            if (window.universalDB) {
                const logs = window.universalDB.getLogs();
                renderLogsTable(logs.slice(0, 100)); // Limitar a 100 logs
            }
        } catch (error) {
            console.error('Error al cargar logs:', error);
        }
    }

    // Renderizar tabla de logs
    function renderLogsTable(logs) {
        const tbody = document.getElementById('logsTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (logs.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="px-6 py-4 text-center text-gray-500">
                        No hay logs disponibles
                    </td>
                </tr>
            `;
            return;
        }

        logs.forEach(log => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${new Date(log.created_at).toLocaleString('es-ES')}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${log.action}</td>
                <td class="px-6 py-4 text-sm text-gray-900">${log.details || '-'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${log.ip_address || '-'}</td>
            `;
            tbody.appendChild(row);
        });
    }

    // Abrir modal de estado
    function openStatusModal(paymentId) {
        currentPaymentId = paymentId;
        const modal = document.getElementById('statusModal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    // Cerrar modal de estado
    function closeStatusModal() {
        currentPaymentId = null;
        const modal = document.getElementById('statusModal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    // Actualizar estado del pago
    function updatePaymentStatus() {
        if (!currentPaymentId || !window.universalDB) return;

        const newStatus = document.getElementById('newStatus').value;

        try {
            const success = window.universalDB.updatePaymentStatus(currentPaymentId, newStatus);

            if (success) {
                closeStatusModal();
                loadPayments();
                loadStats();
                alert('Estado actualizado exitosamente');
            } else {
                alert('Error al actualizar estado: Pago no encontrado');
            }
        } catch (error) {
            console.error('Error al actualizar estado:', error);
            alert('Error al actualizar estado');
        }
    }

    // Eliminar pago
    function deletePayment(paymentId) {
        if (!confirm('¿Está seguro de que desea eliminar este pago?')) return;

        try {
            if (window.universalDB) {
                const success = window.universalDB.deletePayment(paymentId);

                if (success) {
                    loadPayments();
                    loadStats();
                    alert('Pago eliminado exitosamente');
                } else {
                    alert('Error al eliminar pago: Pago no encontrado');
                }
            }
        } catch (error) {
            console.error('Error al eliminar pago:', error);
            alert('Error al eliminar pago');
        }
    }

    // Aplicar filtros
    function applyFilters() {
        const searchDocument = document.getElementById('searchDocument')?.value.toLowerCase() || '';
        const filterMethod = document.getElementById('filterMethod')?.value || '';
        const filterStatus = document.getElementById('filterStatus')?.value || '';
        const filterDate = document.getElementById('filterDate')?.value || '';

        let filteredPayments = allPayments.filter(payment => {
            let matches = true;

            if (searchDocument && !payment.document.toLowerCase().includes(searchDocument)) {
                matches = false;
            }

            if (filterMethod && payment.paymentMethod !== filterMethod) {
                matches = false;
            }

            if (filterStatus && payment.status !== filterStatus) {
                matches = false;
            }

            if (filterDate) {
                const paymentDate = new Date(payment.created_at).toISOString().split('T')[0];
                if (paymentDate !== filterDate) {
                    matches = false;
                }
            }

            return matches;
        });

        renderPaymentsTable(filteredPayments);
    }

    // Limpiar filtros
    function clearFilters() {
        const searchDoc = document.getElementById('searchDocument');
        const filterMethod = document.getElementById('filterMethod');
        const filterStatus = document.getElementById('filterStatus');
        const filterDate = document.getElementById('filterDate');

        if (searchDoc) searchDoc.value = '';
        if (filterMethod) filterMethod.value = '';
        if (filterStatus) filterStatus.value = '';
        if (filterDate) filterDate.value = '';

        renderPaymentsTable(allPayments);
    }

    // Refrescar datos
    function refreshData() {
        loadPayments();
        loadStats();
        loadLogs();
    }

    // Exponer funciones globalmente para el HTML
    window.openStatusModal = openStatusModal;
    window.closeStatusModal = closeStatusModal;
    window.updatePaymentStatus = updatePaymentStatus;
    window.deletePayment = deletePayment;
    window.applyFilters = applyFilters;
    window.clearFilters = clearFilters;
    window.refreshData = refreshData;

    // Inicializar cuando el DOM esté listo
    initializeAdmin();

    // Esperar a que la base de datos esté disponible
    const checkDB = setInterval(() => {
        if (window.universalDB) {
            clearInterval(checkDB);
            initializeAdmin();
        }
    }, 100);

    // Timeout después de 5 segundos
    setTimeout(() => {
        clearInterval(checkDB);
    }, 5000);
});
