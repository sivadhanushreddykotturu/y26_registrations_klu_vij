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
  const summaryBottomBackBtn = document.getElementById('summary-bottom-back-btn');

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
          console.log('PWA ServiceWorker registered');
        }).catch(err => console.error(err));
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
    if (summaryBottomBackBtn) summaryBottomBackBtn.addEventListener('click', () => showScreen('subject'));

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

  function showScreen(screenName) {
    currentScreen = screenName;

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

  function renderSubjectStep() {
    if (!selectedBranch) return;

    const courses = getBranchCourses(selectedBranch);
    if (courses.length === 0) return;

    if (currentSubjectIndex < 0) currentSubjectIndex = 0;
    if (currentSubjectIndex >= courses.length) currentSubjectIndex = courses.length - 1;

    localStorage.setItem('klef_current_subject_index', currentSubjectIndex.toString());

    const course = courses[currentSubjectIndex];
    const branchPrio = getBranchPriorities(selectedBranch);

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

    renderSubjectTabs(courses);

    subjectCodeTag.textContent = course.course_code;
    subjectTitle.textContent = course.course_name;
    subjectSearchInput.value = '';

    renderFacultyOptions();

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

});
