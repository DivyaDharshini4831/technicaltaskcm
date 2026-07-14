function getAppointments() {
  const data = localStorage.getItem('capminds_appointments');
  return data ? JSON.parse(data) : [];
}

function saveAppointments(appointments) {
  localStorage.setItem('capminds_appointments', JSON.stringify(appointments));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
}

let currentDate = new Date();
let calendarMode = 'month'; 
let activeView = 'calendar';
let editingId = null; 

const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebarItems = document.querySelectorAll('.sidebar-item');
const calendarView = document.getElementById('calendarView');
const dashboardView = document.getElementById('dashboardView');
const calendarDaysEl = document.getElementById('calendarDays');
const currentMonthYearEl = document.getElementById('currentMonthYear');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const todayBtn = document.getElementById('todayBtn');
const dateDisplayBtn = document.getElementById('dateDisplayBtn');
const jumpDateInput = document.getElementById('jumpDateInput');
const viewModeSelect = document.getElementById('viewModeSelect');
const bookAppointmentBtn = document.getElementById('bookAppointmentBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const modalCancelBtn = document.getElementById('modalCancelBtn');
const modalTitle = document.getElementById('modalTitle');
const appointmentForm = document.getElementById('appointmentForm');
const appointmentTableBody = document.getElementById('appointmentTableBody');

const filterPatient = document.getElementById('filterPatient');
const filterDoctor = document.getElementById('filterDoctor');
const filterDateFrom = document.getElementById('filterDateFrom');
const filterDateTo = document.getElementById('filterDateTo');
const filterUpdateBtn = document.getElementById('filterUpdateBtn');

const calFilterPatient = document.getElementById('calFilterPatient');
const calFilterDoctor = document.getElementById('calFilterDoctor');

const formPatient = document.getElementById('formPatient');
const formDoctor = document.getElementById('formDoctor');
const formHospital = document.getElementById('formHospital');
const formSpecialty = document.getElementById('formSpecialty');
const formDate = document.getElementById('formDate');
const formTime = document.getElementById('formTime');
const formReason = document.getElementById('formReason');

sidebarToggle.addEventListener('click', function () {
  sidebar.classList.toggle('collapsed');
});

sidebarItems.forEach(function (item) {
  item.addEventListener('click', function () {
    var view = item.dataset.view;
    activeView = view;

    sidebarItems.forEach(function (i) { i.classList.remove('active'); });
    item.classList.add('active');

    if (view === 'calendar') {
      calendarView.classList.remove('hidden');
      dashboardView.classList.add('hidden');
      renderCalendar();
    } else {
      calendarView.classList.add('hidden');
      dashboardView.classList.remove('hidden');
      renderDashboardTable();
    }
  });
});

function renderCalendar() {
  var year = currentDate.getFullYear();
  var month = currentDate.getMonth();

  var monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  currentMonthYearEl.textContent = monthNames[month] + ' ' + currentDate.getDate() + ', ' + year;
  jumpDateInput.value = formatDateToISO(currentDate);

  var days = [];

  if (calendarMode === 'week') {
    // Show only the week containing currentDate
    var startOfWeek = new Date(currentDate);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    for (var w = 0; w < 7; w++) {
      var wd = new Date(startOfWeek);
      wd.setDate(startOfWeek.getDate() + w);
      days.push({ day: wd.getDate(), currentMonth: wd.getMonth() === month, monthOffset: wd.getMonth() - month, fullDate: wd });
    }
  } else {
    var firstDayOfMonth = new Date(year, month, 1).getDay();
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var daysInPrevMonth = new Date(year, month, 0).getDate();

    for (var i = firstDayOfMonth - 1; i >= 0; i--) {
      var d = daysInPrevMonth - i;
      days.push({ day: d, currentMonth: false, monthOffset: -1, fullDate: new Date(year, month - 1, d) });
    }
    for (var i = 1; i <= daysInMonth; i++) {
      days.push({ day: i, currentMonth: true, monthOffset: 0, fullDate: new Date(year, month, i) });
    }
    var remaining = 42 - days.length;
    for (var i = 1; i <= remaining; i++) {
      days.push({ day: i, currentMonth: false, monthOffset: 1, fullDate: new Date(year, month + 1, i) });
    }
  }

  var appointments = getAppointments();
  var calPatientQuery = calFilterPatient.value.trim().toLowerCase();
  var calDoctorQuery = calFilterDoctor.value.trim().toLowerCase();

  if (calPatientQuery || calDoctorQuery) {
    appointments = appointments.filter(function (apt) {
      if (calPatientQuery && apt.patient.toLowerCase().indexOf(calPatientQuery) === -1) {
        return false;
      }
      if (calDoctorQuery && apt.doctor.toLowerCase().indexOf(calDoctorQuery) === -1) {
        return false;
      }
      return true;
    });
  }
  var calendarDoctor = document.getElementById('calendarDoctor');
  if (calDoctorQuery) {
    calendarDoctor.textContent = calDoctorQuery;
  } else {
    calendarDoctor.textContent = 'James Marry';
  }

  calendarDaysEl.innerHTML = '';
  if (calendarMode === 'week') {
    calendarDaysEl.style.minHeight = '250px';
  } else {
    calendarDaysEl.style.minHeight = '';
  }

  days.forEach(function (item) {
    var dayEl = document.createElement('div');
    dayEl.className = 'calendar-day' + (!item.currentMonth ? ' other-month' : '');

    var dayLabel = item.day;
    if (item.day === 1) {
      var labelDate = item.fullDate;
      var shortMonth = labelDate.toLocaleDateString('en-US', { month: 'short' });
      dayLabel = shortMonth + ' 1';
    }

    dayEl.innerHTML = '<span class="day-number">' + dayLabel + '</span>';

    var cellDateStr = formatDateToISO(item.fullDate);

    var dayAppointments = appointments.filter(function (apt) {
      return apt.date === cellDateStr;
    });

    dayAppointments.forEach(function (apt) {
      var timeStr = formatTime12(apt.time);
      var eventEl = document.createElement('div');
      eventEl.className = 'appointment-event';
      eventEl.innerHTML =
        '<div class="event-info">' +
          '<span class="event-text">\u{1F464} ' + apt.patient + ' - ' + apt.doctor + ' ' + timeStr + '</span>' +
        '</div>' +
        '<div class="event-actions">' +
          '<button class="event-action-btn edit-event" data-id="' + apt.id + '" aria-label="Edit" title="Edit">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>' +
          '</button>' +
          '<button class="event-action-btn delete-event" data-id="' + apt.id + '" aria-label="Delete" title="Delete">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>' +
          '</button>' +
        '</div>';
      dayEl.appendChild(eventEl);
    });

    calendarDaysEl.appendChild(dayEl);
  });

  calendarDaysEl.querySelectorAll('.edit-event').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      editAppointment(btn.dataset.id);
    });
  });

  calendarDaysEl.querySelectorAll('.delete-event').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      deleteAppointment(btn.dataset.id);
    });
  });
}

