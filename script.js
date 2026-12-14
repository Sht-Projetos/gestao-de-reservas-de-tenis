class TennisCourtApp {
    constructor() {
        this.currentDate = new Date().toLocaleDateString("pt-BR");
        this.operator = "";
        this.courtCount = 0;
        this.courts = [];
        this.reservations = [];
        this.editingReservation = null;
        this.excelDownloaded = false;

        this.init();
    }

    init() {
        this.bindEvents();
        this.checkDailySetup();
        this.startAutoStatusUpdate();
        this.checkDateChange();
    }

    checkDateChange() {
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) {
                const currentDate = new Date().toLocaleDateString("pt-BR");
                if (currentDate !== this.currentDate) {
                    console.log(
                        `Data mudou de ${this.currentDate} para ${currentDate}. Recarregando...`
                    );
                    this.currentDate = currentDate;
                    window.location.reload();
                }
            }
        });

        setInterval(() => {
            const currentDate = new Date().toLocaleDateString("pt-BR");
            if (currentDate !== this.currentDate) {
                console.log(
                    `Data mudou de ${this.currentDate} para ${currentDate}. Recarregando...`
                );
                this.currentDate = currentDate;
                window.location.reload();
            }
        }, 30000);
    }

    startAutoStatusUpdate() {
        setInterval(() => {
            if (this.courts && this.courts.length > 0) {
                this.updateAllReservationStatuses();
                this.renderCourts();
                this.renderReservations();
            }
        }, 30000);
    }

    bindEvents() {
        document.getElementById("setupForm").addEventListener("submit", (e) => {
            e.preventDefault();
            this.handleDailySetup();
        });

        document
            .getElementById("courtCount")
            .addEventListener("change", (e) => {
                const customGroup = document.getElementById("customCourtGroup");
                if (e.target.value === "custom") {
                    customGroup.style.display = "block";
                    document.getElementById("customCourtCount").required = true;
                } else {
                    customGroup.style.display = "none";
                    document.getElementById("customCourtCount").required =
                        false;
                }
            });

        document
            .getElementById("reservationForm")
            .addEventListener("submit", (e) => {
                e.preventDefault();
                this.handleReservationSubmit();
            });

        document
            .getElementById("cancelEditBtn")
            .addEventListener("click", () => {
                this.cancelEdit();
            });

        document.getElementById("resetDayBtn").addEventListener("click", () => {
            this.resetDay();
        });

        document
            .getElementById("resumeGameBtn")
            .addEventListener("click", () => {
                this.resumeFromRain();
            });

        document
            .getElementById("generateReportBtn")
            .addEventListener("click", () => {
                this.generateExcelReport();
            });

        document.querySelectorAll(".status-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                this.changeCourtStatus(e.currentTarget.dataset.status);
            });
        });

        document.getElementById("courtsGrid").addEventListener("click", (e) => {
            const courtCard = e.target.closest(".court-card");
            if (courtCard) {
                e.stopPropagation();
                const courtNumber = parseInt(courtCard.dataset.courtNumber, 10);
                this.openCourtStatusModal(courtNumber);
            }
        });
    }

    checkDailySetup() {
        const todayData = this.getTodayData();

        if (!todayData || !todayData.operator || !todayData.courtCount) {
            this.showSetupModal();
        } else {
            this.loadDayData(todayData);
            this.showApp();
        }
    }

    getTodayData() {
        try {
            const data = localStorage.getItem(`tennis_app_${this.currentDate}`);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error("Erro ao ler dados do localStorage:", error);
            return null;
        }
    }

    getExcelDownloadStatus() {
        const status = localStorage.getItem(`tennis_excel_${this.currentDate}`);
        return status === "downloaded";
    }

    markExcelAsDownloaded() {
        localStorage.setItem(`tennis_excel_${this.currentDate}`, "downloaded");
        this.excelDownloaded = true;
    }

    saveTodayData() {
        const data = {
            date: this.currentDate,
            operator: this.operator,
            courtCount: this.courtCount,
            courts: this.courts,
            reservations: this.reservations
        };
        localStorage.setItem(
            `tennis_app_${this.currentDate}`,
            JSON.stringify(data)
        );
    }

    showSetupModal() {
        document.getElementById("setupModal").classList.add("show");
        document.getElementById("app").style.display = "none";
    }

    showApp() {
        document.getElementById("setupModal").classList.remove("show");
        document.getElementById("app").style.display = "block";
        this.updateHeader();
        this.updateAllReservationStatuses();
        this.renderCourts();
        this.populateCourtOptions();
        this.renderReservations();
        this.updateCurrentTimeDisplay();
    }

    updateCurrentTimeDisplay() {
        const updateTime = () => {
            const currentTime = this.getCurrentTime();
            const currentTimeElement = document.getElementById("currentTime");
            if (currentTimeElement) {
                currentTimeElement.textContent = currentTime;
            }
        };

        updateTime();
        setInterval(updateTime, 1000);
    }

    handleDailySetup() {
        const operatorName = document
            .getElementById("operatorName")
            .value.trim();
        const courtCountSelect = document.getElementById("courtCount").value;

        if (!operatorName || !courtCountSelect) {
            alert("Por favor, preencha todos os campos obrigatórios.");
            return;
        }

        this.operator = operatorName;

        if (courtCountSelect === "custom") {
            const customCount = parseInt(
                document.getElementById("customCourtCount").value,
                10
            );
            if (!customCount || customCount < 1 || customCount > 20) {
                alert("Por favor, insira um número válido de quadras (1-20).");
                return;
            }
            this.courtCount = customCount;
        } else {
            this.courtCount = parseInt(courtCountSelect, 10);
        }

        this.initializeCourts();
        this.reservations = [];
        this.saveTodayData();
        this.showApp();
    }

    loadDayData(data) {
        this.operator = data.operator;
        this.courtCount = data.courtCount;
        this.courts = data.courts || [];
        this.reservations = data.reservations || [];
        this.excelDownloaded = this.getExcelDownloadStatus();

        this.reservations.forEach((reservation) => {
            if (reservation.pausedTime === undefined) {
                reservation.pausedTime = 0;
            }
            if (reservation.pauseStart === undefined) {
                reservation.pauseStart = null;
            }
            if (reservation.status === undefined) {
                const adjustedEndTime = this.getAdjustedEndTime(reservation);
                reservation.status = this.calculateReservationStatus(
                    reservation.startTime,
                    adjustedEndTime
                );
            }
        });

        if (this.courts.length === 0 || this.courts.length !== this.courtCount) {
            this.initializeCourts();
        }
    }

    initializeCourts() {
        this.courts = [];
        for (let i = 1; i <= this.courtCount; i++) {
            this.courts.push({
                number: i,
                status: "free"
            });
        }
    }

    updateHeader() {
        document.getElementById("currentOperator").textContent = this.operator;
        document.getElementById("currentDate").textContent = this.currentDate;
    }

    updateCourtsStatus() {
        const currentTime = this.getCurrentTime();

        this.courts.forEach((court) => {
            if (
                !court.manualStatus ||
                (court.status !== "rain" && court.status !== "maintenance")
            ) {
                const courtStatus = this.calculateCourtStatus(
                    court.number,
                    currentTime
                );
                court.status = courtStatus;
                delete court.manualStatus;
            }
        });
    }

    calculateCourtStatus(courtNumber, currentTime) {
        const courtReservations = this.reservations.filter(
            (r) => r.courtNumber === courtNumber
        );

        if (courtReservations.length === 0) {
            return "free";
        }

        courtReservations.forEach((reservation) => {
            const adjustedEndTime = this.getAdjustedEndTime(reservation);
            reservation.status = this.calculateReservationStatus(
                reservation.startTime,
                adjustedEndTime
            );
        });

        const hasActiveOrFutureReservations = courtReservations.some(
            (reservation) => {
                return (
                    reservation.status === "ativo" ||
                    reservation.status === "futuro"
                );
            }
        );

        if (hasActiveOrFutureReservations) {
            return "occupied";
        }

        return "free";
    }

    getAdjustedEndTime(reservation) {
        if (reservation.pausedTime && reservation.pausedTime > 0) {
            return this.addMinutesToTime(
                reservation.endTime,
                reservation.pausedTime
            );
        }
        return reservation.endTime;
    }

    renderCourts() {
        this.updateCourtsStatus();

        const grid = document.getElementById("courtsGrid");
        grid.innerHTML = "";

        const availableCourts = this.courts.filter(
            (court) => court.status === "free"
        );
        const allUnavailable = availableCourts.length === 0;

        let liberationOrder = [];
        if (allUnavailable) {
            liberationOrder = this.calculateLiberationOrder();
        }

        this.courts.forEach((court) => {
            const courtCard = document.createElement("div");
            courtCard.className = `court-card ${court.status}`;
            courtCard.dataset.courtNumber = court.number;

            const statusInfo = this.getCourtStatusInfo(
                court,
                allUnavailable,
                liberationOrder
            );

            courtCard.innerHTML = `
                <div class="court-number">Quadra ${court.number}</div>
                <div class="court-status">${statusInfo.label}</div>
                ${statusInfo.subLabel ? `<div class="court-sub-status">${statusInfo.subLabel}</div>` : ""}
            `;

            grid.appendChild(courtCard);
        });
    }

    getSimpleStatusLabel(status) {
        switch (status) {
            case "free":
                return "Livre";
            case "occupied":
                return "Ocupada";
            case "rain":
                return "Chuva";
            case "maintenance":
                return "Manutenção";
            default:
                return status;
        }
    }

    getCourtStatusInfo(court, allUnavailable, liberationOrder) {
        switch (court.status) {
            case "free":
                return { label: "Livre", subLabel: null };

            case "occupied": {
                const endTime = this.getCourtEndTime(court.number);
                const label = "Ocupada";
                let subLabel = endTime ? `Livre às ${endTime}` : null;

                if (allUnavailable) {
                    const orderIndex = liberationOrder.findIndex(
                        (item) => item.courtNumber === court.number
                    );
                    if (orderIndex !== -1) {
                        const position = this.getOrdinalNumber(orderIndex + 1);
                        subLabel = `${position} - ${endTime}`;
                    }
                }

                return { label, subLabel };
            }

            case "rain":
                return { label: "Chuva", subLabel: "Pausada" };

            case "maintenance":
                return { label: "Manutenção", subLabel: "Bloqueada" };

            default:
                return { label: court.status, subLabel: null };
        }
    }

    openCourtStatusModal(courtNumber) {
        this.selectedCourt = courtNumber;
        const court = this.courts.find((c) => c.number === courtNumber);

        if (court && court.status === "rain") {
            document.getElementById("rainModalCourtNumber").textContent =
                courtNumber;
            document.getElementById("rainResumeModal").classList.add("show");
        } else {
            document.getElementById("modalCourtNumber").textContent =
                courtNumber;
            document.getElementById("courtStatusModal").classList.add("show");
            this.updateStatusModalOptions(court);
        }
    }

    updateStatusModalOptions(court) {
        const rainBtn = document.querySelector('[data-status="rain"]');
        const maintenanceBtn = document.querySelector(
            '[data-status="maintenance"]'
        );
        const endMaintenanceBtn = document.getElementById("endMaintenanceBtn");
        const modalStatusText = document.getElementById("modalStatusText");

        rainBtn.classList.remove("active");
        maintenanceBtn.classList.remove("active");

        if (court.status === "maintenance") {
            rainBtn.style.display = "none";
            maintenanceBtn.style.display = "none";
            endMaintenanceBtn.style.display = "inline-block";
            modalStatusText.textContent =
                "Quadra em manutenção. Clique para finalizar:";
        } else {
            rainBtn.style.display = "inline-block";
            maintenanceBtn.style.display = "inline-block";
            endMaintenanceBtn.style.display = "none";
            modalStatusText.textContent =
                "Selecione o novo status para a quadra:";

            if (court.status === "rain") {
                rainBtn.classList.add("active");
            }
        }
    }

    changeCourtStatus(newStatus) {
        if (this.selectedCourt) {
            const court = this.courts.find(
                (c) => c.number === this.selectedCourt
            );
            if (court) {
                const oldStatus = court.status;

                if (oldStatus !== "rain" && newStatus === "rain") {
                    this.pauseCourtGames(this.selectedCourt);
                } else if (oldStatus === "rain" && newStatus !== "rain") {
                    this.resumeCourtGames(this.selectedCourt);
                }

                court.status = newStatus;
                court.manualStatus = true;

                this.renderCourts();
                this.renderReservations();
                this.saveTodayData();
            }
        }
        this.closeCourtStatusModal();
    }

    closeCourtStatusModal() {
        document.getElementById("courtStatusModal").classList.remove("show");
        this.selectedCourt = null;
    }

    closeRainResumeModal() {
        document.getElementById("rainResumeModal").classList.remove("show");
        this.selectedCourt = null;
    }

    resetCourtToAuto(courtNumber) {
        const court = this.courts.find((c) => c.number === courtNumber);
        if (court) {
            delete court.manualStatus;

            if (court.status === "rain") {
                this.resumeCourtGames(courtNumber);
            }

            this.renderCourts();
            this.saveTodayData();
        }
    }

    resumeFromRain() {
        if (this.selectedCourt) {
            const court = this.courts.find(
                (c) => c.number === this.selectedCourt
            );
            if (court && court.status === "rain") {
                const hasActiveReservations = this.reservations.some(
                    (r) => r.courtNumber === this.selectedCourt
                );
                court.status = hasActiveReservations ? "occupied" : "free";
                delete court.manualStatus;

                this.resumeCourtGames(this.selectedCourt);
                this.renderCourts();
                this.renderReservations();
                this.saveTodayData();
            }
        }
        this.closeRainResumeModal();
    }

    populateCourtOptions() {
        const select = document.getElementById("courtNumber");
        select.innerHTML = '<option value="">Selecione a quadra...</option>';

        this.courts.forEach((court) => {
            const option = document.createElement("option");
            option.value = court.number;
            option.textContent = `Quadra ${court.number}`;
            if (court.status !== "free") {
                const statusLabel = this.getSimpleStatusLabel(court.status);
                option.textContent += ` (${statusLabel})`;
            }
            select.appendChild(option);
        });
    }

    calculateEndTime(startTime, duration) {
        if (!startTime || !duration) return "";

        const [hours, minutes] = startTime.split(":").map(Number);
        const startDate = new Date();
        startDate.setHours(hours, minutes, 0, 0);

        const endDate = new Date(startDate.getTime() + duration * 60 * 1000);
        return endDate.toTimeString().slice(0, 5);
    }

    handleReservationSubmit() {
        const formData = this.getFormData();

        if (!this.validateReservation(formData)) {
            return;
        }

        if (this.editingReservation) {
            this.updateReservation(formData);
        } else {
            this.createReservation(formData);
        }

        this.clearForm();
        this.renderReservations();
        this.renderCourts();
        this.saveTodayData();
    }

    getFormData() {
        const startTime = document.getElementById("startTime").value;
        const duration = parseInt(
            document.getElementById("duration").value,
            10
        );
        const endTime = this.calculateEndTime(startTime, duration);

        const players = [
            document.getElementById("player1").value.trim(),
            document.getElementById("player2").value.trim(),
            document.getElementById("player3").value.trim(),
            document.getElementById("player4").value.trim()
        ].filter((name) => name !== "");

        return {
            players: players,
            courtNumber: parseInt(
                document.getElementById("courtNumber").value,
                10
            ),
            startTime: startTime,
            endTime: endTime,
            duration: duration,
            noWait: document.getElementById("noWait").checked
        };
    }

    validateReservation(data) {
        if (data.players.length !== 2 && data.players.length !== 4) {
            alert(
                "É obrigatório informar exatamente 2 jogadores (simples) ou 4 jogadores (dupla)."
            );
            return false;
        }

        for (let i = 0; i < data.players.length; i++) {
            const playerName = data.players[i].trim();
            const nameParts = playerName
                .split(" ")
                .filter((part) => part.length > 0);

            if (nameParts.length < 2) {
                alert(
                    `Por favor, informe nome e sobrenome completos para o Jogador ${i + 1}.`
                );
                return false;
            }
        }

        for (let i = 0; i < data.players.length; i++) {
            for (let j = i + 1; j < data.players.length; j++) {
                if (this.playerNamesSimilar(data.players[i], data.players[j])) {
                    alert(
                        `Não é possível incluir jogadores similares ("${data.players[i]}" e "${data.players[j]}") na mesma reserva.`
                    );
                    return false;
                }
            }
        }

        for (const playerName of data.players) {
            const conflictingReservation = this.reservations.find(
                (reservation) => {
                    if (
                        this.editingReservation &&
                        reservation.id === this.editingReservation
                    ) {
                        return false;
                    }

                    const adjustedEndTime =
                        this.getAdjustedEndTime(reservation);
                    const reservationStatus = this.calculateReservationStatus(
                        reservation.startTime,
                        adjustedEndTime
                    );

                    if (
                        reservationStatus !== "ativo" &&
                        reservationStatus !== "futuro"
                    ) {
                        return false;
                    }

                    return reservation.players.some((existingPlayer) =>
                        this.playerNamesSimilar(existingPlayer, playerName)
                    );
                }
            );

            if (conflictingReservation) {
                const statusText =
                    conflictingReservation.status === "ativo"
                        ? "jogo ativo"
                        : "reserva futura";
                alert(
                    `O jogador "${playerName}" já possui um ${statusText} na Quadra ${conflictingReservation.courtNumber} das ${conflictingReservation.startTime} às ${this.getAdjustedEndTime(conflictingReservation)}.`
                );
                return false;
            }
        }

        const selectedCourt = this.courts.find(
            (court) => court.number === data.courtNumber
        );
        if (selectedCourt && selectedCourt.status === "maintenance") {
            alert(
                "Não é possível fazer reservas em quadras em manutenção. Por favor, selecione outra quadra."
            );
            return false;
        }

        const conflictingReservation = this.reservations.find((reservation) => {
            if (
                this.editingReservation &&
                reservation.id === this.editingReservation
            ) {
                return false;
            }

            const adjustedEndTime = this.getAdjustedEndTime(reservation);
            const reservationStatus = this.calculateReservationStatus(
                reservation.startTime,
                adjustedEndTime
            );

            return (
                reservation.courtNumber === data.courtNumber &&
                (reservationStatus === "ativo" ||
                    reservationStatus === "futuro") &&
                this.timesOverlap(
                    data.startTime,
                    data.endTime,
                    reservation.startTime,
                    adjustedEndTime
                )
            );
        });

        if (conflictingReservation) {
            const statusText =
                conflictingReservation.status === "ativo"
                    ? "jogo ativo"
                    : "reserva futura";
            alert(
                `Conflito de horário! A quadra ${data.courtNumber} já possui um ${statusText} das ${conflictingReservation.startTime} às ${this.getAdjustedEndTime(conflictingReservation)}.`
            );
            return false;
        }

        return true;
    }

    getCourtEndTime(courtNumber) {
        const courtReservations = this.reservations.filter(
            (r) => r.courtNumber === courtNumber
        );
        if (courtReservations.length === 0) {
            return null;
        }

        const latestReservation = courtReservations.reduce(
            (latest, current) => {
                return current.endTime > latest.endTime ? current : latest;
            }
        );

        return latestReservation.endTime;
    }

    calculateLiberationOrder() {
        const occupiedCourts = this.courts
            .filter((court) => court.status === "occupied")
            .map((court) => {
                const endTime = this.getCourtEndTime(court.number);
                return {
                    courtNumber: court.number,
                    endTime: endTime || "23:59"
                };
            })
            .sort((a, b) => a.endTime.localeCompare(b.endTime));

        return occupiedCourts;
    }

    getOrdinalNumber(num) {
        const ordinals = [
            "1º",
            "2º",
            "3º",
            "4º",
            "5º",
            "6º",
            "7º",
            "8º",
            "9º",
            "10º"
        ];
        return ordinals[num - 1] || `${num}º`;
    }

    normalizePlayerName(name) {
        return name
            .trim()
            .toLowerCase()
            .replace(/\s+/g, " ")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[ç]/g, "c")
            .replace(/[ñ]/g, "n");
    }

    playerNamesSimilar(name1, name2) {
        const normalized1 = this.normalizePlayerName(name1);
        const normalized2 = this.normalizePlayerName(name2);

        if (normalized1 === normalized2) {
            return true;
        }

        const parts1 = normalized1.split(" ");
        const parts2 = normalized2.split(" ");

        if (parts1.length !== parts2.length) {
            return false;
        }

        for (let i = 0; i < parts1.length; i++) {
            if (!this.stringSimilar(parts1[i], parts2[i])) {
                return false;
            }
        }

        return true;
    }

    stringSimilar(str1, str2) {
        if (str1 === str2) {
            return true;
        }

        if (Math.abs(str1.length - str2.length) > 1) {
            return false;
        }

        const distance = this.levenshteinDistance(str1, str2);
        return distance <= 1;
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];

        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }

        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }

        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }

        return matrix[str2.length][str1.length];
    }

    getCurrentTime() {
        return new Date().toTimeString().slice(0, 5);
    }

    forceUpdateCourtStatus(courtNumber) {
        const court = this.courts.find((c) => c.number === courtNumber);
        if (court) {
            if (court.status !== "rain" && court.status !== "maintenance") {
                const newStatus = this.calculateCourtStatus(
                    courtNumber,
                    this.getCurrentTime()
                );
                court.status = newStatus;
                this.renderCourts();
            }
        }
    }

    timesOverlap(start1, end1, start2, end2) {
        return start1 < end2 && start2 < end1;
    }

    calculateReservationStatus(startTime, endTime) {
        const currentTime = this.getCurrentTime();

        if (currentTime < startTime) {
            return "futuro";
        } else if (currentTime >= startTime && currentTime < endTime) {
            return "ativo";
        } else {
            return "finalizado";
        }
    }

    updateAllReservationStatuses() {
        this.reservations.forEach((reservation) => {
            const adjustedEndTime = this.getAdjustedEndTime(reservation);
            reservation.status = this.calculateReservationStatus(
                reservation.startTime,
                adjustedEndTime
            );
        });
    }

    createReservation(data) {
        const reservation = {
            id: Date.now(),
            ...data,
            createdAt: new Date().toISOString(),
            pausedTime: 0,
            pauseStart: null,
            status: this.calculateReservationStatus(
                data.startTime,
                data.endTime
            )
        };

        this.reservations.push(reservation);
        this.forceUpdateCourtStatus(data.courtNumber);
    }

    updateReservation(data) {
        const index = this.reservations.findIndex(
            (r) => r.id === this.editingReservation
        );
        if (index !== -1) {
            this.reservations[index] = {
                ...this.reservations[index],
                ...data,
                status: this.calculateReservationStatus(
                    data.startTime,
                    data.endTime
                )
            };
        }
        this.editingReservation = null;
        this.toggleEditMode(false);
    }

    updateCourtStatus(courtNumber, status) {
        const court = this.courts.find((c) => c.number === courtNumber);
        if (court) {
            court.status = status;
            this.renderCourts();
        }
    }

    editReservation(id) {
        const reservation = this.reservations.find((r) => r.id === id);
        if (!reservation) return;

        this.editingReservation = id;
        this.showInlineEdit(id);
    }

    populateForm(reservation) {
        const players = reservation.players || [];
        document.getElementById("player1").value = players[0] || "";
        document.getElementById("player2").value = players[1] || "";
        document.getElementById("player3").value = players[2] || "";
        document.getElementById("player4").value = players[3] || "";

        document.getElementById("courtNumber").value = reservation.courtNumber;
        document.getElementById("startTime").value = reservation.startTime;
        document.getElementById("duration").value = reservation.duration || 60;
        document.getElementById("noWait").checked = reservation.noWait || false;
    }

    toggleEditMode(isEditing) {
        const submitBtn = document.querySelector(
            '#reservationForm button[type="submit"]'
        );
        const cancelBtn = document.getElementById("cancelEditBtn");

        if (isEditing) {
            submitBtn.innerHTML =
                '<i class="fas fa-save"></i> Atualizar Reserva';
            cancelBtn.style.display = "inline-flex";
        } else {
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Criar Reserva';
            cancelBtn.style.display = "none";
        }
    }

    showInlineEdit(id) {
        document.getElementById(`view-${id}`).style.display = "none";
        document.getElementById(`edit-${id}`).style.display = "block";
    }

    cancelInlineEdit(id) {
        document.getElementById(`view-${id}`).style.display = "flex";
        document.getElementById(`edit-${id}`).style.display = "none";
        this.editingReservation = null;
    }

    saveInlineEdit(id) {
        const reservation = this.reservations.find((r) => r.id === id);
        if (!reservation) return;

        const players = [
            document.getElementById(`edit-player1-${id}`).value.trim(),
            document.getElementById(`edit-player2-${id}`).value.trim(),
            document.getElementById(`edit-player3-${id}`).value.trim(),
            document.getElementById(`edit-player4-${id}`).value.trim()
        ].filter((name) => name !== "");

        const startTime = document.getElementById(`edit-startTime-${id}`).value;
        const endTime = document.getElementById(`edit-endTime-${id}`).value;
        const duration = parseInt(
            document.getElementById(`edit-duration-${id}`).value,
            10
        );
        const courtNumber = parseInt(
            document.getElementById(`edit-courtNumber-${id}`).value,
            10
        );

        if (startTime && endTime) {
            const [startHours, startMins] = startTime.split(":").map(Number);
            const [endHours, endMins] = endTime.split(":").map(Number);

            const startMinutes = startHours * 60 + startMins;
            const endMinutes = endHours * 60 + endMins;

            if (startMinutes >= endMinutes) {
                alert(
                    "O horário de entrada deve ser menor que o horário de saída."
                );
                return;
            }
        }

        let finalEndTime = endTime;
        let finalDuration = duration;

        const calculatedEndTime = this.calculateEndTime(startTime, duration);
        if (endTime !== calculatedEndTime) {
            finalDuration = this.calculateDurationFromTimes(startTime, endTime);
            finalEndTime = endTime;
        } else {
            finalEndTime = calculatedEndTime;
        }

        const updatedData = {
            players: players,
            courtNumber: courtNumber,
            startTime: startTime,
            endTime: finalEndTime,
            duration: finalDuration
        };

        this.editingReservation = id;
        if (!this.validateReservation(updatedData)) {
            this.editingReservation = null;
            return;
        }

        Object.assign(reservation, updatedData);
        this.editingReservation = null;

        this.renderCourts();
        this.renderReservations();
        this.saveTodayData();
    }

    cancelEdit() {
        this.editingReservation = null;
        this.clearForm();
        this.toggleEditMode(false);
    }

    deleteReservation(id) {
        if (!confirm("Tem certeza que deseja excluir esta reserva?")) {
            return;
        }

        this.reservations = this.reservations.filter((r) => r.id !== id);
        this.renderReservations();
        this.renderCourts();
        this.saveTodayData();
    }

    clearForm() {
        document.getElementById("reservationForm").reset();
    }

    renderReservations() {
        this.renderReservationsList();
    }

    renderReservationsList() {
        const container = document.getElementById("reservationsList");

        if (this.reservations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-alt"></i>
                    <p>Nenhuma reserva para hoje</p>
                </div>
            `;
            return;
        }

        const reservationsByCourt = {};
        this.reservations.forEach((reservation) => {
            if (!reservationsByCourt[reservation.courtNumber]) {
                reservationsByCourt[reservation.courtNumber] = [];
            }
            reservationsByCourt[reservation.courtNumber].push(reservation);
        });

        const sortedCourtNumbers = Object.keys(reservationsByCourt)
            .map(Number)
            .sort((a, b) => a - b);

        let html = "";

        sortedCourtNumbers.forEach((courtNumber) => {
            const courtReservations = reservationsByCourt[courtNumber];
            courtReservations.sort((a, b) =>
                a.startTime.localeCompare(b.startTime)
            );

            html += `
                <div class="court-group">
                    <div class="court-group-header">
                        <h3>Quadra ${courtNumber}</h3>
                    </div>
                    <div class="court-reservations">
            `;

            courtReservations.forEach((reservation) => {
                const players = reservation.players || [];
                const playersText = players.join(", ");
                const gameType = players.length === 2 ? "Simples" : "Dupla";

                const arrivalTime = reservation.createdAt
                    ? new Date(reservation.createdAt).toLocaleTimeString(
                          "pt-BR",
                          {
                              hour: "2-digit",
                              minute: "2-digit"
                          }
                      )
                    : "N/A";

                const isPaused = reservation.pauseStart !== null;
                const pauseIndicator = isPaused
                    ? '<span class="pause-indicator">⏸️ PAUSADO</span>'
                    : "";
                const totalPausedTime = reservation.pausedTime || 0;
                const pauseInfo =
                    totalPausedTime > 0
                        ? `<span class="pause-time">Pausado: ${totalPausedTime}min</span>`
                        : "";

                let statusDisplay = "";
                try {
                    const adjustedEndTime =
                        this.getAdjustedEndTime(reservation);
                    const status = this.calculateReservationStatus(
                        reservation.startTime,
                        adjustedEndTime
                    );
                    const statusText =
                        {
                            futuro: "futuro",
                            ativo: "ativo",
                            finalizado: "finalizado"
                        }[status] || status;
                    statusDisplay = `<span class="reservation-status status-${status}">${statusText}</span>`;
                } catch (error) {
                    console.error(
                        "Erro ao calcular status da reserva:",
                        error,
                        reservation
                    );
                    statusDisplay =
                        '<span class="reservation-status status-erro">erro</span>';
                }

                html += `
                    <div class="game-item ${isPaused ? "paused" : ""}" id="game-${reservation.id}">
                        <div class="game-view" id="view-${reservation.id}">
                            <div class="game-info">
                                <div class="game-time">${reservation.startTime} - ${reservation.endTime} ${pauseIndicator}</div>
                                <div class="game-players">${playersText}</div>
                                <div class="game-details">
                                    <span class="game-type">${gameType}</span>
                                    <span class="game-duration">${reservation.duration || 60}min</span>
                                    <span class="arrival-time">Chegada: ${arrivalTime}</span>
                                    ${pauseInfo}
                                    ${statusDisplay}
                                </div>
                            </div>
                            <div class="game-actions">
                                <button class="btn-edit" onclick="app.editReservation(${reservation.id})">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn-edit" onclick="app.deleteReservation(${reservation.id})">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>

                        <div class="game-edit" id="edit-${reservation.id}" style="display: none;">
                            <div class="edit-form">
                                <div class="edit-row">
                                    <div class="edit-group">
                                        <label>Jogador 1:</label>
                                        <input type="text" id="edit-player1-${reservation.id}" value="${players[0] || ""}">
                                    </div>
                                    <div class="edit-group">
                                        <label>Jogador 2:</label>
                                        <input type="text" id="edit-player2-${reservation.id}" value="${players[1] || ""}">
                                    </div>
                                </div>
                                <div class="edit-row">
                                    <div class="edit-group">
                                        <label>Jogador 3:</label>
                                        <input type="text" id="edit-player3-${reservation.id}" value="${players[2] || ""}">
                                    </div>
                                    <div class="edit-group">
                                        <label>Jogador 4:</label>
                                        <input type="text" id="edit-player4-${reservation.id}" value="${players[3] || ""}">
                                    </div>
                                </div>
                                <div class="edit-row">
                                    <div class="edit-group">
                                        <label>Horário Início:</label>
                                        <input type="time" id="edit-startTime-${reservation.id}" value="${reservation.startTime}">
                                    </div>
                                    <div class="edit-group">
                                        <label>Horário Fim:</label>
                                        <input type="time" id="edit-endTime-${reservation.id}" value="${reservation.endTime}">
                                    </div>
                                    <div class="edit-group">
                                        <label>Duração:</label>
                                        <select id="edit-duration-${reservation.id}">
                                            <option value="60" ${reservation.duration == 60 ? "selected" : ""}>60 min</option>
                                            <option value="90" ${reservation.duration == 90 ? "selected" : ""}>90 min</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="edit-row">
                                    <div class="edit-group">
                                        <label>Quadra:</label>
                                        <select id="edit-courtNumber-${reservation.id}">
                                            ${this.courts
                                                .map(
                                                    (court) => `
                                                <option value="${court.number}" ${court.number == reservation.courtNumber ? "selected" : ""}>
                                                    Quadra ${court.number}
                                                </option>
                                            `
                                                )
                                                .join("")}
                                        </select>
                                    </div>
                                </div>
                                <div class="edit-actions">
                                    <button class="btn btn-success btn-sm" onclick="app.saveInlineEdit(${reservation.id})">
                                        <i class="fas fa-save"></i> Salvar
                                    </button>
                                    <button class="btn btn-secondary btn-sm" onclick="app.cancelInlineEdit(${reservation.id})">
                                        <i class="fas fa-times"></i> Cancelar
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;

        this.reservations.forEach((reservation) => {
            const startTimeField = document.getElementById(
                `edit-startTime-${reservation.id}`
            );
            const endTimeField = document.getElementById(
                `edit-endTime-${reservation.id}`
            );
            const durationField = document.getElementById(
                `edit-duration-${reservation.id}`
            );

            if (startTimeField && endTimeField && durationField) {
                const updateEndTime = () => {
                    if (startTimeField.value && durationField.value) {
                        endTimeField.value = this.addMinutesToTime(
                            startTimeField.value,
                            parseInt(durationField.value, 10)
                        );
                    }
                };

                const updateDuration = () => {
                    if (startTimeField.value && endTimeField.value) {
                        const newDuration = this.calculateDurationFromTimes(
                            startTimeField.value,
                            endTimeField.value
                        );
                        if (newDuration === 60 || newDuration === 90) {
                            durationField.value = newDuration;
                        }
                    }
                };

                startTimeField.addEventListener("change", updateEndTime);
                durationField.addEventListener("change", updateEndTime);
                endTimeField.addEventListener("change", updateDuration);
            }
        });
    }

    pauseCourtGames(courtNumber) {
        const currentTime = this.getCurrentTime();

        this.reservations.forEach((reservation) => {
            if (reservation.courtNumber === courtNumber) {
                if (
                    currentTime >= reservation.startTime &&
                    currentTime <= reservation.endTime
                ) {
                    reservation.pauseStart = currentTime;
                }
            }
        });
    }

    resumeCourtGames(courtNumber) {
        const currentTime = this.getCurrentTime();

        this.reservations.forEach((reservation) => {
            if (
                reservation.courtNumber === courtNumber &&
                reservation.pauseStart
            ) {
                const pauseDuration = this.calculateTimeDifference(
                    reservation.pauseStart,
                    currentTime
                );
                reservation.pausedTime =
                    (reservation.pausedTime || 0) + pauseDuration;
                reservation.pauseStart = null;

                const newEndTime = this.addMinutesToTime(
                    reservation.startTime,
                    reservation.duration + reservation.pausedTime
                );
                reservation.endTime = newEndTime;
            }
        });

        this.recalculateSubsequentGames(courtNumber);
        this.renderReservations();
    }

    calculateTimeDifference(startTime, endTime) {
        const [startHours, startMinutes] = startTime.split(":").map(Number);
        const [endHours, endMinutes] = endTime.split(":").map(Number);

        const startTotalMinutes = startHours * 60 + startMinutes;
        const endTotalMinutes = endHours * 60 + endMinutes;

        return endTotalMinutes - startTotalMinutes;
    }

    addMinutesToTime(time, minutes) {
        const [hours, mins] = time.split(":").map(Number);
        const totalMinutes = hours * 60 + mins + minutes;

        const newHours = Math.floor(totalMinutes / 60) % 24;
        const newMins = totalMinutes % 60;

        return `${newHours.toString().padStart(2, "0")}:${newMins.toString().padStart(2, "0")}`;
    }

    calculateDurationFromTimes(startTime, endTime) {
        const [startHours, startMins] = startTime.split(":").map(Number);
        const [endHours, endMins] = endTime.split(":").map(Number);

        const startMinutes = startHours * 60 + startMins;
        const endMinutes = endHours * 60 + endMins;

        let duration = endMinutes - startMinutes;

        if (duration < 0) {
            duration += 24 * 60;
        }

        return duration;
    }

    recalculateSubsequentGames(courtNumber) {
        const courtReservations = this.reservations
            .filter((r) => r.courtNumber === courtNumber)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

        for (let i = 1; i < courtReservations.length; i++) {
            const prevReservation = courtReservations[i - 1];
            const currentReservation = courtReservations[i];

            if (prevReservation.endTime > currentReservation.startTime) {
                currentReservation.startTime = prevReservation.endTime;
                currentReservation.endTime = this.addMinutesToTime(
                    currentReservation.startTime,
                    currentReservation.duration +
                        (currentReservation.pausedTime || 0)
                );
            }
        }
    }

    resetDay() {
        if (this.reservations.length > 0 && !this.getExcelDownloadStatus()) {
            alert(
                '❌ ATENÇÃO: Você deve baixar o Relatório Excel antes de iniciar um novo dia para garantir que os dados sejam preservados!\n\nClique no botão "Relatório Excel" no cabeçalho e baixe o arquivo antes de continuar.'
            );
            return;
        }

        if (
            !confirm(
                "Tem certeza que deseja iniciar um novo dia? Todos os dados atuais serão perdidos."
            )
        ) {
            return;
        }

        localStorage.removeItem(`tennis_app_${this.currentDate}`);
        localStorage.removeItem(`tennis_excel_${this.currentDate}`);
        location.reload();
    }

    generateExcelReport() {
        try {
            if (!this.reservations || this.reservations.length === 0) {
                alert(
                    "Não há reservas para exportar. Faça algumas reservas primeiro."
                );
                return;
            }

            const wb = XLSX.utils.book_new();
            this.generateReservasDoDialSheet(wb);
            this.generateListaJogadoresSheet(wb);
            this.generateInformacoesAcumuladasSheet(wb);

            const fileName = `Relatorio_Tennis_${this.currentDate.replace(/\//g, "-")}.xlsx`;
            XLSX.writeFile(wb, fileName);

            this.markExcelAsDownloaded();
            alert(
                "✅ Relatório Excel baixado com sucesso! Agora você pode iniciar um novo dia com segurança."
            );
        } catch (error) {
            console.error("Erro detalhado ao gerar relatório:", error);
            alert(`Erro ao gerar relatório: ${error.message}`);
        }
    }

    generateReservasDoDialSheet(wb) {
        const sheetData = [];

        sheetData.push(["RELATORIO DE RESERVAS DO DIA"]);
        sheetData.push([""]);
        sheetData.push(["Data", this.currentDate || "N/A"]);
        sheetData.push(["Operador", this.operator || "N/A"]);
        sheetData.push([""]);

        sheetData.push([
            "Quadra",
            "Jogador 1",
            "Jogador 2",
            "Jogador 3",
            "Jogador 4",
            "Horario Chegada",
            "Horario Inicio",
            "Duracao",
            "Horario Fim",
            "Tempo Espera",
            "Tipo Jogo",
            "Observacoes"
        ]);

        const reservationsOrdered = [...this.reservations].sort(
            (a, b) => a.courtNumber - b.courtNumber
        );

        reservationsOrdered.forEach((reservation) => {
            let player1 = "";
            let player2 = "";
            let player3 = "";
            let player4 = "";

            if (reservation.players && Array.isArray(reservation.players)) {
                player1 = reservation.players[0] || "";
                player2 = reservation.players[1] || "";
                player3 = reservation.players[2] || "";
                player4 = reservation.players[3] || "";
            } else {
                player1 = reservation.player1 || "";
                player2 = reservation.player2 || "";
                player3 = reservation.player3 || "";
                player4 = reservation.player4 || "";
            }

            const horarioInicio = reservation.startTime || "";
            const horarioFim = reservation.endTime || "";

            let horarioChegada = "";
            let tempoEspera = 0;

            if (reservation.createdAt && reservation.startTime) {
                try {
                    const chegadaReal = new Date(reservation.createdAt);
                    const inicioJogo = this.parseTimeToDate(
                        reservation.startTime
                    );

                    if (
                        !isNaN(chegadaReal.getTime()) &&
                        !isNaN(inicioJogo.getTime())
                    ) {
                        horarioChegada = chegadaReal.toLocaleTimeString(
                            "pt-BR",
                            { hour: "2-digit", minute: "2-digit" }
                        );

                        if (!reservation.noWait) {
                            tempoEspera = Math.round(
                                (inicioJogo - chegadaReal) / (1000 * 60)
                            );
                            tempoEspera = Math.max(0, tempoEspera);
                        }
                    } else {
                        horarioChegada = horarioInicio;
                    }
                } catch (error) {
                    console.error("Erro ao calcular chegada:", error);
                    horarioChegada = horarioInicio;
                }
            } else {
                horarioChegada = horarioInicio;
            }

            const tipoJogo = player3 || player4 ? "Dupla" : "Simples";

            sheetData.push([
                reservation.courtNumber.toString(),
                player1,
                player2,
                player3,
                player4,
                horarioChegada,
                horarioInicio,
                reservation.duration.toString(),
                horarioFim,
                tempoEspera.toString(),
                tipoJogo,
                reservation.notes || ""
            ]);
        });

        sheetData.push([]);

        const stats = this.calculateDailyStats();

        sheetData.push([""]);
        sheetData.push(["RESUMO DO DIA"]);
        sheetData.push([""]);
        sheetData.push(["Total de Jogadores", stats.totalPlayers.toString()]);
        sheetData.push(["Jogos de Simples", stats.simplesGames.toString()]);
        sheetData.push(["Jogos de Dupla", stats.duplaGames.toString()]);
        sheetData.push([
            "Jogadores que Esperaram",
            stats.playersWithWait.toString()
        ]);
        sheetData.push([
            "Jogadores sem Espera",
            stats.playersNoWait.toString()
        ]);
        sheetData.push([
            "Tempo Medio de Espera (todos)",
            stats.averageWaitAll.toString() + " min"
        ]);
        sheetData.push([
            "Tempo Medio de Espera (so com espera)",
            stats.averageWaitOnly.toString() + " min"
        ]);

        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        XLSX.utils.book_append_sheet(wb, ws, "Reservas do Dia");
    }

    generateListaJogadoresSheet(wb) {
        const sheetData = [];
        const playersList = [];

        sheetData.push(["LISTA DOS JOGADORES"]);
        sheetData.push([""]);
        sheetData.push(["Data", this.currentDate || "N/A"]);
        sheetData.push(["Operador", this.operator || "N/A"]);
        sheetData.push([""]);
        sheetData.push(["Nome do Jogador", "Data", "Tipo de Dia"]);

        this.reservations.forEach((reservation) => {
            if (reservation.players && Array.isArray(reservation.players)) {
                reservation.players.forEach((player) => {
                    if (player && player.trim()) {
                        playersList.push(player.trim());
                    }
                });
            }
        });

        const tipoDia = this.getTipoDia();

        playersList.sort((a, b) =>
            a.toLowerCase().localeCompare(b.toLowerCase())
        );

        playersList.forEach((player) => {
            sheetData.push([player, this.currentDate, tipoDia]);
        });

        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        XLSX.utils.book_append_sheet(wb, ws, "Lista de Jogadores");
    }

    generateInformacoesAcumuladasSheet(wb) {
        const sheetData = [];

        sheetData.push(["INFORMACOES ACUMULADAS"]);
        sheetData.push([""]);

        sheetData.push([
            "Ano",
            "Mes",
            "Dia do Mes",
            "Dia da Semana",
            "Total de Jogadores",
            "Tempo Medio de Espera (todos)",
            "Jogadores que Esperaram",
            "Tempo Medio de Espera (so quem esperou)",
            "Jogadores que Nao Esperaram",
            "Jogos de Simples",
            "Jogos de Dupla",
            "Chuva"
        ]);

        const dadosHistoricos = this.loadHistoricalData();

        dadosHistoricos.forEach((registro) => {
            sheetData.push([
                registro.ano,
                registro.mes,
                registro.diaDoMes,
                registro.diaDaSemana,
                registro.totalJogadores,
                registro.tempoMedioEsperaTodos + " min",
                registro.jogadoresQueEsperaram,
                registro.tempoMedioEsperaSoQuemEsperou + " min",
                registro.jogadoresQueNaoEsperaram,
                registro.jogosSimples,
                registro.jogosDupla,
                registro.chuva
            ]);
        });

        const dadosHoje = this.calculateTodaysAccumulatedData();

        sheetData.push([
            dadosHoje.ano,
            dadosHoje.mes,
            dadosHoje.diaDoMes,
            dadosHoje.diaDaSemana,
            dadosHoje.totalJogadores,
            dadosHoje.tempoMedioEsperaTodos + " min",
            dadosHoje.jogadoresQueEsperaram,
            dadosHoje.tempoMedioEsperaSoQuemEsperou + " min",
            dadosHoje.jogadoresQueNaoEsperaram,
            dadosHoje.jogosSimples,
            dadosHoje.jogosDupla,
            dadosHoje.chuva
        ]);

        this.saveToHistoricalData(dadosHoje);

        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        XLSX.utils.book_append_sheet(wb, ws, "Informacoes Acumuladas");
    }

    loadHistoricalData() {
        try {
            const historicalData = localStorage.getItem(
                "tennis_historical_data"
            );
            return historicalData ? JSON.parse(historicalData) : [];
        } catch (error) {
            console.error("Erro ao carregar dados históricos:", error);
            return [];
        }
    }

    saveToHistoricalData(todaysData) {
        try {
            const historicalData = this.loadHistoricalData();

            const existingIndex = historicalData.findIndex(
                (record) =>
                    record.ano === todaysData.ano &&
                    record.mes === todaysData.mes &&
                    record.diaDoMes === todaysData.diaDoMes
            );

            if (existingIndex >= 0) {
                historicalData[existingIndex] = todaysData;
            } else {
                historicalData.push(todaysData);
            }

            localStorage.setItem(
                "tennis_historical_data",
                JSON.stringify(historicalData)
            );
        } catch (error) {
            console.error("Erro ao salvar dados históricos:", error);
        }
    }

    calculateTodaysAccumulatedData() {
        const today = new Date();
        const stats = this.calculateDailyStats();
        const houveChuva = this.checkIfRainOccurred();

        return {
            ano: today.getFullYear(),
            mes: today.getMonth() + 1,
            diaDoMes: today.getDate(),
            diaDaSemana: this.getDiaDaSemanaCompleto(today.getDay()),
            totalJogadores: stats.totalPlayers,
            tempoMedioEsperaTodos: stats.averageWaitAll,
            jogadoresQueEsperaram: stats.playersWithWait,
            tempoMedioEsperaSoQuemEsperou: stats.averageWaitOnly,
            jogadoresQueNaoEsperaram: stats.playersNoWait,
            jogosSimples: stats.simplesGames,
            jogosDupla: stats.duplaGames,
            chuva: houveChuva ? "Sim" : "Nao"
        };
    }

    getDiaDaSemanaCompleto(dayOfWeek) {
        const dias = [
            "Domingo",
            "Segunda",
            "Terca",
            "Quarta",
            "Quinta",
            "Sexta",
            "Sabado"
        ];
        return dias[dayOfWeek];
    }

    checkIfRainOccurred() {
        return this.reservations.some(
            (reservation) => reservation.pausedTime > 0
        );
    }

    getTipoDia() {
        const today = new Date();
        const dayOfWeek = today.getDay();

        if (dayOfWeek === 0 || dayOfWeek === 6) {
            return "Final de Semana";
        } else {
            return "Dia de Semana";
        }
    }

    parseTimeToDate(timeString) {
        const today = new Date();
        const [hours, minutes] = timeString.split(":").map(Number);

        if (isNaN(hours) || isNaN(minutes)) {
            return new Date();
        }

        return new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate(),
            hours,
            minutes
        );
    }

    calculateDailyStats() {
        let totalPlayers = 0;
        let simplesGames = 0;
        let duplaGames = 0;
        let playersWithWait = 0;
        let playersNoWait = 0;
        let totalWaitTime = 0;
        let totalWaitTimeOnlyWithWait = 0;
        let playersWithWaitCount = 0;

        this.reservations.forEach((reservation) => {
            let playersInGame = 0;

            if (reservation.players && Array.isArray(reservation.players)) {
                playersInGame = reservation.players.filter(
                    (player) => player && player.trim()
                ).length;
            } else {
                if (reservation.player1) playersInGame++;
                if (reservation.player2) playersInGame++;
                if (reservation.player3) playersInGame++;
                if (reservation.player4) playersInGame++;
            }

            totalPlayers += playersInGame;

            let isDupla = false;
            if (reservation.players && Array.isArray(reservation.players)) {
                isDupla =
                    reservation.players.filter(
                        (player) => player && player.trim()
                    ).length > 2;
            } else {
                isDupla = Boolean(reservation.player3 || reservation.player4);
            }

            if (isDupla) {
                duplaGames++;
            } else {
                simplesGames++;
            }

            let tempoEspera = 0;
            if (
                reservation.createdAt &&
                reservation.startTime &&
                !reservation.noWait
            ) {
                try {
                    const chegadaReal = new Date(reservation.createdAt);
                    const inicioJogo = this.parseTimeToDate(
                        reservation.startTime
                    );

                    if (
                        !isNaN(chegadaReal.getTime()) &&
                        !isNaN(inicioJogo.getTime())
                    ) {
                        tempoEspera = Math.round(
                            (inicioJogo - chegadaReal) / (1000 * 60)
                        );
                        tempoEspera = Math.max(0, tempoEspera);
                    }
                } catch (error) {
                    console.error("Erro ao calcular tempo de espera:", error);
                }
            }

            totalWaitTime += tempoEspera;

            if (tempoEspera > 0) {
                playersWithWait += playersInGame;
                totalWaitTimeOnlyWithWait += tempoEspera;
                playersWithWaitCount++;
            } else {
                playersNoWait += playersInGame;
            }
        });

        return {
            totalPlayers,
            simplesGames,
            duplaGames,
            playersWithWait,
            playersNoWait,
            averageWaitAll:
                this.reservations.length > 0
                    ? Math.round(totalWaitTime / this.reservations.length)
                    : 0,
            averageWaitOnly:
                playersWithWaitCount > 0
                    ? Math.round(
                          totalWaitTimeOnlyWithWait / playersWithWaitCount
                      )
                    : 0
        };
    }
}

