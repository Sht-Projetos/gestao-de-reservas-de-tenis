class TennisCourtApp {
    constructor() {
        this.currentDate = new Date().toLocaleDateString("pt-BR");
        this.operator = "";
        this.courtCount = 0;
        this.courts = [];
        this.reservations = [];
        this.editingReservation = null;
        this.excelDownloaded = false; // Controle para verificar se Excel foi baixado

        this.init();
    }

    init() {
        this.bindEvents();
        this.checkDailySetup();
        this.startAutoStatusUpdate();
        this.checkDateChange();
    }
    
    checkDateChange() {
        // Check if date changed when app gains focus (detects new day)
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                const currentDate = new Date().toLocaleDateString("pt-BR");
                if (currentDate !== this.currentDate) {
                    console.log(`Data mudou de ${this.currentDate} para${currentDate}. Recarregando...`);
                    // Update current date immediately to prevent data being saved to wrong day
                    this.currentDate = currentDate;
                    // Date changed - reload the page to start fresh
                    window.location.reload();
                }
            }
        });

        // Also check every 30 seconds in case the app stays open overnight
        setInterval(() => {
            const currentDate = new Date().toLocaleDateString("pt-BR");
            if (currentDate !== this.currentDate) {
                console.log(`Data mudou de ${this.currentDate} para${currentDate}. Recarregando...`);
                // Update current date immediately to prevent data being saved to wrong day
                this.currentDate = currentDate;
                window.location.reload();
            }
        }, 30000); // Check every 30 seconds (same as status update)
    }

    startAutoStatusUpdate() {
        // Update court status every 30 seconds
        setInterval(() => {
            if (this.courts && this.courts.length > 0) {
                this.updateAllReservationStatuses();
                this.renderCourts();
                this.renderReservations();
            }
        }, 30000); // 30 seconds
    }

    bindEvents() {
        // Setup form
        document.getElementById("setupForm").addEventListener("submit", (e) => {
            e.preventDefault();
            this.handleDailySetup();
        });

        // Court count selection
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

        // Reservation form
        document
            .getElementById("reservationForm")
            .addEventListener("submit", (e) => {
                e.preventDefault();
                this.handleReservationSubmit();
            });


        // Cancel edit button
        document
            .getElementById("cancelEditBtn")
            .addEventListener("click", () => {
                this.cancelEdit();
            });

        // Reset day button
        document.getElementById("resetDayBtn").addEventListener("click", () => {
            this.resetDay();
        });

        // Rain resume button
        document
            .getElementById("resumeGameBtn")
            .addEventListener("click", () => {
                this.resumeFromRain();
            });

        // Generate report button
        document
            .getElementById("generateReportBtn")
            .addEventListener("click", () => {
                this.generateExcelReport();
            });

        // Court status modal events
        document.querySelectorAll(".status-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                this.changeCourtStatus(e.target.dataset.status);
            });
        });

        // Court card click events using event delegation
        document.getElementById("courtsGrid").addEventListener("click", (e) => {
            const courtCard = e.target.closest(".court-card");
            if (courtCard) {
                e.stopPropagation();
                const courtNumber = parseInt(courtCard.dataset.courtNumber);
                this.openCourtStatusModal(courtNumber);
            }
        });

        // No need for time validation since we calculate endTime from duration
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
        const data = localStorage.getItem(`tennis_app_${this.currentDate}`); return data ? JSON.parse(data) : null; }  getExcelDownloadStatus() { const status = localStorage.getItem(`tennis_excel_${this.currentDate}`);
        return status === "downloaded";
    }

    markExcelAsDownloaded() {
        localStorage.setItem(`tennis_excel_${this.currentDate}`, "downloaded"); this.excelDownloaded = true; }  saveTodayData() { const data = { date: this.currentDate, operator: this.operator, courtCount: this.courtCount, courts: this.courts, reservations: this.reservations, }; // Save to localStorage only (privacy-first approach) localStorage.setItem( `tennis_app_${this.currentDate}`,
            JSON.stringify(data),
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

        // Ensure all reservations have status before rendering
        this.updateAllReservationStatuses();

        this.renderCourts();
        this.populateCourtOptions();
        this.renderReservations();

        // Update current time display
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

        updateTime(); // Initial update
        setInterval(updateTime, 1000); // Update every second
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
            );
            if (!customCount || customCount < 1 || customCount > 20) {
                alert("Por favor, insira um número válido de quadras (1-20).");
                return;
            }
            this.courtCount = customCount;
        } else {
            this.courtCount = parseInt(courtCountSelect);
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
        this.excelDownloaded = this.getExcelDownloadStatus(); // Carregar status do Excel

        // Initialize pause fields and status for existing reservations
        this.reservations.forEach((reservation) => {
            if (reservation.pausedTime === undefined) {
                reservation.pausedTime = 0;
            }
            if (reservation.pauseStart === undefined) {
                reservation.pauseStart = null;
            }
            // Add status field to existing reservations that don't have it
            if (reservation.status === undefined) {
                const adjustedEndTime = this.getAdjustedEndTime(reservation);
                reservation.status = this.calculateReservationStatus(
                    reservation.startTime,
                    adjustedEndTime,
                );
            }
        });

        // Re-initialize courts if count doesn't match or courts are empty
        if (this.courts.length === 0 || this.courts.length !== this.courtCount) {
            this.initializeCourts();
        }
    }

    initializeCourts() {
        this.courts = [];
        for (let i = 1; i <= this.courtCount; i++) {
            this.courts.push({
                number: i,
                status: "free", // free, occupied, rain, maintenance
            });
        }
    }

    updateHeader() {
        document.getElementById("currentOperator").textContent = this.operator;
        document.getElementById("currentDate").textContent = this.currentDate;
    }

    updateCourtsStatus() {
        const currentTime = this.getCurrentTime(); // Current time in HH:MM format

        this.courts.forEach((court) => {
            // Only auto-update if court is not manually set to rain or maintenance
            if (
                !court.manualStatus ||
                (court.status !== "rain" && court.status !== "maintenance")
            ) {
                const courtStatus = this.calculateCourtStatus(
                    court.number,
                    currentTime,
                );
                console.log(
                    `Quadra ${court.number}: Status calculado:${courtStatus}, Status anterior: ${court.status}`, ); court.status = courtStatus; // Remove manual status flag when automatically updating delete court.manualStatus; } }); }  calculateCourtStatus(courtNumber, currentTime) { // Get all reservations for this court const courtReservations = this.reservations.filter( (r) => r.courtNumber === courtNumber, );  // If there are no reservations, court is free if (courtReservations.length === 0) { return "free"; }  // Update status for all reservations on this court courtReservations.forEach((reservation) => { const adjustedEndTime = this.getAdjustedEndTime(reservation); reservation.status = this.calculateReservationStatus( reservation.startTime, adjustedEndTime, ); });  // Sistema de fila: se há qualquer reserva (ativo, futuro, ou mesmo finalizado recente), // a quadra está ocupada pois não há espaço para novas reservas const hasActiveOrFutureReservations = courtReservations.some( (reservation) => { return ( reservation.status === "ativo" \vert{}\vert{} reservation.status === "futuro" ); }, );   if (hasActiveOrFutureReservations) { return "occupied"; // Court is occupied - queue system }  // All games are finished, court is free return "free"; }  getAdjustedEndTime(reservation) { // Calculate end time including any paused time if (reservation.pausedTime && reservation.pausedTime > 0) { return this.addMinutesToTime( reservation.endTime, reservation.pausedTime, ); } return reservation.endTime; }  renderCourts() { // Update court statuses based on reservations this.updateCourtsStatus();  const grid = document.getElementById("courtsGrid"); grid.innerHTML = "";  // Check if all courts are unavailable (occupied, rain, or maintenance) const availableCourts = this.courts.filter( (court) => court.status === "free", ); const allUnavailable = availableCourts.length === 0;  // If all courts are unavailable, calculate order of liberation let liberationOrder = []; if (allUnavailable) { liberationOrder = this.calculateLiberationOrder(); }  this.courts.forEach((court) => { const courtCard = document.createElement("div"); courtCard.className = `court-card ${court.status}`;
            courtCard.dataset.courtNumber = court.number;

            const statusInfo = this.getCourtStatusInfo(
                court,
                allUnavailable,
                liberationOrder,
            );

            courtCard.innerHTML = `
                <div class="court-number">Quadra ${court.number}</div>
                <div class="court-status">${statusInfo.label}</div>${statusInfo.subLabel ? `<div class="court-sub-status">${statusInfo.subLabel}</div>` : ""}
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

            case "occupied":
                const endTime = this.getCourtEndTime(court.number);
                let label = "Ocupada";
                let subLabel = endTime ? `Livre às ${endTime}` : null;

                if (allUnavailable) {
                    const orderIndex = liberationOrder.findIndex(
                        (item) => item.courtNumber === court.number,
                    );
                    if (orderIndex !== -1) {
                        const position = this.getOrdinalNumber(orderIndex + 1);
                        subLabel = `${position} -${endTime}`;
                    }
                }

                return { label, subLabel };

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

        // If court is in rain status, show simplified resume modal
        if (court && court.status === "rain") {
            document.getElementById("rainModalCourtNumber").textContent =
                courtNumber;
            document.getElementById("rainResumeModal").classList.add("show");
        } else {
            // Show status change modal
            document.getElementById("modalCourtNumber").textContent =
                courtNumber;
            document.getElementById("courtStatusModal").classList.add("show");

            // Update modal based on current status
            this.updateStatusModalOptions(court);
        }
    }

    updateStatusModalOptions(court) {
        const rainBtn = document.querySelector('[data-status="rain"]');
        const maintenanceBtn = document.querySelector(
            '[data-status="maintenance"]',
        );
        const endMaintenanceBtn = document.getElementById("endMaintenanceBtn");
        const modalStatusText = document.getElementById("modalStatusText");

        // Reset button states
        rainBtn.classList.remove("active");
        maintenanceBtn.classList.remove("active");

        // Show/hide buttons based on current status
        if (court.status === "maintenance") {
            // Court is in maintenance - show "End Maintenance" button and hide others
            rainBtn.style.display = "none";
            maintenanceBtn.style.display = "none";
            endMaintenanceBtn.style.display = "inline-block";
            modalStatusText.textContent =
                "Quadra em manutenção. Clique para finalizar:";
        } else {
            // Court is not in maintenance - show normal options
            rainBtn.style.display = "inline-block";
            maintenanceBtn.style.display = "inline-block";
            endMaintenanceBtn.style.display = "none";
            modalStatusText.textContent =
                "Selecione o novo status para a quadra:";

            // Highlight current status if it's manual
            if (court.status === "rain") {
                rainBtn.classList.add("active");
            }
        }
    }

    changeCourtStatus(newStatus) {
        if (this.selectedCourt) {
            const court = this.courts.find(
                (c) => c.number === this.selectedCourt,
            );
            if (court) {
                const oldStatus = court.status;

                // Handle rain pause/resume logic
                if (oldStatus !== "rain" && newStatus === "rain") {
                    this.pauseCourtGames(this.selectedCourt);
                } else if (oldStatus === "rain" && newStatus !== "rain") {
                    this.resumeCourtGames(this.selectedCourt);
                }

                // Set manual status
                court.status = newStatus;
                court.manualStatus = true; // Mark as manually set

                this.renderCourts();
                this.renderReservations(); // Update reservations list after time changes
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

    // Method to reset court to automatic status
    resetCourtToAuto(courtNumber) {
        const court = this.courts.find((c) => c.number === courtNumber);
        if (court) {
            delete court.manualStatus; // Remove manual flag

            // If it was in rain status, resume games first
            if (court.status === "rain") {
                this.resumeCourtGames(courtNumber);
            }

            // Will be automatically calculated in next render
            this.renderCourts();
            this.saveTodayData();
        }
    }

    resumeFromRain() {
        if (this.selectedCourt) {
            const court = this.courts.find(
                (c) => c.number === this.selectedCourt,
            );
            if (court && court.status === "rain") {
                // Determine new status based on whether court has active reservations
                const hasActiveReservations = this.reservations.some(
                    (r) => r.courtNumber === this.selectedCourt,
                );
                const newStatus = hasActiveReservations ? "occupied" : "free";

                // Use the existing changeCourtStatus logic which already handles rain resume
                const oldStatus = court.status;
                court.status = newStatus;

                // Handle rain resume logic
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
            option.textContent = `Quadra ${court.number}`; if (court.status !== "free") { const statusLabel = this.getSimpleStatusLabel(court.status); option.textContent += ` (${statusLabel})`;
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

        return endDate.toTimeString().slice(0, 5); // Keep this one as it's formatting an end time, not current time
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
        this.renderCourts(); // Update court status after reservation change
        this.saveTodayData();
    }

    getFormData() {
        const startTime = document.getElementById("startTime").value;
        const duration = parseInt(document.getElementById("duration").value);
        const endTime = this.calculateEndTime(startTime, duration);

        // Get player names and filter out empty ones
        const players = [
            document.getElementById("player1").value.trim(),
            document.getElementById("player2").value.trim(),
            document.getElementById("player3").value.trim(),
            document.getElementById("player4").value.trim(),
        ].filter((name) => name !== "");

        return {
            players: players,
            courtNumber: parseInt(document.getElementById("courtNumber").value),
            startTime: startTime,
            endTime: endTime,
            duration: duration,
            noWait: document.getElementById("noWait").checked,
        };
    }

    validateReservation(data) {
        // Check if exactly 2 or 4 players are provided
        if (data.players.length !== 2 && data.players.length !== 4) {
            alert(
                "É obrigatório informar exatamente 2 jogadores (simples) ou 4 jogadores (dupla).",
            );
            return false;
        }

        // Validate each player name (must have at least name and surname)
        for (let i = 0; i < data.players.length; i++) {
            const playerName = data.players[i].trim();
            const nameParts = playerName
                .split(" ")
                .filter((part) => part.length > 0);

            if (nameParts.length < 2) {
                alert(
                    `Por favor, informe nome e sobrenome completos para o Jogador ${i + 1}.`,
                );
                return false;
            }
        }

        // Check for duplicate players within the same reservation using similarity
        for (let i = 0; i < data.players.length; i++) {
            for (let j = i + 1; j < data.players.length; j++) {
                if (this.playerNamesSimilar(data.players[i], data.players[j])) {
                    alert(
                        `Não é possível incluir jogadores similares ("${data.players[i]}" e "${data.players[j]}") na mesma reserva.`,
                    );
                    return false;
                }
            }
        }

        // Check if any player is already in an active or future reservation using similarity
        for (const playerName of data.players) {
            const conflictingReservation = this.reservations.find((reservation) => {
                // Skip the reservation being edited
                if (
                    this.editingReservation &&
                    reservation.id === this.editingReservation
                ) {
                    return false;
                }

                // Calculate current status for the existing reservation
                const adjustedEndTime = this.getAdjustedEndTime(reservation);
                const reservationStatus = this.calculateReservationStatus(
                    reservation.startTime,
                    adjustedEndTime,
                );

                // Check if this reservation has active or future status
                if (reservationStatus !== "ativo" && reservationStatus !== "futuro") {
                    return false;
                }

                // Check if the player is similar to any player in this reservation
                return reservation.players.some((existingPlayer) =>
                    this.playerNamesSimilar(existingPlayer, playerName)
                );
            });

            if (conflictingReservation) {
                const statusText = conflictingReservation.status === "ativo" ? "jogo ativo" : "reserva futura";
                alert(
                    `O jogador "${playerName}" já possui um ${statusText} na Quadra${conflictingReservation.courtNumber} das ${conflictingReservation.startTime} às ${this.getAdjustedEndTime(conflictingReservation)}.`
                );
                return false;
            }
        }

        // Check if selected court is under maintenance
        const selectedCourt = this.courts.find(
            (court) => court.number === data.courtNumber,
        );
        if (selectedCourt && selectedCourt.status === "maintenance") {
            alert(
                "Não é possível fazer reservas em quadras em manutenção. Por favor, selecione outra quadra.",
            );
            return false;
        }

        // Player validation removed - players can now make multiple reservations per day

        // Check if court is available for the time slot - block active and future games
        const conflictingReservation = this.reservations.find((reservation) => {
            // Skip the reservation being edited
            if (
                this.editingReservation &&
                reservation.id === this.editingReservation
            ) {
                return false;
            }

            // Calculate current status for the existing reservation
            const adjustedEndTime = this.getAdjustedEndTime(reservation);
            const reservationStatus = this.calculateReservationStatus(
                reservation.startTime,
                adjustedEndTime,
            );


            // Block if the existing reservation is active or future (not finished)
            return (
                reservation.courtNumber === data.courtNumber &&
                (reservationStatus === "ativo" || reservationStatus === "futuro") &&
                this.timesOverlap(
                    data.startTime,
                    data.endTime,
                    reservation.startTime,
                    adjustedEndTime,
                )
            );
        });

        if (conflictingReservation) {
            const statusText = conflictingReservation.status === "ativo" ? "jogo ativo" : "reserva futura";
            alert(
                `Conflito de horário! A quadra ${data.courtNumber} já possui um ${statusText} das${conflictingReservation.startTime} às ${this.getAdjustedEndTime(conflictingReservation)}.`, ); return false; }  return true; }  getCourtEndTime(courtNumber) { // Find all reservations for this court and return the latest end time const courtReservations = this.reservations.filter( (r) => r.courtNumber === courtNumber, ); if (courtReservations.length === 0) { return null; }  // Find the reservation that ends latest const latestReservation = courtReservations.reduce( (latest, current) => { return current.endTime > latest.endTime ? current : latest; }, );  return latestReservation.endTime; }  calculateLiberationOrder() { // Get all occupied courts with their latest end times (excluding maintenance courts) const occupiedCourts = this.courts .filter((court) => court.status === "occupied") .map((court) => { const endTime = this.getCourtEndTime(court.number); return { courtNumber: court.number, endTime: endTime \vert{}\vert{} "23:59", }; }) .sort((a, b) => a.endTime.localeCompare(b.endTime));  return occupiedCourts; }  getOrdinalNumber(num) { const ordinals = [ "1º", "2º", "3º", "4º", "5º", "6º", "7º", "8º", "9º", "10º", ]; return ordinals[num - 1] \vert{}\vert{} `${num}º`;
    }

    normalizePlayerName(name) {
        // Normalize player name for comparison
        return name
            .trim()
            .toLowerCase()
            .replace(/\s+/g, " ")
            // Remove accents and diacritics
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            // Replace common character variations
            .replace(/[ç]/g, "c")
            .replace(/[ñ]/g, "n");
    }

    // Check if two player names are similar (allowing for minor differences)
    playerNamesSimilar(name1, name2) {
        const normalized1 = this.normalizePlayerName(name1);
        const normalized2 = this.normalizePlayerName(name2);

        // Exact match after normalization
        if (normalized1 === normalized2) {
            return true;
        }

        // Split names into parts for comparison
        const parts1 = normalized1.split(" ");
        const parts2 = normalized2.split(" ");

        // If different number of name parts, not similar
        if (parts1.length !== parts2.length) {
            return false;
        }

        // Check each name part for similarity
        for (let i = 0; i < parts1.length; i++) {
            if (!this.stringSimilar(parts1[i], parts2[i])) {
                return false;
            }
        }

        return true;
    }

    // Check if two strings are similar (allowing for 1 character difference)
    stringSimilar(str1, str2) {
        // Exact match
        if (str1 === str2) {
            return true;
        }

        // Must be similar length (difference of at most 1)
        if (Math.abs(str1.length - str2.length) > 1) {
            return false;
        }

        // Calculate Levenshtein distance (edit distance)
        const distance = this.levenshteinDistance(str1, str2);

        // Allow up to 1 character difference
        return distance <= 1;
    }

    // Calculate Levenshtein distance between two strings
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
                        matrix[i - 1][j - 1] + 1, // substitution
                        matrix[i][j - 1] + 1,     // insertion
                        matrix[i - 1][j] + 1      // deletion
                    );
                }
            }
        }

        return matrix[str2.length][str1.length];
    }

    // Centralized helper to get current time in HH:MM format
    getCurrentTime() {
        return new Date().toTimeString().slice(0, 5);
    }

    // Force immediate update of a specific court's status
    forceUpdateCourtStatus(courtNumber) {
        const court = this.courts.find(c => c.number === courtNumber);
        if (court) {
            // Only update if not manually set to rain or maintenance
            if (court.status !== 'rain' && court.status !== 'maintenance') {
                const newStatus = this.calculateCourtStatus(courtNumber, this.getCurrentTime());
                court.status = newStatus;
                // Force re-render of courts immediately
                this.renderCourts();
            }
        }
    }

    timesOverlap(start1, end1, start2, end2) {
        return start1 < end2 && start2 < end1;
    }

    calculateReservationStatus(startTime, endTime) {
        const currentTime = this.getCurrentTime(); // Current time in HH:MM format

        if (currentTime < startTime) {
            return "futuro"; // Reservation hasn't started yet
        } else if (currentTime >= startTime && currentTime < endTime) {
            return "ativo"; // Currently active game
        } else {
            return "finalizado"; // Game has ended
        }
    }

    updateAllReservationStatuses() {
        // Update status for all reservations based on current time
        this.reservations.forEach((reservation) => {
            const adjustedEndTime = this.getAdjustedEndTime(reservation);
            reservation.status = this.calculateReservationStatus(
                reservation.startTime,
                adjustedEndTime,
            );
        });
    }

    createReservation(data) {
        const reservation = {
            id: Date.now(),
            ...data,
            createdAt: new Date().toISOString(),
            pausedTime: 0, // Total minutes paused
            pauseStart: null, // When current pause started
            status: this.calculateReservationStatus(
                data.startTime,
                data.endTime,
            ),
        };

        this.reservations.push(reservation);

        // Force immediate recalculation of court status for this specific court
        this.forceUpdateCourtStatus(data.courtNumber);
    }

    updateReservation(data) {
        const index = this.reservations.findIndex(
            (r) => r.id === this.editingReservation,
        );
        if (index !== -1) {
            this.reservations[index] = {
                ...this.reservations[index],
                ...data,
                status: this.calculateReservationStatus(
                    data.startTime,
                    data.endTime,
                ),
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
        // Populate player fields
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
            '#reservationForm button[type="submit"]',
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
        // Hide view mode and show edit mode
        document.getElementById(`view-${id}`).style.display = "none"; document.getElementById(`edit-${id}`).style.display = "block";
    }

    cancelInlineEdit(id) {
        // Show view mode and hide edit mode
        document.getElementById(`view-${id}`).style.display = "flex"; document.getElementById(`edit-${id}`).style.display = "none";
        this.editingReservation = null;
    }

    saveInlineEdit(id) {
        const reservation = this.reservations.find((r) => r.id === id);
        if (!reservation) return;

        // Get values from inline edit form
        const players = [
            document.getElementById(`edit-player1-${id}`).value.trim(), document.getElementById(`edit-player2-${id}`).value.trim(),
            document.getElementById(`edit-player3-${id}`).value.trim(), document.getElementById(`edit-player4-${id}`).value.trim(),
        ].filter((name) => name !== "");

        const startTime = document.getElementById(`edit-startTime-${id}`).value; const endTime = document.getElementById(`edit-endTime-${id}`).value;
        const duration = parseInt(
            document.getElementById(`edit-duration-${id}`).value, ); const courtNumber = parseInt( document.getElementById(`edit-courtNumber-${id}`).value,
        );

        // Validate that start time is before end time
        if (startTime && endTime) {
            const [startHours, startMins] = startTime.split(":").map(Number);
            const [endHours, endMins] = endTime.split(":").map(Number);

            const startMinutes = startHours * 60 + startMins;
            const endMinutes = endHours * 60 + endMins;

            if (startMinutes >= endMinutes) {
                alert("O horário de entrada deve ser menor que o horário de saída.");
                return;
            }
        }

        // Calculate new duration based on manual end time if it was changed
        let finalEndTime = endTime;
        let finalDuration = duration;

        // If end time was manually changed, calculate duration from times
        const calculatedEndTime = this.calculateEndTime(startTime, duration);
        if (endTime !== calculatedEndTime) {
            // User manually changed end time, calculate new duration
            finalDuration = this.calculateDurationFromTimes(startTime, endTime);
            finalEndTime = endTime;
        } else {
            // User didn't change end time manually, use calculated end time
            finalEndTime = calculatedEndTime;
        }

        const updatedData = {
            players: players,
            courtNumber: courtNumber,
            startTime: startTime,
            endTime: finalEndTime,
            duration: finalDuration,
        };

        // Validate the updated data
        this.editingReservation = id;
        if (!this.validateReservation(updatedData)) {
            this.editingReservation = null;
            return;
        }

        // Update the reservation
        Object.assign(reservation, updatedData);
        this.editingReservation = null;

        // Re-render everything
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
        this.renderCourts(); // Update court status after deletion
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

        // Group reservations by court number
        const reservationsByCourt = {};
        this.reservations.forEach((reservation) => {
            if (!reservationsByCourt[reservation.courtNumber]) {
                reservationsByCourt[reservation.courtNumber] = [];
            }
            reservationsByCourt[reservation.courtNumber].push(reservation);
        });

        // Sort court numbers
        const sortedCourtNumbers = Object.keys(reservationsByCourt)
            .map(Number)
            .sort((a, b) => a - b);

        let html = "";

        sortedCourtNumbers.forEach((courtNumber) => {
            const courtReservations = reservationsByCourt[courtNumber];

            // Sort reservations within court by start time
            courtReservations.sort((a, b) =>
                a.startTime.localeCompare(b.startTime),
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

                // Format arrival time from createdAt
                const arrivalTime = reservation.createdAt
                    ? new Date(reservation.createdAt).toLocaleTimeString(
                          "pt-BR",
                          {
                              hour: "2-digit",
                              minute: "2-digit",
                          },
                      )
                    : "N/A";

                // Show pause status if game is currently paused
                const isPaused = reservation.pauseStart !== null;
                const pauseIndicator = isPaused
                    ? '<span class="pause-indicator">⏸️ PAUSADO</span>'
                    : "";
                const totalPausedTime = reservation.pausedTime || 0;
                const pauseInfo =
                    totalPausedTime > 0
                        ? `<span class="pause-time">Pausado: ${totalPausedTime}min</span>`
                        : "";

                // Calculate and display status
                let statusDisplay = "";
                try {
                    const adjustedEndTime =
                        this.getAdjustedEndTime(reservation);
                    const status = this.calculateReservationStatus(
                        reservation.startTime,
                        adjustedEndTime,
                    );
                    console.log(
                        `Reserva ${reservation.id}:${reservation.startTime}-${adjustedEndTime}, Status:${status}`,
                    );
                    const statusText =
                        {
                            futuro: "futuro",
                            ativo: "ativo",
                            finalizado: "finalizado",
                        }[status] || status;
                    statusDisplay = `<span class="reservation-status status-${status}">${statusText}</span>`;
                } catch (error) {
                    console.error(
                        "Erro ao calcular status da reserva:",
                        error,
                        reservation,
                    );
                    statusDisplay =
                        '<span class="reservation-status status-erro">erro</span>';
                }

                html += `
                    <div class="game-item ${isPaused ? "paused" : ""}" id="game-${reservation.id}">
                        <div class="game-view" id="view-${reservation.id}">
                            <div class="game-info">
                                <div class="game-time">${reservation.startTime} - ${reservation.endTime}${pauseIndicator}</div>
                                <div class="game-players">${playersText}</div>
                                <div class="game-details">
                                    <span class="game-type">${gameType}</span>
                                    <span class="game-duration">${reservation.duration || 60}min</span>
                                    <span class="arrival-time">Chegada: ${arrivalTime}</span>
                                    ${pauseInfo}${statusDisplay}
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
                                            `,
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
                                <script>
                                    // Sync time fields during edit
                                    (function() {
                                        const startTimeField = document.getElementById('edit-startTime-${reservation.id}');
                                        const endTimeField = document.getElementById('edit-endTime-${reservation.id}');
                                        const durationField = document.getElementById('edit-duration-${reservation.id}');

                                        // Update end time when start time or duration changes
                                        const updateEndTime = () => {
                                            if (startTimeField.value && durationField.value) {
                                                const newEndTime = app.addMinutesToTime(startTimeField.value, parseInt(durationField.value));
                                                endTimeField.value = newEndTime;
                                            }
                                        };

                                        // Update duration when end time changes manually
                                        const updateDuration = () => {
                                            if (startTimeField.value && endTimeField.value) {
                                                const newDuration = app.calculateDurationFromTimes(startTimeField.value, endTimeField.value);
                                                if (newDuration === 60 || newDuration === 90) {
                                                    durationField.value = newDuration;
                                                }
                                            }
                                        };

                                        startTimeField.addEventListener('change', updateEndTime);
                                        durationField.addEventListener('change', updateEndTime);
                                        endTimeField.addEventListener('change', updateDuration);
                                    })();
                                </script>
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
    }

    pauseCourtGames(courtNumber) {
        const now = new Date();
        const currentTime = this.getCurrentTime();

        // Find all active reservations for this court
        this.reservations.forEach((reservation) => {
            if (reservation.courtNumber === courtNumber) {
                // Check if game is currently active (started but not finished)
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
        const now = new Date();
        const currentTime = this.getCurrentTime();

        // Find all paused reservations for this court
        this.reservations.forEach((reservation) => {
            if (
                reservation.courtNumber === courtNumber &&
                reservation.pauseStart
            ) {
                // Calculate pause duration
                const pauseDuration = this.calculateTimeDifference(
                    reservation.pauseStart,
                    currentTime,
                );
                reservation.pausedTime =
                    (reservation.pausedTime || 0) + pauseDuration;
                reservation.pauseStart = null;

                // Recalculate end time
                const newEndTime = this.addMinutesToTime(
                    reservation.startTime,
                    reservation.duration + reservation.pausedTime,
                );
                reservation.endTime = newEndTime;
            }
        });

        // Recalculate subsequent games on this court
        this.recalculateSubsequentGames(courtNumber);

        // Update the reservations display after recalculation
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

        return `${newHours.toString().padStart(2, "0")}:${newMins.toString().padStart(2, "0")}`; }  calculateDurationFromTimes(startTime, endTime) { const [startHours, startMins] = startTime.split(":").map(Number); const [endHours, endMins] = endTime.split(":").map(Number);  const startMinutes = startHours * 60 + startMins; const endMinutes = endHours * 60 + endMins;  let duration = endMinutes - startMinutes;  // Handle cross-midnight times if (duration < 0) { duration += 24 * 60; // Add 24 hours in minutes }  return duration; }  recalculateSubsequentGames(courtNumber) { // Get all reservations for this court, sorted by start time const courtReservations = this.reservations .filter((r) => r.courtNumber === courtNumber) .sort((a, b) => a.startTime.localeCompare(b.startTime));  for (let i = 1; i < courtReservations.length; i++) { const prevReservation = courtReservations[i - 1]; const currentReservation = courtReservations[i];  // If previous game extends into current game time, adjust current game if (prevReservation.endTime > currentReservation.startTime) { const delay = this.calculateTimeDifference( currentReservation.startTime, prevReservation.endTime, );  currentReservation.startTime = prevReservation.endTime; currentReservation.endTime = this.addMinutesToTime( currentReservation.startTime, currentReservation.duration + (currentReservation.pausedTime \vert{}\vert{} 0), ); } } }  resetDay() { // Verificar se há reservas e se o Excel foi baixado if (this.reservations.length > 0 && !this.getExcelDownloadStatus()) { alert( '❌ ATENÇÃO: Você deve baixar o Relatório Excel antes de iniciar um novo dia para garantir que os dados sejam preservados!\n\nClique no botão "Relatório Excel" no cabeçalho e baixe o arquivo antes de continuar.', ); return; }  if ( !confirm( "Tem certeza que deseja iniciar um novo dia? Todos os dados atuais serão perdidos.", ) ) { return; }  localStorage.removeItem(`tennis_app_${this.currentDate}`);
        localStorage.removeItem(`tennis_excel_${this.currentDate}`); location.reload(); }  // Generate Excel Report with Daily Reservations Data generateExcelReport() { try { // Verificar se há dados para exportar if (!this.reservations \vert{}\vert{} this.reservations.length === 0) { alert( "Não há reservas para exportar. Faça algumas reservas primeiro.", ); return; }  console.log("Iniciando geração do relatório Excel..."); console.log("Reservas encontradas:", this.reservations.length); console.log( "Dados das reservas:", JSON.stringify(this.reservations, null, 2), );  // Create a new workbook const wb = XLSX.utils.book_new();  // Aba 1: Reservas do Dia this.generateReservasDoDialSheet(wb);  // Aba 2: Lista de Jogadores this.generateListaJogadoresSheet(wb);  // Aba 3: Informações Acumuladas this.generateInformacoesAcumuladasSheet(wb);  // Generate and download the file const fileName = `Relatorio_Tennis_${this.currentDate.replace(/\//g, "-")}.xlsx`;

            console.log("Gerando arquivo:", fileName);
            XLSX.writeFile(wb, fileName);

            // Marcar que o Excel foi baixado
            this.markExcelAsDownloaded();

            alert(
                "✅ Relatório Excel baixado com sucesso! Agora você pode iniciar um novo dia com segurança.",
            );
        } catch (error) {
            console.error("Erro detalhado ao gerar relatório:", error);
            alert(`Erro ao gerar relatório: ${error.message}`); } }  generateReservasDoDialSheet(wb) { console.log("Gerando aba Reservas do Dia...");  const sheetData = [];  // Header do relatório - usando strings simples sheetData.push(["RELATORIO DE RESERVAS DO DIA"]); sheetData.push([""]); sheetData.push(["Data", this.currentDate \vert{}\vert{} "N/A"]); sheetData.push(["Operador", this.operator \vert{}\vert{} "N/A"]); sheetData.push([""]);  // Cabeçalho da tabela de reservas sheetData.push([ "Quadra", "Jogador 1", "Jogador 2", "Jogador 3", "Jogador 4", "Horario Chegada", "Horario Inicio", "Duracao", "Horario Fim", "Tempo Espera", "Tipo Jogo", "Observacoes", ]);  // Dados das reservas - ordenados por quadra const reservationsOrdered = this.reservations.sort( (a, b) => a.courtNumber - b.courtNumber, );  reservationsOrdered.forEach((reservation) => { console.log("Processando reserva:", reservation);  // Extrair jogadores do array players ou campos individuais let player1 = ""; let player2 = ""; let player3 = ""; let player4 = "";  if (reservation.players && Array.isArray(reservation.players)) { player1 = reservation.players[0] \vert{}\vert{} ""; player2 = reservation.players[1] \vert{}\vert{} ""; player3 = reservation.players[2] \vert{}\vert{} ""; player4 = reservation.players[3] \vert{}\vert{} ""; } else { player1 = reservation.player1 \vert{}\vert{} ""; player2 = reservation.player2 \vert{}\vert{} ""; player3 = reservation.player3 \vert{}\vert{} ""; player4 = reservation.player4 \vert{}\vert{} ""; }  // Horários da reserva const horarioInicio = reservation.startTime \vert{}\vert{} ""; const horarioFim = reservation.endTime \vert{}\vert{} "";  // Calcular horário de chegada baseado no createdAt (quando a reserva foi feita) let horarioChegada = ""; let tempoEspera = 0;  if (reservation.createdAt && reservation.startTime) { try { const chegadaReal = new Date(reservation.createdAt); const inicioJogo = this.parseTimeToDate( reservation.startTime, );  if ( !isNaN(chegadaReal.getTime()) && !isNaN(inicioJogo.getTime()) ) { horarioChegada = chegadaReal.toLocaleTimeString( "pt-BR", { hour: "2-digit", minute: "2-digit" }, );  if (!reservation.noWait) { tempoEspera = Math.round( (inicioJogo - chegadaReal) / (1000 * 60), ); tempoEspera = Math.max(0, tempoEspera); } } else { horarioChegada = horarioInicio; // Fallback } } catch (error) { console.error("Erro ao calcular chegada:", error); horarioChegada = horarioInicio; // Fallback } } else { horarioChegada = horarioInicio; // Fallback }  const tipoJogo = player3 \vert{}\vert{} player4 ? "Dupla" : "Simples";  sheetData.push([ reservation.courtNumber.toString(), player1, player2, player3, player4, horarioChegada, horarioInicio, reservation.duration.toString(), horarioFim, tempoEspera.toString(), tipoJogo, reservation.notes \vert{}\vert{} "", ]); });  // Linha em branco antes do resumo sheetData.push([]);  // Calcular estatísticas const stats = this.calculateDailyStats();  // Resumo estatístico sheetData.push([""]); sheetData.push(["RESUMO DO DIA"]); sheetData.push([""]); sheetData.push(["Total de Jogadores", stats.totalPlayers.toString()]); sheetData.push(["Jogos de Simples", stats.simplesGames.toString()]); sheetData.push(["Jogos de Dupla", stats.duplaGames.toString()]); sheetData.push([ "Jogadores que Esperaram", stats.playersWithWait.toString(), ]); sheetData.push([ "Jogadores sem Espera", stats.playersNoWait.toString(), ]); sheetData.push([ "Tempo Medio de Espera (todos)", stats.averageWaitAll.toString() + " min", ]); sheetData.push([ "Tempo Medio de Espera (so com espera)", stats.averageWaitOnly.toString() + " min", ]);  console.log( "Dados da planilha preparados:", sheetData.length, "linhas", );  // Criar a planilha de forma simples const ws = XLSX.utils.aoa_to_sheet(sheetData);  console.log("Planilha criada, adicionando ao workbook...");  // Adicionar a aba ao workbook XLSX.utils.book_append_sheet(wb, ws, "Reservas do Dia");  console.log("Aba adicionada com sucesso!"); }  generateListaJogadoresSheet(wb) { console.log("Gerando aba Lista de Jogadores...");  const sheetData = []; const playersList = [];  // Header do relatório sheetData.push(["LISTA DOS JOGADORES"]); sheetData.push([""]); sheetData.push(["Data", this.currentDate \vert{}\vert{} "N/A"]); sheetData.push(["Operador", this.operator \vert{}\vert{} "N/A"]); sheetData.push([""]);  // Cabeçalho da tabela sheetData.push(["Nome do Jogador", "Data", "Tipo de Dia"]);  // Extrair TODOS os jogadores (incluindo repetições) this.reservations.forEach((reservation) => { if (reservation.players && Array.isArray(reservation.players)) { reservation.players.forEach((player) => { if (player && player.trim()) { playersList.push(player.trim()); } }); } });  // Determinar se é dia de semana ou final de semana const tipoDia = this.getTipoDia();  // Ordenar jogadores alfabeticamente (incluindo repetições) playersList.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()), );  playersList.forEach((player) => { sheetData.push([player, this.currentDate, tipoDia]); });  console.log( "Total de jogadores (incluindo repetições):", playersList.length, );  // Criar a planilha const ws = XLSX.utils.aoa_to_sheet(sheetData);  // Adicionar a aba ao workbook XLSX.utils.book_append_sheet(wb, ws, "Lista de Jogadores");  console.log("Aba Lista de Jogadores criada com sucesso!"); }  generateInformacoesAcumuladasSheet(wb) { console.log("Gerando aba Informações Acumuladas...");  const sheetData = [];  // Header do relatório sheetData.push(["INFORMACOES ACUMULADAS"]); sheetData.push([""]);  // Cabeçalho da tabela sheetData.push([ "Ano", "Mes", "Dia do Mes", "Dia da Semana", "Total de Jogadores", "Tempo Medio de Espera (todos)", "Jogadores que Esperaram", "Tempo Medio de Espera (so quem esperou)", "Jogadores que Nao Esperaram", "Jogos de Simples", "Jogos de Dupla", "Chuva", ]);  // Carregar dados históricos acumulados const dadosHistoricos = this.loadHistoricalData();  // Adicionar dados históricos dadosHistoricos.forEach((registro) => { sheetData.push([ registro.ano, registro.mes, registro.diaDoMes, registro.diaDaSemana, registro.totalJogadores, registro.tempoMedioEsperaTodos + " min", registro.jogadoresQueEsperaram, registro.tempoMedioEsperaSoQuemEsperou + " min", registro.jogadoresQueNaoEsperaram, registro.jogosSimples, registro.jogosDupla, registro.chuva, ]); });  // Calcular dados do dia atual const dadosHoje = this.calculateTodaysAccumulatedData();  // Adicionar dados de hoje sheetData.push([ dadosHoje.ano, dadosHoje.mes, dadosHoje.diaDoMes, dadosHoje.diaDaSemana, dadosHoje.totalJogadores, dadosHoje.tempoMedioEsperaTodos + " min", dadosHoje.jogadoresQueEsperaram, dadosHoje.tempoMedioEsperaSoQuemEsperou + " min", dadosHoje.jogadoresQueNaoEsperaram, dadosHoje.jogosSimples, dadosHoje.jogosDupla, dadosHoje.chuva, ]);  // Salvar dados de hoje no histórico this.saveToHistoricalData(dadosHoje);  console.log( "Dados acumulados preparados:", sheetData.length - 3, "dias registrados", );  // Criar a planilha const ws = XLSX.utils.aoa_to_sheet(sheetData);  // Adicionar a aba ao workbook XLSX.utils.book_append_sheet(wb, ws, "Informacoes Acumuladas");  console.log("Aba Informações Acumuladas criada com sucesso!"); }  loadHistoricalData() { try { const historicalData = localStorage.getItem( "tennis_historical_data", ); return historicalData ? JSON.parse(historicalData) : []; } catch (error) { console.error("Erro ao carregar dados históricos:", error); return []; } }  saveToHistoricalData(todaysData) { try { const historicalData = this.loadHistoricalData();  // Verificar se já existe um registro para hoje const existingIndex = historicalData.findIndex( (record) => record.ano === todaysData.ano && record.mes === todaysData.mes && record.diaDoMes === todaysData.diaDoMes, );  if (existingIndex >= 0) { // Atualizar registro existente historicalData[existingIndex] = todaysData; } else { // Adicionar novo registro historicalData.push(todaysData); }  // Salvar no localStorage localStorage.setItem( "tennis_historical_data", JSON.stringify(historicalData), ); console.log("Dados históricos salvos com sucesso"); } catch (error) { console.error("Erro ao salvar dados históricos:", error); } }  calculateTodaysAccumulatedData() { const today = new Date(); const stats = this.calculateDailyStats();  // Verificar se houve chuva hoje const houveChuva = this.checkIfRainOccurred();  return { ano: today.getFullYear(), mes: today.getMonth() + 1, // JavaScript months are 0-based diaDoMes: today.getDate(), diaDaSemana: this.getDiaDaSemanaCompleto(today.getDay()), totalJogadores: stats.totalPlayers, tempoMedioEsperaTodos: stats.averageWaitAll, jogadoresQueEsperaram: stats.playersWithWait, tempoMedioEsperaSoQuemEsperou: stats.averageWaitOnly, jogadoresQueNaoEsperaram: stats.playersNoWait, jogosSimples: stats.simplesGames, jogosDupla: stats.duplaGames, chuva: houveChuva ? "Sim" : "Nao", }; }  getDiaDaSemanaCompleto(dayOfWeek) { const dias = [ "Domingo", "Segunda", "Terca", "Quarta", "Quinta", "Sexta", "Sabado", ]; return dias[dayOfWeek]; }  checkIfRainOccurred() { // Verificar se alguma quadra foi marcada como chuva durante o dia // Para simplicidade, vamos verificar se há registros de pausas por chuva nas reservas return this.reservations.some( (reservation) => reservation.pausedTime > 0, ); }  getTipoDia() { // Determinar se é dia de semana ou final de semana baseado na data atual const today = new Date(); const dayOfWeek = today.getDay(); // 0 = domingo, 1 = segunda, ..., 6 = sábado  if (dayOfWeek === 0 \vert{}\vert{} dayOfWeek === 6) { return "Final de Semana"; } else { return "Dia de Semana"; } }  parseTimeToDate(timeString) { // Convert time string like "16:00" to today's date at that time const today = new Date(); const [hours, minutes] = timeString.split(":").map(Number);  if (isNaN(hours) \vert{}\vert{} isNaN(minutes)) { return new Date(); // Invalid time, return current time }  const timeDate = new Date( today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes, ); return timeDate; }  calculateDailyStats() { let totalPlayers = 0; let simplesGames = 0; let duplaGames = 0; let playersWithWait = 0; let playersNoWait = 0; let totalWaitTime = 0; let totalWaitTimeOnlyWithWait = 0; let playersWithWaitCount = 0;  this.reservations.forEach((reservation) => { // Contar jogadores baseado na estrutura real dos dados let playersInGame = 0;  if (reservation.players && Array.isArray(reservation.players)) { playersInGame = reservation.players.filter( (player) => player && player.trim(), ).length; } else { if (reservation.player1) playersInGame++; if (reservation.player2) playersInGame++; if (reservation.player3) playersInGame++; if (reservation.player4) playersInGame++; }  totalPlayers += playersInGame;  // Tipo de jogo baseado na estrutura real let isDupla = false; if (reservation.players && Array.isArray(reservation.players)) { isDupla = reservation.players.filter( (player) => player && player.trim(), ).length > 2; } else { isDupla = reservation.player3 \vert{}\vert{} reservation.player4; }  if (isDupla) { duplaGames++; } else { simplesGames++; }  // Calcular tempo de espera real let tempoEspera = 0; if ( reservation.createdAt && reservation.startTime && !reservation.noWait ) { try { const chegadaReal = new Date(reservation.createdAt); const inicioJogo = this.parseTimeToDate( reservation.startTime, );  if ( !isNaN(chegadaReal.getTime()) && !isNaN(inicioJogo.getTime()) ) { tempoEspera = Math.round( (inicioJogo - chegadaReal) / (1000 * 60), ); tempoEspera = Math.max(0, tempoEspera); } } catch (error) { console.error("Erro ao calcular tempo de espera:", error); } }  totalWaitTime += tempoEspera;  if (tempoEspera > 0) { playersWithWait += playersInGame; totalWaitTimeOnlyWithWait += tempoEspera; playersWithWaitCount++; } else { playersNoWait += playersInGame; } });  return { totalPlayers, simplesGames, duplaGames, playersWithWait, playersNoWait, averageWaitAll: this.reservations.length > 0 ? Math.round(totalWaitTime / this.reservations.length) : 0, averageWaitOnly: playersWithWaitCount > 0 ? Math.round( totalWaitTimeOnlyWithWait / playersWithWaitCount, ) : 0, }; } }  // Global functions for event handlers function closeCourtStatusModal() { document.getElementById("courtStatusModal").classList.remove("show"); if (window.app) { window.app.selectedCourt = null; } }  function closeRainResumeModal() { document.getElementById("rainResumeModal").classList.remove("show"); if (window.app) { window.app.selectedCourt = null; } }  function endMaintenance() { if (window.app && window.app.selectedCourt) { window.app.resetCourtToAuto(window.app.selectedCourt); closeCourtStatusModal(); } }  function showNoWaitInfo() { document.getElementById("noWaitInfoModal").classList.add("show"); }  function closeNoWaitInfoModal() { document.getElementById("noWaitInfoModal").classList.remove("show"); }  // Register Service Worker for PWA if ("serviceWorker" in navigator) { window.addEventListener("load", () => { navigator.serviceWorker .register("./sw.js") .then((registration) => { console.log("SW registered: ", registration); }) .catch((registrationError) => { console.log("SW registration failed: ", registrationError); }); }); }  // Initialize the application document.addEventListener("DOMContentLoaded", function () { window.app = new TennisCourtApp(); });  // Close modals when clicking outside window.addEventListener("click", (e) => { const setupModal = document.getElementById("setupModal"); const courtStatusModal = document.getElementById("courtStatusModal"); const rainResumeModal = document.getElementById("rainResumeModal"); const noWaitInfoModal = document.getElementById("noWaitInfoModal");  // Only close modal if clicking directly on the modal backdrop, not on child elements if (e.target === setupModal) { // Don't close setup modal by clicking outside }  if (e.target === courtStatusModal) { closeCourtStatusModal(); }  if (e.target === rainResumeModal) { closeRainResumeModal(); }  if (e.target === noWaitInfoModal) { closeNoWaitInfoModal(); } });  // Prevent form submission on Enter key (except in textareas) document.addEventListener("keydown", (e) => { if ( e.key === "Enter" && e.target.tagName !== "TEXTAREA" && e.target.type !== "submit" ) { e.preventDefault(); } });  (function setupDebugTools() { function safeJSON(key) { try { return JSON.parse(localStorage.getItem(key) \vert{}\vert{} "null"); } catch { return { __parseError: true, raw: localStorage.getItem(key) }; } }  function exportDebug() { const state = { timestamp: new Date().toISOString(), appVersion: window.APP_VERSION \vert{}\vert{} null, userAgent: navigator.userAgent, currentDate: localStorage.getItem("currentDate"), operator: localStorage.getItem("operator"), courts: safeJSON("courts"), reservations: safeJSON("reservations"), settings: safeJSON("settings"), allLocalStorage: { ...localStorage }, }; const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json", }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `debug-tenis-${Date.now()}.json`;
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
        if (ev.ctrlKey && ev.shiftKey && ev.key.toLowerCase() === "d")
            exportDebug();
    });
})();