calFilterPatient.addEventListener('input', function () { renderCalendar(); });
calFilterDoctor.addEventListener('input', function () { renderCalendar(); });

prevMonthBtn.addEventListener('click', function () {
  if (calendarMode === 'week') {
    currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() - 7);
  } else {
    currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  }
  renderCalendar();
});

nextMonthBtn.addEventListener('click', function () {
  if (calendarMode === 'week') {
    currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + 7);
  } else {
    currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
  }
  renderCalendar();
});

todayBtn.addEventListener('click', function () {
  currentDate = new Date();
  renderCalendar();
});

dateDisplayBtn.addEventListener('click', function () {
  if (jumpDateInput.showPicker) {
    jumpDateInput.showPicker();
  } else {
    jumpDateInput.click();
  }
});

jumpDateInput.addEventListener('change', function () {
  if (jumpDateInput.value) {
    var parts = jumpDateInput.value.split('-').map(Number);
    currentDate = new Date(parts[0], parts[1] - 1, parts[2]);
    renderCalendar();
  }
});

viewModeSelect.addEventListener('change', function () {
  calendarMode = viewModeSelect.value;
  renderCalendar();
});

function renderDashboardTable(filteredData) {
  var appointments = filteredData || getAppointments();
  var html = '';

  if (appointments.length === 0) {
    html = '<tr class="no-data-row"><td colspan="7">No appointments found</td></tr>';
  } else {
    appointments.forEach(function (apt) {
      var timeStr = formatTime12(apt.time);
      html +=
        '<tr>' +
          '<td><span class="link-blue">' + apt.patient + '</span></td>' +
          '<td><span class="link-blue">' + apt.doctor + '</span></td>' +
          '<td>' + apt.hospital + '</td>' +
          '<td>' + apt.specialty + '</td>' +
          '<td>' + formatDateDisplay(apt.date) + '</td>' +
          '<td><span class="time-link">' + timeStr + '</span></td>' +
          '<td>' +
            '<div class="action-buttons">' +
              '<button class="action-btn edit-btn" data-id="' + apt.id + '" aria-label="Edit">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>' +
              '</button>' +
              '<button class="action-btn delete-btn" data-id="' + apt.id + '" aria-label="Delete">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>' +
              '</button>' +
            '</div>' +
          '</td>' +
        '</tr>';
    });
  }

  var emptyCount = Math.max(0, 5 - appointments.length);
  for (var i = 0; i < emptyCount; i++) {
    html += '<tr class="empty-row"><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
  }

  appointmentTableBody.innerHTML = html;

  appointmentTableBody.querySelectorAll('.edit-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      editAppointment(btn.dataset.id);
    });
  });

  appointmentTableBody.querySelectorAll('.delete-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      deleteAppointment(btn.dataset.id);
    });
  });
}

