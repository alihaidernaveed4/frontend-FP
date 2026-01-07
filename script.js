const API_URL = 'http://localhost:5000/api';

if (document.getElementById('loginForm')) {
  document.getElementById('showSignup').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('signup-form').style.display = 'block';
  });

    document.getElementById('showLogin').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('signup-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
  });

  // Signup form submit
  document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value.trim();

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      alert(data.message);
      document.getElementById('signupForm').reset();
      document.getElementById('signup-form').style.display = 'none';
      document.getElementById('login-form').style.display = 'block';
    } catch (err) {
      document.getElementById('signupMsg').textContent = err.message;
    }
  });

  // Login form submit
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      if (data.role === 'admin') {
        localStorage.setItem('role', 'admin');
        window.location.href = 'admin.html';
      } else if (data.role === 'student') {
        localStorage.setItem('role', 'student');
        localStorage.setItem('roll_no', data.student.roll_no);
        localStorage.setItem('name', data.student.name);
        window.location.href = 'student.html';
      }
    } catch (err) {
      document.getElementById('loginMsg').textContent = err.message;
    }
  });
}

//////////////////////
// Admin page logic (admin.html)

if (document.getElementById('addSubjectForm')) {
  const subjectsList = document.getElementById('subjectsList');
  const addSubjectForm = document.getElementById('addSubjectForm');
  const subjectNameInput = document.getElementById('subjectName');
  const logoutBtn = document.getElementById('logoutBtn');

  // Check admin role
  if (localStorage.getItem('role') !== 'admin') {
    alert('Access denied');
    window.location.href = 'index.html';
  }

  // Load subjects
  async function loadSubjects() {
    const res = await fetch(`${API_URL}/subjects`);
    const subjects = await res.json();
    subjectsList.innerHTML = '';

    subjects.forEach(subject => {
      const li = document.createElement('li');
      li.textContent = subject.subject_name;

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.onclick = async () => {
        if (confirm(`Delete subject "${subject.subject_name}"?`)) {
          await fetch(`${API_URL}/subjects/${encodeURIComponent(subject.subject_name)}`, {
            method: 'DELETE',
          });
          loadSubjects();
        }
      };

      li.appendChild(deleteBtn);
      subjectsList.appendChild(li);
    });
  }

  addSubjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const subject_name = subjectNameInput.value.trim();
    if (!subject_name) return alert('Enter subject name');

    try {
      const res = await fetch(`${API_URL}/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject_name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      subjectNameInput.value = '';
      loadSubjects();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  logoutBtn.addEventListener('click', () => {
    localStorage.clear();
    window.location.href = 'index.html';
  });

  loadSubjects();
}

// Student page logic (student.html)

if (document.getElementById('studentName')) {
  const studentNameSpan = document.getElementById('studentName');
  const subjectsForm = document.getElementById('subjectsForm');
  const updateSubjectsBtn = document.getElementById('updateSubjectsBtn');
  const updateStudentForm = document.getElementById('updateStudentForm');
  const deleteAccountBtn = document.getElementById('deleteAccountBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  // Check student role
  if (localStorage.getItem('role') !== 'student') {
    alert('Access denied');
    window.location.href = 'index.html';
  }

  const roll_no = localStorage.getItem('roll_no');

  // Show student name
  studentNameSpan.textContent = localStorage.getItem('name');

  // Load all subjects with checkboxes and mark enrolled
  async function loadSubjects() {
    const res = await fetch(`${API_URL}/subjects`);
    const subjects = await res.json();

    const enrolledRes = await fetch(`${API_URL}/enrollments/${roll_no}`);
    const enrolledSubjects = await enrolledRes.json();

    subjectsForm.innerHTML = '';
    subjects.forEach(subject => {
      const label = document.createElement('label');
      label.style.display = 'block';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = subject.subject_name;
      if (enrolledSubjects.includes(subject.subject_name)) {
        checkbox.checked = true;
      }

      label.appendChild(checkbox);
      label.append(' ' + subject.subject_name);

      subjectsForm.appendChild(label);
    });
  }

  // Update enrolled subjects
  updateSubjectsBtn.addEventListener('click', async () => {
    const checkedSubjects = Array.from(subjectsForm.querySelectorAll('input[type=checkbox]:checked'))
      .map(cb => cb.value);

    try {
      const res = await fetch(`${API_URL}/enrollments/${roll_no}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjects: checkedSubjects }),
      });
      const data = await res.json();
      alert(data.message);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  // Load student info in update form
  async function loadStudentInfo() {
    try {
      const res = await fetch(`${API_URL}/students/${roll_no}`);
      const student = await res.json();

      document.getElementById('updateName').value = student.name;
      document.getElementById('updateEmail').value = student.email;
      document.getElementById('updatePassword').value = '';
    } catch (err) {
      alert('Error loading student info');
    }
  }

  // Update student info form submit
  updateStudentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('updateName').value.trim();
    const email = document.getElementById('updateEmail').value.trim();
    const password = document.getElementById('updatePassword').value.trim();

    try {
      const res = await fetch(`${API_URL}/students/${roll_no}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      alert(data.message);
      localStorage.setItem('name', name);
      studentNameSpan.textContent = name;
      document.getElementById('updatePassword').value = '';
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  // Delete account button
  deleteAccountBtn.addEventListener('click', async () => {
    if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) return;

    try {
      const res = await fetch(`${API_URL}/students/${roll_no}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      alert(data.message);
      localStorage.clear();
      window.location.href = 'index.html';
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  // Logout button
  logoutBtn.addEventListener('click', () => {
    localStorage.clear();
    window.location.href = 'index.html';
  });

  // Initial load
  loadSubjects();
  loadStudentInfo();
}
