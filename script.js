let bookings = JSON.parse(localStorage.getItem('homestay_v12_db')) || [];
const roomsCount = 10;
let weeklyOffset = 0; // 0 là tuần hiện tại, +1 là tuần tiếp theo

// --- KHỞI TẠO ---
const rSelect = document.getElementById('bk-room-id');
if (rSelect) {
    for (let i = 1; i <= roomsCount; i++) rSelect.innerHTML += `<option value="R${i}">Phòng R${i}</option>`;
}

function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-times-circle'}"></i> <span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 500); }, 3500);
}

function switchTab(tab) {
    ['sec-booking', 'sec-rooms', 'sec-reports'].forEach(s => document.getElementById(s).classList.add('hidden'));
    ['btn-booking', 'btn-rooms', 'btn-reports'].forEach(b => document.getElementById(b).className = 'flex-1 py-4 text-center text-slate-500');
    document.getElementById(`sec-${tab}`).classList.remove('hidden');
    document.getElementById(`btn-${tab}`).className = 'flex-1 py-4 text-center tab-active';
    if (tab === 'rooms') renderRooms();
    if (tab === 'reports') renderReports();
}

// --- LOGIC ĐẶT PHÒNG ---
function autoCalculatePrice() {
    const cin = document.getElementById('bk-in').value;
    const cout = document.getElementById('bk-out').value;
    if (cin && cout) {
        let total = 0; let curr = new Date(cin);
        while (curr < new Date(cout)) {
            total += (curr.getDay() === 5 || curr.getDay() === 6) ? 1500000 : 1200000;
            curr.setDate(curr.getDate() + 1);
        }
        document.getElementById('bk-price').placeholder = `Tạm tính: ${total.toLocaleString()}đ`;
    }
}

function addBooking() {
    const name = document.getElementById('bk-name').value.trim();
    const cin = document.getElementById('bk-in').value;
    const cout = document.getElementById('bk-out').value;
    const rid = document.getElementById('bk-room-id').value;

    if (!name || !cin || !cout) return showToast("Vui lòng điền đủ thông tin!", "error");

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dIn = new Date(cin); const dOut = new Date(cout);

    if (dIn < today) return showToast("Không được đặt ngày quá khứ!", "error");
    if (dOut <= dIn) return showToast("Ngày trả phòng không hợp lệ!", "error");

    const isConflict = bookings.some(b => b.roomId === rid && (dIn < new Date(b.checkOut) && dOut > new Date(b.checkIn)));
    if (isConflict) return showToast(`Phòng ${rid} đã bị trùng lịch!`, "error");

    let price = parseInt(document.getElementById('bk-price').value);
    if (!price) {
        price = 0; let curr = new Date(cin);
        while (curr < new Date(cout)) { price += (curr.getDay() === 5 || curr.getDay() === 6) ? 1500000 : 1200000; curr.setDate(curr.getDate() + 1); }
    }

    bookings.push({ name, roomId: rid, checkIn: cin, checkOut: cout, totalPrice: price, id: Date.now(), phone: document.getElementById('bk-phone').value });
    localStorage.setItem('homestay_v12_db', JSON.stringify(bookings));
    showToast(`Thành công đặt phòng ${rid}!`);
    switchTab('rooms');
}

// --- SƠ ĐỒ PHÒNG ---
function renderRooms() {
    const gOcc = document.getElementById('grid-occupied');
    const gOut = document.getElementById('grid-checkout');
    const gIn = document.getElementById('grid-checkin');
    gOcc.innerHTML = ''; gOut.innerHTML = ''; gIn.innerHTML = '';

    const now = new Date(); const todayStr = now.toISOString().split('T')[0];

    for (let i = 1; i <= roomsCount; i++) {
        const rid = `R${i}`;
        const active = bookings.find(b => rid === b.roomId && now >= new Date(b.checkIn) && now < new Date(b.checkOut));
        const incoming = bookings.find(b => rid === b.roomId && b.checkIn === todayStr && !active);

        if (active) {
            gOcc.innerHTML += `<div class="room-card border-t-red-500 border-t-8 p-4 shadow-sm"><span class="text-xl font-black">${rid}</span><p class="font-bold truncate mt-2 text-indigo-700">${active.name}</p></div>`;
            if (active.checkOut === todayStr) {
                gOut.innerHTML += `<div class="room-card border-t-orange-500 border-t-8 p-4 shadow-sm"><span class="text-xl font-black">${rid}</span><p class="font-bold truncate mt-2 text-xs">${active.name}</p></div>`;
            }
        }
        if (incoming) {
            gIn.innerHTML += `<div class="room-card border-t-amber-500 border-t-8 p-4 shadow-sm"><span class="text-xl font-black">${rid}</span><p class="font-bold truncate mt-2 text-xs">${incoming.name}</p></div>`;
        }
    }
}

// --- BÁO CÁO ---
function getMonday(d) {
    d = new Date(d);
    let day = d.getDay();
    let diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
}

function moveWeeklyGrid(dir) {
    weeklyOffset += dir;
    renderWeeklyGrid();
}