filterUpdateBtn.addEventListener('click', applyFilters);

// Also apply filters on input change for real-time filtering
filterPatient.addEventListener('input', applyFilters);
filterDoctor.addEventListener('input', applyFilters);

function applyFilters() {
  var appointments = getAppointments();
  var patientQuery = filterPatient.value.trim().toLowerCase();
  var doctorQuery = filterDoctor.value.trim().toLowerCase();
  var dateFrom = filterDateFrom.value;
  var dateTo = filterDateTo.value;

  var filtered = appointments.filter(function (apt) {
    if (patientQuery && apt.patient.toLowerCase().indexOf(patientQuery) === -1) {
      return false;
    }
    if (doctorQuery && apt.doctor.toLowerCase().indexOf(doctorQuery) === -1) {
      return false;
    }
    if (dateFrom && apt.date < dateFrom) {
      return false;
    }
    if (dateTo && apt.date > dateTo) {
      return false;
    }
    return true;
  });

  renderDashboardTable(filtered);
}

function openModal(isEdit) {
  modalOverlay.classList.remove('hidden');
  modalTitle.textContent = isEdit ? 'Edit Appointment' : 'Schedule Appointment';
  clearErrors();
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  appointmentForm.reset();
  editingId = null;
  clearErrors();
}

bookAppointmentBtn.addEventListener('click', function () {
  editingId = null;
  openModal(false);
});

modalClose.addEventListener('click', closeModal);
modalCancelBtn.addEventListener('click', closeModal);

modalOverlay.addEventListener('click', function (e) {
  if (e.target === modalOverlay) {
    closeModal();
  }
});

// Close with Escape key
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && !modalOverlay.classList.contains('hidden')) {
    closeModal();
  }
});

appointmentForm.addEventListener('submit', function (e) {
  e.preventDefault();

  if (!validateForm()) {
    return;
  }

  var appointmentData = {
    patient: formPatient.value,
    doctor: formDoctor.value,
    hospital: formHospital.value,
    specialty: formSpecialty.value,
    date: formDate.value,
    time: formTime.value,
    reason: formReason.value,
  };

  var appointments = getAppointments();

  if (editingId) {
    // Update existing appointment
    appointments = appointments.map(function (apt) {
      if (apt.id === editingId) {
        return Object.assign({}, apt, appointmentData);
      }
      return apt;
    });
  } else {
    appointmentData.id = generateId();
    appointments.push(appointmentData);
  }

  saveAppointments(appointments);
  closeModal();
  refreshViews();
});