function closeCourtStatusModal() {
    document.getElementById("courtStatusModal").classList.remove("show");
    if (window.app) {
        window.app.selectedCourt = null;
    }
}

function closeRainResumeModal() {
    document.getElementById("rainResumeModal").classList.remove("show");
    if (window.app) {
        window.app.selectedCourt = null;
    }
}

function endMaintenance() {
    if (window.app && window.app.selectedCourt) {
        window.app.resetCourtToAuto(window.app.selectedCourt);
        closeCourtStatusModal();
    }
}

function showNoWaitInfo() {
    document.getElementById("noWaitInfoModal").classList.add("show");
}

function closeNoWaitInfoModal() {
    document.getElementById("noWaitInfoModal").classList.remove("show");
}

document.addEventListener("DOMContentLoaded", function () {
    window.app = new TennisCourtApp();
});

window.addEventListener("click", (e) => {
    const courtStatusModal = document.getElementById("courtStatusModal");
    const rainResumeModal = document.getElementById("rainResumeModal");
    const noWaitInfoModal = document.getElementById("noWaitInfoModal");

    if (e.target === courtStatusModal) {
        closeCourtStatusModal();
    }

    if (e.target === rainResumeModal) {
        closeRainResumeModal();
    }

    if (e.target === noWaitInfoModal) {
        closeNoWaitInfoModal();
    }
});

