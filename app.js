/**
 * KLEF Registration Assistant - Mobile-First Step-by-Step Wizard Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements - Screens
  const screenBranch = document.getElementById('screen-branch');
  const screenSubject = document.getElementById('screen-subject');
  const screenSummary = document.getElementById('screen-summary');
  
  // Progress & Navigation
  const progressWrapper = document.getElementById('progress-wrapper');
  const progressStepText = document.getElementById('progress-step-text');
  const progressPercentText = document.getElementById('progress-percent-text');
  const progressFill = document.getElementById('progress-fill');
  const subjectTabsContainer = document.getElementById('subject-tabs-container');
  
  // Sticky Bottom Bar
  const bottomBar = document.getElementById('bottom-bar');
  const prevStepBtn = document.getElementById('prev-step-btn');
  const nextStepBtn = document.getElementById('next-step-btn');
  const clearSubjectBtn = document.getElementById('clear-subject-btn');
  const navSummaryBtn = document.getElementById('nav-summary-btn');

  // Step 2 Subject View Elements
  const subjectCodeTag = document.getElementById('subject-code-tag');
  const subjectTitle = document.getElementById('subject-title');
  const subjectSearchInput = document.getElementById('subject-search-input');
  const facultyOptionsList = document.getElementById('faculty-options-list');

  // Step 3 Summary View Elements
  const ticketBranchName = document.getElementById('ticket-branch-name');
  const summarySubjectsContainer = document.getElementById('summary-subjects-container');
  const changeBranchBtn = document.getElementById('change-branch-btn');
  const exportImageBtn = document.getElementById('export-image-btn');
  const copySummaryBtn = document.getElementById('copy-summary-btn');

  // Modal Elements
  const ticketModal = document.getElementById('ticket-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const canvasContainer = document.getElementById('canvas-container');
  const downloadLink = document.getElementById('download-link');

  // Branch Labels
  const BRANCH_TITLES = {
    'cse_ece_dayscholars': 'CSE, CS&IT, AI&DS, ECE (Dayscholars)',
    'cse_ece_hostelers': 'CSE, CS&IT, AI&DS, ECE (Hostelers)',
    'cse_iot': 'CSE (IoT)',
    'ce': 'Civil Engineering (CE)',
    'eee': 'Electrical & Electronics Engineering (EEE)',
    'me': 'Mechanical Engineering (ME)',
    'trimester_dayscholars': 'CSE, AI&DS, CS&IT, ECE (Dayscholars - Trimester)',
    'trimester_hostelers': 'CSE, AI&DS, CS&IT, ECE (Hostelers - Trimester)'
  };

  // State Variables
  let currentScreen = 'branch'; // 'branch', 'subject', 'summary'
  let selectedBranch = null;
  let currentSubjectIndex = 0;
  let priorities = loadPriorities();

  init();

  function init() {
    // Register Service Worker for PWA
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then(reg => {
          console.log('PWA ServiceWorker registered with scope: ', reg.scope);
        }).catch(err => {
          console.error('ServiceWorker registration failed: ', err);
        });
      });
    }

    // Restore saved branch
    const savedBranch = localStorage.getItem('klef_selected_branch');
    if (savedBranch && REGISTRATION_DATA[savedBranch]) {
      selectedBranch = savedBranch;
    }

    // Restore saved screen & step index
    const savedScreen = localStorage.getItem('klef_current_screen');
    const savedIndex = parseInt(localStorage.getItem('klef_current_subject_index'), 10);

    if (savedBranch && REGISTRATION_DATA[savedBranch]) {
      highlightSelectedBranchCard();
    }

    // Attach Branch Card Event Listeners
    document.querySelectorAll('.branch-card').forEach(card => {
      card.addEventListener('click', () => {
        const b = card.dataset.branch;
        selectBranch(b);
      });
    });

    // Navigation Buttons
    prevStepBtn.addEventListener('click', handlePrevStep);
    nextStepBtn.addEventListener('click', handleNextStep);
    clearSubjectBtn.addEventListener('click', handleClearCurrentSubject);
    navSummaryBtn.addEventListener('click', () => showScreen('summary'));
    changeBranchBtn.addEventListener('click', () => showScreen('branch'));

    const ticketBackBtn = document.getElementById('ticket-back-btn');
    const summaryBottomBackBtn = document.getElementById('summary-bottom-back-btn');
    if (ticketBackBtn) ticketBackBtn.addEventListener('click', () => showScreen('subject'));
    if (summaryBottomBackBtn) summaryBottomBackBtn.addEventListener('click', () => showScreen('subject'));

    // Export Action Listeners
    exportImageBtn.addEventListener('click', openTicketModal);
    copySummaryBtn.addEventListener('click', copyTextSummary);
    modalCloseBtn.addEventListener('click', closeTicketModal);

    // Subject Search Listener
    subjectSearchInput.addEventListener('input', (e) => {
      renderFacultyOptions(e.target.value);
    });

    // Restore user position or start at branch
    if (savedBranch && savedScreen) {
      if (!isNaN(savedIndex)) currentSubjectIndex = savedIndex;
      showScreen(savedScreen);
    } else {
      showScreen('branch');
    }
  }

  function loadPriorities() {
    try {
      const stored = localStorage.getItem('klef_registration_priorities_v1');
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      console.error(e);
      return {};
    }
  }

  function savePriorities() {
    try {
      localStorage.setItem('klef_registration_priorities_v1', JSON.stringify(priorities));
    } catch (e) {
      console.error(e);
    }
  }

  function getBranchPriorities(branchKey) {
    if (!priorities[branchKey]) priorities[branchKey] = {};
    return priorities[branchKey];
  }

  function getBranchCourses(branchKey) {
    const branchData = REGISTRATION_DATA[branchKey];
    if (!branchData) return [];

    const map = {};
    for (const [secCode, secCourses] of Object.entries(branchData)) {
      for (const [cCode, cObj] of Object.entries(secCourses)) {
        const code = cObj.course_code || cCode;
        const name = cObj.course_name;

        if (!map[code]) {
          map[code] = {
            course_code: code,
            course_name: name,
            options: []
          };
        }

        const exists = map[code].options.find(
          o => o.section === secCode && o.faculty_id === cObj.faculty_id
        );
        if (!exists) {
          map[code].options.push({
            section: secCode,
            faculty_name: cObj.faculty_name,
            faculty_id: cObj.faculty_id
          });
        }
      }
    }
    return Object.values(map);
  }

  function selectBranch(branchKey) {
    selectedBranch = branchKey;
    localStorage.setItem('klef_selected_branch', selectedBranch);
    highlightSelectedBranchCard();
    currentSubjectIndex = 0;
    showScreen('subject');
  }

  function highlightSelectedBranchCard() {
    document.querySelectorAll('.branch-card').forEach(card => {
      if (card.dataset.branch === selectedBranch) {
        card.classList.add('selected');
      } else {
        card.classList.remove('selected');
      }
    });
  }

  // Screen Switcher Logic with Navigation Persistence
  function showScreen(screenName) {
    currentScreen = screenName;

    // Save screen position to localStorage
    localStorage.setItem('klef_current_screen', currentScreen);
    localStorage.setItem('klef_current_subject_index', currentSubjectIndex.toString());

    screenBranch.classList.remove('active');
    screenSubject.classList.remove('active');
    screenSummary.classList.remove('active');

    if (screenName === 'branch') {
      screenBranch.classList.add('active');
      progressWrapper.style.display = 'none';
      subjectTabsContainer.style.display = 'none';
      bottomBar.style.display = 'none';
      navSummaryBtn.style.display = 'none';
    } else if (screenName === 'subject') {
      screenSubject.classList.add('active');
      progressWrapper.style.display = 'block';
      subjectTabsContainer.style.display = 'flex';
      bottomBar.style.display = 'flex';
      navSummaryBtn.style.display = 'inline-flex';
      
      renderSubjectStep();
    } else if (screenName === 'summary') {
      screenSummary.classList.add('active');
      progressWrapper.style.display = 'none';
      subjectTabsContainer.style.display = 'none';
      bottomBar.style.display = 'none';
      navSummaryBtn.style.display = 'none';

      renderSummaryScreen();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Render Step 2: Subject Step View
  function renderSubjectStep() {
    if (!selectedBranch) return;

    const courses = getBranchCourses(selectedBranch);
    if (courses.length === 0) return;

    if (currentSubjectIndex < 0) currentSubjectIndex = 0;
    if (currentSubjectIndex >= courses.length) currentSubjectIndex = courses.length - 1;

    // Save active subject index position
    localStorage.setItem('klef_current_subject_index', currentSubjectIndex.toString());

    const course = courses[currentSubjectIndex];
    const branchPrio = getBranchPriorities(selectedBranch);

    // Calculate ACTUAL Completion Percentage based on subjects with >= 1 priority selected
    let completedCount = 0;
    courses.forEach(c => {
      if ((branchPrio[c.course_code] || []).length > 0) {
        completedCount++;
      }
    });

    const totalCourses = courses.length;
    const percent = Math.round((completedCount / totalCourses) * 100);

    progressStepText.textContent = `Step ${currentSubjectIndex + 1} of ${totalCourses}`;
    progressPercentText.textContent = `${completedCount}/${totalCourses} Completed (${percent}%)`;
    progressFill.style.width = `${percent}%`;

    // Render Subject Tabs Navigation
    renderSubjectTabs(courses);

    // Subject Card Header
    subjectCodeTag.textContent = course.course_code;
    subjectTitle.textContent = course.course_name;
    subjectSearchInput.value = '';

    // Render Faculty Options
    renderFacultyOptions();

    // Update Next/Back button text
    if (currentSubjectIndex === 0) {
      prevStepBtn.textContent = '← Branch';
    } else {
      prevStepBtn.textContent = '← Previous';
    }

    if (currentSubjectIndex === courses.length - 1) {
      nextStepBtn.textContent = 'Finish & View Ticket →';
    } else {
      nextStepBtn.textContent = 'Next Subject →';
    }
  }

  // Render horizontal tabs for subjects
  function renderSubjectTabs(courses) {
    subjectTabsContainer.innerHTML = '';
    const branchPrio = getBranchPriorities(selectedBranch);

    courses.forEach((c, idx) => {
      const tab = document.createElement('div');
      const isSelected = idx === currentSubjectIndex;
      const hasPriorities = (branchPrio[c.course_code] || []).length > 0;

      let cls = 'tab-pill';
      if (isSelected) cls += ' active';
      if (hasPriorities) cls += ' completed';

      tab.className = cls;
      tab.textContent = `${hasPriorities ? '✓ ' : ''}${idx + 1}. ${c.course_code}`;

      tab.addEventListener('click', () => {
        currentSubjectIndex = idx;
        renderSubjectStep();
      });

      subjectTabsContainer.appendChild(tab);
    });
  }

  // Render Faculty Option Cards for current subject
  function renderFacultyOptions(filterTerm = '') {
    facultyOptionsList.innerHTML = '';

    const courses = getBranchCourses(selectedBranch);
    const course = courses[currentSubjectIndex];
    if (!course) return;

    const branchPrio = getBranchPriorities(selectedBranch);
    const coursePrio = branchPrio[course.course_code] || [];

    const term = filterTerm.toLowerCase().trim();
    const filtered = course.options.filter(opt => {
      if (!term) return true;
      return opt.faculty_name.toLowerCase().includes(term) ||
             opt.section.toLowerCase().includes(term) ||
             opt.faculty_id.includes(term);
    });

    if (filtered.length === 0) {
      facultyOptionsList.innerHTML = `<div class="empty-state">No matching faculty options found.</div>`;
      return;
    }

    filtered.forEach(opt => {
      const prioIndex = coursePrio.findIndex(
        p => p.section === opt.section && p.faculty_id === opt.faculty_id
      );
      const isSelected = prioIndex !== -1;
      const rank = isSelected ? prioIndex + 1 : null;

      const card = document.createElement('div');
      card.className = `faculty-option-card ${isSelected ? 'selected' : ''}`;

      let badgeCls = 'p-tag-circle';
      let badgeText = '+';
      if (isSelected) {
        if (rank === 1) badgeCls += ' p-1';
        else if (rank === 2) badgeCls += ' p-2';
        else if (rank === 3) badgeCls += ' p-3';
        else badgeCls += ' p-other';
        badgeText = `P${rank}`;
      }

      card.innerHTML = `
        <div class="faculty-main-info">
          <span class="fac-name">${opt.faculty_name}</span>
          <div class="fac-meta-line">
            <span class="sec-badge">Sec ${opt.section}</span>
            <span>ID: ${opt.faculty_id}</span>
          </div>
        </div>
        <div class="${badgeCls}">${badgeText}</div>
      `;

      card.addEventListener('click', () => {
        toggleOptionPriority(course.course_code, opt);
      });

      facultyOptionsList.appendChild(card);
    });
  }

  function toggleOptionPriority(courseCode, opt) {
    const branchPrio = getBranchPriorities(selectedBranch);
    if (!branchPrio[courseCode]) branchPrio[courseCode] = [];

    const list = branchPrio[courseCode];
    const idx = list.findIndex(p => p.section === opt.section && p.faculty_id === opt.faculty_id);

    if (idx !== -1) {
      list.splice(idx, 1);
    } else {
      list.push({
        section: opt.section,
        faculty_name: opt.faculty_name,
        faculty_id: opt.faculty_id
      });
    }

    savePriorities();
    renderSubjectStep();
  }

  function handleNextStep() {
    const courses = getBranchCourses(selectedBranch);
    if (currentSubjectIndex < courses.length - 1) {
      currentSubjectIndex++;
      renderSubjectStep();
    } else {
      showScreen('summary');
    }
  }

  function handlePrevStep() {
    if (currentSubjectIndex > 0) {
      currentSubjectIndex--;
      renderSubjectStep();
    } else {
      showScreen('branch');
    }
  }

  function handleClearCurrentSubject() {
    const courses = getBranchCourses(selectedBranch);
    const course = courses[currentSubjectIndex];
    if (!course) return;

    const branchPrio = getBranchPriorities(selectedBranch);
    if (branchPrio[course.course_code]) {
      delete branchPrio[course.course_code];
      savePriorities();
      renderSubjectStep();
    }
  }

  // Render Step 3: Summary Ticket
  function renderSummaryScreen() {
    if (!selectedBranch) return;

    ticketBranchName.textContent = `Branch: ${BRANCH_TITLES[selectedBranch] || selectedBranch}`;
    summarySubjectsContainer.innerHTML = '';

    const courses = getBranchCourses(selectedBranch);
    const branchPrio = getBranchPriorities(selectedBranch);

    courses.forEach((course, idx) => {
      const code = course.course_code;
      const prios = branchPrio[code] || [];

      const block = document.createElement('div');
      block.className = 'summary-subject-block';

      let rowsHtml = '';
      if (prios.length === 0) {
        rowsHtml = `<div style="font-size:12px; color:var(--text-muted); font-style:italic;">No priorities selected</div>`;
      } else {
        rowsHtml = prios.map((p, pIdx) => {
          const rank = pIdx + 1;
          let badgeBg = 'var(--p-other-bg)';
          if (rank === 1) badgeBg = 'var(--p1-bg)';
          else if (rank === 2) badgeBg = 'var(--p2-bg)';
          else if (rank === 3) badgeBg = 'var(--p3-bg)';

          return `
            <div class="summary-p-row">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="background:${badgeBg}; color:#fff; font-size:10px; font-weight:700; padding:2px 6px; border-radius:4px;">P${rank}</span>
                <span style="font-weight:500;">${p.faculty_name} (${p.faculty_id})</span>
              </div>
              <span class="sec-badge">${p.section}</span>
            </div>
          `;
        }).join('');
      }

      block.innerHTML = `
        <div class="summary-subj-head">
          <span class="summary-subj-title">${course.course_name} (${code})</span>
          <button class="btn-edit-subj" data-index="${idx}">Edit</button>
        </div>
        <div>
          ${rowsHtml}
        </div>
      `;

      block.querySelector('.btn-edit-subj').addEventListener('click', () => {
        currentSubjectIndex = idx;
        showScreen('subject');
      });

      summarySubjectsContainer.appendChild(block);
    });
  }

  // Copy Summary Text to Clipboard
  function copyTextSummary() {
    const courses = getBranchCourses(selectedBranch);
    const branchPrio = getBranchPriorities(selectedBranch);

    let textArr = [`=== KLEF Registration Selection (${BRANCH_TITLES[selectedBranch]}) ===\n`];
    courses.forEach(c => {
      const prios = branchPrio[c.course_code] || [];
      textArr.push(`📚 ${c.course_name} (${c.course_code}):`);
      if (prios.length === 0) {
        textArr.push(`   - None selected`);
      } else {
        prios.forEach((p, idx) => {
          textArr.push(`   P${idx + 1}: Section ${p.section} — ${p.faculty_name} (${p.faculty_id})`);
        });
      }
      textArr.push('');
    });

    navigator.clipboard.writeText(textArr.join('\n')).then(() => {
      alert('Copied registration summary to clipboard!');
    }).catch(err => console.error(err));
  }

  // Canvas Image Ticket Exporter
  function openTicketModal() {
    generateTicketCanvas();
    ticketModal.classList.add('active');
  }

  function closeTicketModal() {
    ticketModal.classList.remove('active');
  }

  function generateTicketCanvas() {
    canvasContainer.innerHTML = '';
    const courses = getBranchCourses(selectedBranch);
    const branchPrio = getBranchPriorities(selectedBranch);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const width = 720;
    let contentHeight = 220;
    courses.forEach(c => {
      const prios = branchPrio[c.course_code] || [];
      contentHeight += 44 + Math.max(1, prios.length) * 32 + 16;
    });

    canvas.width = width * 2;
    canvas.height = contentHeight * 2;
    canvas.style.width = width + 'px';
    canvas.style.height = contentHeight + 'px';

    ctx.scale(2, 2);

    // Background
    ctx.fillStyle = '#0f0f11';
    ctx.fillRect(0, 0, width, contentHeight);

    // Header Box
    ctx.fillStyle = '#18181c';
    ctx.roundRect(24, 24, width - 48, 110, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Logo & Header text
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(44, 44, 36, 36);
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.fillStyle = '#09090b';
    ctx.fillText('KL', 52, 69);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText('KLEF Y26 Registration Ticket', 96, 56);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '13px Inter, sans-serif';
    ctx.fillText(`Branch: ${BRANCH_TITLES[selectedBranch] || selectedBranch}`, 96, 80);
    ctx.fillText(`Date Saved: ${new Date().toLocaleDateString()}`, 96, 100);

    let currentY = 158;

    courses.forEach(course => {
      const prios = branchPrio[course.course_code] || [];
      const rowHeight = 44 + Math.max(1, prios.length) * 32;

      ctx.fillStyle = '#18181c';
      ctx.roundRect(24, currentY, width - 48, rowHeight, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 15px Inter, sans-serif';
      ctx.fillText(`${course.course_name}`, 44, currentY + 30);

      ctx.fillStyle = '#71717a';
      ctx.font = '500 12px monospace';
      ctx.fillText(`${course.course_code}`, width - 110, currentY + 30);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.moveTo(44, currentY + 42);
      ctx.lineTo(width - 44, currentY + 42);
      ctx.stroke();

      let itemY = currentY + 66;

      if (prios.length === 0) {
        ctx.fillStyle = '#71717a';
        ctx.font = '13px Inter, sans-serif';
        ctx.fillText('No priorities selected', 44, itemY);
      } else {
        prios.forEach((p, idx) => {
          const rank = idx + 1;
          let badgeBg = '#52525b';
          if (rank === 1) badgeBg = '#10b981';
          else if (rank === 2) badgeBg = '#3b82f6';
          else if (rank === 3) badgeBg = '#8b5cf6';

          ctx.fillStyle = badgeBg;
          ctx.roundRect(44, itemY - 14, 28, 20, 4);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.fillText(`P${rank}`, 52, itemY);

          ctx.fillStyle = '#f4f4f5';
          ctx.font = '500 13px Inter, sans-serif';
          ctx.fillText(`${p.faculty_name} (${p.faculty_id})`, 84, itemY);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.roundRect(width - 96, itemY - 14, 52, 20, 4);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px monospace';
          ctx.fillText(`${p.section}`, width - 82, itemY);

          itemY += 32;
        });
      }

      currentY += rowHeight + 14;
    });

    canvasContainer.appendChild(canvas);
    downloadLink.href = canvas.toDataURL('image/png');
  }

});