function renderWeeklyGrid() {
    const table = document.getElementById('table-weekly-grid');
    const rangeLabel = document.getElementById('weekly-grid-range');
    table.innerHTML = '';

    // Tính mốc thứ 2 dựa trên offset
    let monday = getMonday(new Date());
    monday.setDate(monday.getDate() + (weeklyOffset * 7));
    monday.setHours(0, 0, 0, 0);

    const dates = [];
    const header = document.createElement('tr');
    header.innerHTML = '<th>Phòng</th>';

    for (let i = 0; i < 7; i++) {
        let d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const dStr = d.toISOString().split('T')[0];
        dates.push(dStr);
        header.innerHTML += `<th>${d.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit' })}</th>`;
    }
    table.appendChild(header);

    // Cập nhật nhãn khoảng thời gian
    rangeLabel.innerText = `${new Date(dates[0]).toLocaleDateString('vi-VN')} - ${new Date(dates[6]).toLocaleDateString('vi-VN')}`;

    for (let r = 1; r <= roomsCount; r++) {
        const rid = `R${r}`;
        const row = document.createElement('tr');
        row.innerHTML = `<td class="font-bold text-indigo-700">${rid}</td>`;
        dates.forEach(dt => {
            const b = bookings.find(bk => bk.roomId === rid && (new Date(dt) >= new Date(bk.checkIn) && new Date(dt) < new Date(bk.checkOut)));
            row.innerHTML += b ? `<td class="cell-booked">${b.name}</td>` : `<td>-</td>`;
        });
        table.appendChild(row);
    }
}

function renderReports() {
    renderWeeklyGrid();
    const filter = document.getElementById('stat-filter').value;
    const stats = calculateKPI(filter);

    document.getElementById('stat-revenue').innerText = stats.rev.toLocaleString() + 'đ';
    document.getElementById('stat-occupancy').innerText = stats.occ + '%';
    document.getElementById('stat-booking-count').innerText = stats.count;

    // Cảnh báo Check-in
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const next3 = new Date(today); next3.setDate(today.getDate() + 3);
    const warnList = document.getElementById('warning-list'); warnList.innerHTML = '';

    const warns = bookings.filter(b => {
        const d = new Date(b.checkIn);
        return d >= today && d <= next3;
    }).sort((a, b) => {
        if (a.checkIn !== b.checkIn) return a.checkIn.localeCompare(b.checkIn);
        return a.roomId.localeCompare(b.roomId, undefined, { numeric: true });
    });

    document.getElementById('section-warning').classList.toggle('hidden', warns.length === 0);
    warns.forEach(b => {
        warnList.innerHTML += `<div class="bg-white p-3 rounded-xl border-l-4 border-red-500 shadow-sm text-xs font-bold text-red-700">[${b.checkIn}] ${b.roomId}: ${b.name}</div>`;
    });

    // Chi tiết lưu trú
    const detF = document.getElementById('detail-filter').value;
    const dBody = document.getElementById('rpt-detail-body'); dBody.innerHTML = '';
    bookings.filter(b => isDateInPeriod(b.checkIn, detF)).forEach(b => {
        const n = Math.ceil((new Date(b.checkOut) - new Date(b.checkIn)) / 86400000);
        dBody.innerHTML += `<tr><td class="p-4 font-bold text-slate-700">${b.name}</td><td class="font-bold">${b.roomId}</td><td>${b.checkIn}</td><td>${b.checkOut}</td><td>${n}</td><td class="font-bold text-indigo-700">${b.totalPrice.toLocaleString()}đ</td></tr>`;
    });
}

function calculateKPI(period) {
    const now = new Date();
    let rev = 0, sold = 0, count = 0, capacity = 10;
    const todayStr = now.toISOString().split('T')[0];

    if (period === 'day') {
        bookings.forEach(b => {
            const bIn = new Date(b.checkIn); const bOut = new Date(b.checkOut);
            if (now >= bIn && now < bOut) {
                sold++;
                rev += (b.totalPrice / Math.ceil((bOut - bIn) / 86400000));
            }
            if (b.checkIn === todayStr) count++;
        });
    } else if (period === 'week') {
        const mon = getMonday(now); mon.setHours(0, 0, 0, 0);
        const sun = new Date(mon); sun.setDate(mon.getDate() + 7);
        bookings.forEach(b => {
            const bIn = new Date(b.checkIn); const bOut = new Date(b.checkOut);
            let c = new Date(bIn);
            while (c < bOut) {
                if (c >= mon && c < sun) { sold++; rev += (b.totalPrice / Math.ceil((bOut - bIn) / 86400000)); }
                c.setDate(c.getDate() + 1);
            }
            if (bIn >= mon && bIn < sun) count++;
        });
        capacity = 70;
    } else { // month
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        bookings.forEach(b => {
            const bIn = new Date(b.checkIn); const bOut = new Date(b.checkOut);
            let c = new Date(bIn);
            while (c < bOut) {
                if (c >= start && c <= end) { sold++; rev += (b.totalPrice / Math.ceil((bOut - bIn) / 86400000)); }
                c.setDate(c.getDate() + 1);
            }
            if (bIn >= start && bIn <= end) count++;
        });
        capacity = end.getDate() * 10;
    }
    return { rev: Math.round(rev), occ: Math.round((sold / capacity) * 100), count };
}

function isDateInPeriod(dateStr, period) {
    const d = new Date(dateStr); const now = new Date();
    if (period === 'day') return d.toDateString() === now.toDateString();
    if (period === 'week') {
        const mon = getMonday(now); mon.setHours(0, 0, 0, 0);
        const sun = new Date(mon); sun.setDate(mon.getDate() + 7);
        return d >= mon && d < sun;
    }
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

setInterval(() => {
    const clock = document.getElementById('current-time');
    if (clock) clock.innerText = new Date().toLocaleString('vi-VN');
}, 1000);

switchTab('booking');