document.addEventListener("keydown", (e) => {
    if (
        e.key === "Enter" &&
        e.target.tagName !== "TEXTAREA" &&
        e.target.type !== "submit"
    ) {
        e.preventDefault();
    }
});

(function setupDebugTools() {
    function safeJSON(key) {
        try {
            return JSON.parse(localStorage.getItem(key) || "null");
        } catch {
            return { __parseError: true, raw: localStorage.getItem(key) };
        }
    }

    function exportDebug() {
        const state = {
            timestamp: new Date().toISOString(),
            appVersion: window.APP_VERSION || null,
            userAgent: navigator.userAgent,
            currentDate: localStorage.getItem("currentDate"),
            operator: localStorage.getItem("operator"),
            courts: safeJSON("courts"),
            reservations: safeJSON("reservations"),
            settings: safeJSON("settings"),
            allLocalStorage: { ...localStorage }
        };
        const blob = new Blob([JSON.stringify(state, null, 2)], {
            type: "application/json"
        });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `debug-tenis-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        alert("Arquivo de diagnóstico baixado. Me envie aqui no chat.");
    }

    window.addEventListener("error", (e) => {
        console.error("[APP_ERROR]", e.message, e.filename, e.lineno, e.colno);
    });
    window.addEventListener("unhandledrejection", (e) => {
        console.error("[APP_PROMISE_REJECTION]", e.reason);
    });

    document
        .getElementById("debugExport")
        ?.addEventListener("click", exportDebug);

    document.addEventListener("keydown", (ev) => {
        if (ev.ctrlKey && ev.shiftKey && ev.key.toLowerCase() === "d") {
            exportDebug();
        }
    });
})();