function validateForm() {
  var valid = true;
  clearErrors();

  if (!formPatient.value) {
    showError('errPatient', 'Patient name is required');
    formPatient.parentElement.classList.add('error');
    valid = false;
  }
  if (!formDoctor.value) {
    showError('errDoctor', 'Doctor name is required');
    formDoctor.parentElement.classList.add('error');
    valid = false;
  }
  if (!formHospital.value) {
    showError('errHospital', 'Hospital is required');
    formHospital.parentElement.classList.add('error');
    valid = false;
  }
  if (!formSpecialty.value) {
    showError('errSpecialty', 'Specialty is required');
    formSpecialty.parentElement.classList.add('error');
    valid = false;
  }
  if (!formDate.value) {
    showError('errDate', 'Date is required');
    formDate.parentElement.classList.add('error');
    valid = false;
  }
  if (!formTime.value) {
    showError('errTime', 'Time is required');
    formTime.parentElement.classList.add('error');
    valid = false;
  }

  return valid;
}

function showError(id, msg) {
  document.getElementById(id).textContent = msg;
}

function clearErrors() {
  var errors = document.querySelectorAll('.error-msg');
  errors.forEach(function (el) { el.textContent = ''; });
  var inputs = document.querySelectorAll('.input-with-icon.error');
  inputs.forEach(function (el) { el.classList.remove('error'); });
}

function editAppointment(id) {
  var appointments = getAppointments();
  var apt = appointments.find(function (a) { return a.id === id; });
  if (!apt) return;

  editingId = id;
  formPatient.value = apt.patient;
  formDoctor.value = apt.doctor;
  formHospital.value = apt.hospital;
  formSpecialty.value = apt.specialty;
  formDate.value = apt.date;
  formTime.value = apt.time;
  formReason.value = apt.reason || '';

  openModal(true);
}

function deleteAppointment(id) {
  if (!confirm('Are you sure you want to delete this appointment?')) return;

  var appointments = getAppointments();
  appointments = appointments.filter(function (a) { return a.id !== id; });
  saveAppointments(appointments);
  refreshViews();
}

function formatDateToISO(date) {
  var y = date.getFullYear();
  var m = String(date.getMonth() + 1).padStart(2, '0');
  var d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function formatDateDisplay(isoDate) {
  if (!isoDate) return '';
  var parts = isoDate.split('-');
  return parts[2] + '/' + parts[1] + '/' + parts[0];
}

function formatTime12(time24) {
  if (!time24) return '';
  var parts = time24.split(':');
  var h = parseInt(parts[0], 10);
  var m = parts[1];
  var ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return h + ':' + m + ' ' + ampm;
}

function refreshViews() {
  if (activeView === 'calendar') {
    renderCalendar();
  } else {
    applyFilters();
  }
}

function init() {
  filterDateFrom.value = '';
  filterDateTo.value = '';

  var existing = getAppointments();
  if (existing.length === 0) {
    var today = new Date();
    var inTwoDays = new Date(today.getTime() + 2 * 86400000);
    var sampleData = [
      {
        id: generateId(),
        patient: 'Henry James',
        doctor: 'James Marry',
        hospital: 'Salus Center (General Hospital)',
        specialty: 'Dermatology',
        date: formatDateToISO(today),
        time: '09:00',
        reason: 'Skin checkup',
      },
      {
        id: generateId(),
        patient: 'Henry James',
        doctor: 'James Marry',
        hospital: 'Ultracare (General Hospital)',
        specialty: 'Dermatology',
        date: formatDateToISO(inTwoDays),
        time: '12:00',
        reason: 'Follow-up visit',
      },
    ];
    saveAppointments(sampleData);
  }

  renderCalendar();
}

init();
