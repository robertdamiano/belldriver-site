// ============================================================
// FORM MULTI-STEP, VALIDATION & SUBMISSION
// ============================================================

// EmailJS Initialization
emailjs.init("o1AEf6i_hMpniz6pq");

// Firebase Initialization
const firebaseConfig = {
  apiKey: "AIzaSyAOfuHOpaEsrraDkiHwZjiZVZoaGCX9SJU",
  authDomain: "bell-driver-site.firebaseapp.com",
  projectId: "bell-driver-site",
  storageBucket: "bell-driver-site.firebasestorage.app",
  messagingSenderId: "624522754795",
  appId: "1:624522754795:web:98309aa866c5ed081d1cae"
};
firebase.initializeApp(firebaseConfig);

// York Region city → route to Joe Lorefice; all others → info@belldriver.ca
const YORK_REGION_CITIES = new Set([
  'vaughan', 'maple', 'woodbridge', 'richmond hill', 'aurora',
  'east gwillimbury', 'georgina', 'newmarket', 'whitchurch-stouffville',
  'stouffville', 'markham', 'king', 'king city', 'schomberg', 'nobleton'
]);

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('registration-form')) return;

  const form = document.getElementById('registration-form');
  let currentStep = 1;
  let fileToUpload = null;

  // State Management
  const showStep = (step) => {
    document.querySelectorAll('.step-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.step-item').forEach(el => {
      const stepNum = parseInt(el.dataset.step);
      el.classList.remove('active', 'completed');
      if (stepNum < step) el.classList.add('completed');
      if (stepNum === step) el.classList.add('active');
    });
    document.getElementById(`step-${step}`).classList.add('active');
    currentStep = step;
    window.scrollTo({ top: document.querySelector('.register-card').offsetTop - 100, behavior: 'smooth' });
  };

  // Step indicator click — allow jumping back to completed steps only
  document.querySelectorAll('.step-item').forEach(el => {
    const handler = () => {
      const target = parseInt(el.dataset.step);
      if (target < currentStep) showStep(target);
    };
    el.addEventListener('click', handler);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') handler(); });
  });

  // Step 1 Validation
  const validateStep1 = () => {
    let isValid = true;
    const requiredInputIds = ['program_type', 'student_name', 'email', 'license_number', 'license_expiry', 'phone', 'cell', 'address', 'city', 'postal_code', 'intersection', 'intersection_2'];

    requiredInputIds.forEach(id => {
      const el = document.getElementById(id);
      const errorDiv = el.nextElementSibling;
      if (!el.value.trim()) {
        el.classList.add('error');
        if (errorDiv && errorDiv.classList.contains('form-error')) errorDiv.classList.add('visible');
        isValid = false;
      } else {
        el.classList.remove('error');
        if (errorDiv && errorDiv.classList.contains('form-error')) errorDiv.classList.remove('visible');

        if (id === 'email' && !/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(el.value)) {
          el.classList.add('error');
          errorDiv.textContent = 'Please enter a valid email address.';
          errorDiv.classList.add('visible');
          isValid = false;
        }
      }
    });

    const lic = document.getElementById('license_number');
    if (lic.value.trim() && lic.value.trim().length < 5) {
      lic.classList.add('error');
      lic.nextElementSibling.classList.add('visible');
      isValid = false;
    }

    const consent = document.getElementById('consent');
    if (!consent.checked) {
      document.getElementById('consent-error').classList.add('visible');
      isValid = false;
    } else {
      document.getElementById('consent-error').classList.remove('visible');
    }

    return isValid;
  };

  // Step 2: G1 upload is optional — always allow proceeding
  const validateStep2 = () => {
    document.getElementById('file-error').classList.remove('visible');
    return true;
  };

  // Online program has no class dates, so step 3 (Dates) is skipped
  const isOnline = () => document.getElementById('program_type').value === 'Online';

  // Navigation Logic
  document.getElementById('btn-next-1').addEventListener('click', () => { if (validateStep1()) showStep(2); });
  document.getElementById('btn-prev-2').addEventListener('click', () => showStep(1));
  document.getElementById('btn-next-2').addEventListener('click', () => { if (validateStep2()) showStep(isOnline() ? 4 : 3); });
  document.getElementById('btn-prev-3').addEventListener('click', () => showStep(2));
  document.getElementById('btn-next-3').addEventListener('click', () => showStep(4));
  document.getElementById('btn-prev-4').addEventListener('click', () => showStep(isOnline() ? 2 : 3));

  // Course Date Modal
  renderCourses(document.getElementById('course-list'), true);
  let selectedCourse = '';
  const modalOverlay = document.getElementById('date-modal-overlay');
  const modalConfirmBtn = document.getElementById('date-modal-confirm');
  const courseDisplay = document.getElementById('selected-course-display');
  const courseText = document.getElementById('selected-course-text');

  const openModal = () => {
    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  const closeModal = () => {
    modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  document.getElementById('btn-select-date').addEventListener('click', openModal);
  document.getElementById('date-modal-close').addEventListener('click', closeModal);
  document.getElementById('date-modal-cancel').addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });

  document.querySelectorAll('input[name="selected_course"]').forEach(radio => {
    radio.addEventListener('change', () => { modalConfirmBtn.disabled = false; });
  });

  modalConfirmBtn.addEventListener('click', () => {
    const checked = document.querySelector('input[name="selected_course"]:checked');
    if (!checked) return;
    selectedCourse = checked.value;
    const option = checked.closest('.course-option');
    const code = option.querySelector('.course-code').textContent;
    const type = option.querySelector('.course-type').textContent;
    courseText.textContent = `✓ Selected: ${code} — ${type}`;
    courseDisplay.style.display = 'block';
    closeModal();
  });

  // Deselect course
  const clearCourse = () => {
    selectedCourse = '';
    courseText.textContent = '';
    courseDisplay.style.display = 'none';
    document.querySelectorAll('input[name="selected_course"]').forEach(r => r.checked = false);
    modalConfirmBtn.disabled = true;
  };
  document.getElementById('btn-deselect-course').addEventListener('click', clearCourse);

  // Hide the Dates step for the online program and renumber Payment
  const updateProgramSteps = () => {
    const online = isOnline();
    document.getElementById('indicator-3').style.display = online ? 'none' : '';
    document.querySelector('#indicator-4 .step-number').textContent = online ? '3' : '4';
    document.getElementById('payment-step-num').textContent = online ? '3' : '4';
    document.getElementById('online-deposit-note').style.display = online ? '' : 'none';
    document.getElementById('inclass-deposit-note').style.display = online ? 'none' : '';
    if (online) clearCourse();
  };
  document.getElementById('program_type').addEventListener('change', updateProgramSteps);
  updateProgramSteps();

  // Remove visible error when typing
  document.querySelectorAll('.form-control').forEach(input => {
    input.addEventListener('input', () => {
      input.classList.remove('error');
      const err = input.nextElementSibling;
      if (err && err.classList.contains('form-error')) err.classList.remove('visible');
    });
  });
  document.getElementById('consent').addEventListener('change', () => {
    document.getElementById('consent-error').classList.remove('visible');
  });

  // Dropzone / File logic
  const fileInput = document.getElementById('g1_scan');
  const dropZone = document.getElementById('drop-zone');
  const filePreview = document.getElementById('file-preview');
  const previewImg = document.getElementById('preview-img');
  const previewName = document.getElementById('preview-name');

  const handleFile = (file) => {
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    const errorEl = document.getElementById('file-error');

    if (!validTypes.includes(file.type)) {
      errorEl.textContent = "Invalid file type. Please upload a JPG, PNG, or PDF.";
      errorEl.classList.add('visible');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      errorEl.textContent = "File is too large. Maximum size is 5MB.";
      errorEl.classList.add('visible');
      return;
    }

    errorEl.classList.remove('visible');
    fileToUpload = file;
    dropZone.style.display = 'none';
    filePreview.classList.add('visible');
    previewName.textContent = file.name;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => { previewImg.src = e.target.result; previewImg.style.display = 'block'; };
      reader.readAsDataURL(file);
    } else {
      previewImg.style.display = 'none';
    }
  };

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) handleFile(e.target.files[0]);
  });

  ['dragover', 'dragleave', 'drop'].forEach(evt => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (evt === 'dragover') dropZone.classList.add('drag-over');
      if (evt === 'dragleave' || evt === 'drop') dropZone.classList.remove('drag-over');
      if (evt === 'drop' && e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
    });
  });

  document.getElementById('btn-remove-file').addEventListener('click', () => {
    fileToUpload = null;
    fileInput.value = '';
    filePreview.classList.remove('visible');
    dropZone.style.display = 'block';
  });

  // Submission
  const submitBtn = document.getElementById('btn-submit');
  const submitText = document.getElementById('submit-text');
  const submitSpinner = document.getElementById('submit-spinner');

  const showToast = (msg, isError = false) => {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.className = `toast show ${isError ? 'error' : 'success'}`;
    setTimeout(() => { toast.classList.remove('show'); }, 5000);
  };

  document.getElementById('btn-submit').addEventListener('click', async () => {
    if (document.getElementById('website').value) return;

    const cityValue = document.getElementById('city').value.trim().toLowerCase();
    const isYorkRegion = YORK_REGION_CITIES.has(cityValue);

    const val = (id) => document.getElementById(id).value.trim();
    const street1 = val('intersection');
    const street2 = val('intersection_2');

    const formData = {
      program_type: val('program_type'),
      student_name: val('student_name'),
      high_school: val('high_school'),
      email: val('email'),
      license_number: val('license_number').toUpperCase(),
      license_expiry: val('license_expiry').replace(/-/g, '/'),
      phone: val('phone'),
      cell: val('cell'),
      address: val('address'),
      apt: val('apt'),
      city: val('city'),
      postal_code: val('postal_code'),
      intersection: `${street1} & ${street2}`,
      how_heard: val('how_heard'),
      selected_course: selectedCourse,
      recipient_email: isYorkRegion ? 'joe.belldriveredu@gmail.com' : 'info@belldriver.ca'
    };

    const course = COURSES.find(c => c.code === selectedCourse);
    const firstClass = course && course.sessions.find(s => Array.isArray(s))[0].replace(/-/g, '/');
    const pdfData = {
      ...formData,
      intersection_1: street1,
      intersection_2: street2,
      course_label: formData.program_type === 'Online' ? 'Online program'
        : course ? `${course.code}, ${course.label}, ${course.type}, first class ${firstClass}` : 'Not selected',
      terms_text: document.getElementById('terms-text').textContent.trim().replace(/\s+/g, ' '),
      deposit_text: document.getElementById(formData.program_type === 'Online' ? 'online-deposit-note' : 'inclass-deposit-note').textContent.trim(),
      submitted_at: new Date()
    };

    submitBtn.disabled = true;
    submitText.textContent = 'Sending...';
    submitSpinner.style.display = 'inline-block';

    try {
      // Upload G1 scan only if one was provided
      if (fileToUpload) {
        const storageRef = firebase.storage().ref();
        const timestamp = new Date().getTime();
        const fileName = `${timestamp}_${fileToUpload.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
        const licenseRef = storageRef.child(`g1-licenses/${fileName}`);
        const snapshot = await licenseRef.put(fileToUpload);
        formData.g1_license_url = await snapshot.ref.getDownloadURL();
      } else {
        formData.g1_license_url = '';
      }

      // A PDF failure shouldn't block the registration email
      formData.pdf_url = '';
      try {
        const pdf = await buildRegistrationPdf(pdfData);
        const safeName = formData.student_name.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40);
        const pdfRef = firebase.storage().ref().child(`registrations/${Date.now()}_${safeName}.pdf`);
        const pdfSnap = await pdfRef.put(pdf, { contentType: 'application/pdf' });
        formData.pdf_url = await pdfSnap.ref.getDownloadURL();
      } catch (pdfErr) {
        console.error('Registration PDF error:', pdfErr);
      }

      await emailjs.send("service_bellinfo", "template_mdf9b3g", formData);

      showToast("Application submitted successfully! We will contact you shortly.");

      form.reset();
      fileToUpload = null;
      filePreview.classList.remove('visible');
      dropZone.style.display = 'block';
      clearCourse();
      updateProgramSteps();
      showStep(1);

    } catch (err) {
      console.error("Submission error:", err);
      showToast("An error occurred. Please try again or contact us by phone.", true);
    } finally {
      submitBtn.disabled = false;
      submitText.textContent = 'Submit Application';
      submitSpinner.style.display = 'none';
    }
  });

});
