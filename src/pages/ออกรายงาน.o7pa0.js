import {
  getAllMembers,
  getAllEvaluations,
  getAllMemberDetails,
  getAllCourseLessons,
  getAllLessons,
  getAllMandatoryMap
} from 'backend/dashboardService';
import wixData from 'wix-data';
import { generateCourseReport } from 'backend/reportExport';
import wixWindow from 'wix-window';

// ── state กลาง ──────────────────────────────────────────
let _data = null;
const DISPLAY_TIME = 6000;

// ── helpers ─────────────────────────────────────────────
const toOptions = (items, labelFn, valueFn) =>
  items.map(i => ({ label: labelFn(i), value: valueFn(i) }));

const setOptions = (dropdownId, options, placeholder = 'ทั้งหมด') => {
  $w(dropdownId).options = [
    { label: `-- ${placeholder} --`, value: '' },
    ...options
  ];
  $w(dropdownId).value = '';
};

// ════════════════════════════════════════════════════════
// onReady
// ════════════════════════════════════════════════════════
$w.onReady(async function () {
  $w("#textStatus").hide();
  console.log('🔄 กำลังโหลดข้อมูล...');

  const [
    allMembersRaw,
    allResults,
    allMemberDetails,
    courseItems,
    lessonItems,
    mandatoryItems,
    companies,
    branches,
    departments,
    curricula,
    mainCats,
    subCats
  ] = await Promise.all([
    getAllMembers(),
    getAllEvaluations(),
    getAllMemberDetails(),
    getAllCourseLessons(),
    getAllLessons(),
    getAllMandatoryMap(),
    wixData.query('DlrTkkGroup').ascending('title').limit(1000).find(),
    wixData.query('BranchTkkGroup').ascending('title').limit(1000).find(),
    wixData.query('DepartmentTkkGroup').ascending('title').limit(1000).find(),
    wixData.query('12c4b1bf0ad7b1d').ascending('title_fld').limit(1000).find(),
    wixData.query('12c1bybbuj0adb5dve2i').ascending('title_fld').limit(1000).find(),
    wixData.query('72cz1bbkv0adu2j7g').ascending('title_fld').limit(1000).find()
  ]);

  const validMemberIds = new Set(allMembersRaw.map(m => m._id));

  _data = {
    validMemberIds,
    allResults,
    allMemberDetails,
    courseItems,
    lessonItems,
    mandatoryItems,
    companies:          companies.items,
    branches:           branches.items,
    departments:        departments.items,
    curricula:          curricula.items,
    mainCats:           mainCats.items,
    subCats:            subCats.items,
    companyMap:         Object.fromEntries(companies.items.map(c => [c._id, c.title])),
    branchMap:          Object.fromEntries(branches.items.map(b => [b._id, b.title])),
    departmentMap:      Object.fromEntries(departments.items.map(d => [d._id, d.title])),
    // ── sort maps ──────────────────────────────────────
    companyCreatedMap:  Object.fromEntries(
      companies.items.map(c => [c._id, new Date(c._createdDate).getTime()])
    ),
    branchCreatedMap:   Object.fromEntries(
      branches.items.map(b => [b._id, new Date(b._createdDate).getTime()])
    ),
  };

  console.log('✅ โหลดข้อมูลสำเร็จ');

  // ── populate เริ่มต้น ──────────────────────────────────
  populateCurriculum();
  populateMainCat('');
  populateSubCat('', '');
  populateCourseLesson('', '', '');
  populateCompany();
  populateDepartment();
  setOptions('#dropdownBranch', [], 'เลือกสาขา');
  setOptions('#dropdownCompulsory', [
    { label: 'บังคับ',    value: 'บังคับ' },
    { label: 'ไม่บังคับ', value: 'ไม่บังคับ' }
  ], 'เลือกประเภท');

  // ════════════════════════════════════════════════════════
  // CHAIN EVENTS — 4 ทิศทาง
  // ════════════════════════════════════════════════════════

  // หลักสูตร → กรองลงมา
  $w('#dropdownCourse').onChange(() => {
    const curricId = $w('#dropdownCourse').value;
    populateMainCat(curricId);
    populateSubCat(curricId, '');
    populateCourseLesson(curricId, '', '');
    $w('#dropdownMain').value  = '';
    $w('#dropdownSecon').value = '';
    $w('#dropdownCourseLesson').value = '';
  });

  // หมวดหมู่หลัก → sync หลักสูตรขึ้น + กรองลงมา
  $w('#dropdownMain').onChange(() => {
    const mainId = $w('#dropdownMain').value;

    if (mainId && !$w('#dropdownCourse').value) {
      const sub = _data.subCats.find(s => s.reference === mainId);
      if (sub?.reference1) $w('#dropdownCourse').value = sub.reference1;
    }

    const curricId = $w('#dropdownCourse').value;
    populateSubCat(curricId, mainId);
    populateCourseLesson(curricId, mainId, '');
    $w('#dropdownSecon').value = '';
    $w('#dropdownCourseLesson').value = '';
  });

  // หมวดหมู่รอง → sync หลักสูตร/หมวดหมู่หลักขึ้น + กรองลงมา
  $w('#dropdownSecon').onChange(() => {
    const subId = $w('#dropdownSecon').value;

    if (subId) {
      const sub = _data.subCats.find(s => s._id === subId);

      if (sub?.reference1 && !$w('#dropdownCourse').value) {
        $w('#dropdownCourse').value = sub.reference1;
      }

      if (sub?.reference && !$w('#dropdownMain').value) {
        populateMainCat(sub.reference1);
        $w('#dropdownMain').value = sub.reference;
      }
    }

    const curricId = $w('#dropdownCourse').value;
    const mainId   = $w('#dropdownMain').value;
    populateCourseLesson(curricId, mainId, subId);
    $w('#dropdownCourseLesson').value = '';
  });

  // คอร์สเรียน → sync ขึ้นทุกอัน
  $w('#dropdownCourseLesson').onChange(() => {
    const courseId = $w('#dropdownCourseLesson').value;

    if (courseId) {
      const course = _data.courseItems.find(c => c._id === courseId);

      if (course?.reference) {
        $w('#dropdownCourse').value = course.reference;
      }

      if (course?.reference1) {
        populateMainCat(course.reference);
        $w('#dropdownMain').value = course.reference1;
      }

      if (course?.reference2) {
        populateSubCat(course.reference, course.reference1);
        $w('#dropdownSecon').value = course.reference2;
      }
    }
  });

  // บริษัท → สาขา
  $w('#dropdownCompany').onChange(() => {
    populateBranch($w('#dropdownCompany').value);
    $w('#dropdownBranch').value = '';
  });

  // ── ปุ่มบันทึก ─────────────────────────────────────────
  $w('#buttonSave').onClick(() => {
    onSave();
  });

});

// ════════════════════════════════════════════════════════
// POPULATE functions
// ════════════════════════════════════════════════════════

function populateCurriculum() {
  const opts = toOptions(_data.curricula, i => i.title_fld, i => i._id);
  setOptions('#dropdownCourse', opts, 'เลือกหลักสูตร');
}

function populateMainCat(curricId) {
  const linkedMainIds = new Set(
    _data.subCats
      .filter(s => !curricId || s.reference1 === curricId)
      .map(s => s.reference)
  );
  const filtered = _data.mainCats.filter(m => !curricId || linkedMainIds.has(m._id));
  const opts = toOptions(filtered, i => i.title_fld, i => i._id);
  setOptions('#dropdownMain', opts, 'เลือกหมวดหมู่หลัก');
}

function populateSubCat(curricId, mainId) {
  const filtered = _data.subCats.filter(s =>
    (!curricId || s.reference1 === curricId) &&
    (!mainId   || s.reference  === mainId)
  );
  const opts = toOptions(filtered, i => i.title_fld, i => i._id);
  setOptions('#dropdownSecon', opts, 'เลือกหมวดหมู่รอง');
}

function populateCourseLesson(curricId, mainId, subId) {
  const filtered = _data.courseItems.filter(c =>
    (!curricId || c.reference  === curricId) &&
    (!mainId   || c.reference1 === mainId)   &&
    (!subId    || c.reference2 === subId)
  );
  const opts = toOptions(filtered, i => i.title_fld, i => i._id);
  setOptions('#dropdownCourseLesson', opts, 'เลือกคอร์สเรียน');
}

function populateCompany() {
  const opts = toOptions(
    _data.companies,
    i => `${i.codeDlr ? i.codeDlr + '-' : ''}${i.title}`,
    i => i._id
  );
  setOptions('#dropdownCompany', opts, 'เลือกบริษัท');
}

function populateBranch(companyId) {
  const filtered = _data.branches.filter(b => !companyId || b.dlrID === companyId);
  const opts = toOptions(
    filtered,
    i => `${i.codeBranch ? i.codeBranch + '-' : ''}${i.title}`,
    i => i._id
  );
  setOptions('#dropdownBranch', opts, 'เลือกสาขา');
}

function populateDepartment() {
  const opts = toOptions(_data.departments, i => i.title, i => i._id);
  setOptions('#dropdownDepartment', opts, 'เลือกฝ่าย');
}

// ════════════════════════════════════════════════════════
// SORT — บริษัท (createdDate) → สาขา (createdDate) → ฝ่าย (ก-ฮ) → ชื่อ (ก-ฮ)
// ════════════════════════════════════════════════════════

function sortStudents(students) {
  const { companyCreatedMap, branchCreatedMap } = _data;

  return [...students].sort((a, b) => {
    // 1. บริษัท — เก่าสุดก่อน
    const companyA = companyCreatedMap[a.companyId] ?? Infinity;
    const companyB = companyCreatedMap[b.companyId] ?? Infinity;
    if (companyA !== companyB) return companyA - companyB;

    // 2. สาขา — เก่าสุดก่อน
    const branchA = branchCreatedMap[a.branchId] ?? Infinity;
    const branchB = branchCreatedMap[b.branchId] ?? Infinity;
    if (branchA !== branchB) return branchA - branchB;

    // 3. ฝ่าย — ก-ฮ
    const deptCmp = (a.departmentName ?? '').localeCompare(b.departmentName ?? '', 'th');
    if (deptCmp !== 0) return deptCmp;

    // 4. ชื่อ — ก-ฮ
    return (a.firstName ?? '').localeCompare(b.firstName ?? '', 'th');
  });
}

// ════════════════════════════════════════════════════════
// ON SAVE
// ════════════════════════════════════════════════════════

async function onSave() {

  const selectedCourseId   = $w('#dropdownCourseLesson').value;
  const selectedCompulsory = $w('#dropdownCompulsory').value;
  const selectedCompanyId  = $w('#dropdownCompany').value;
  const selectedBranchId   = $w('#dropdownBranch').value;
  const selectedDeptId     = $w('#dropdownDepartment').value;

  if (!selectedCourseId || !selectedCompulsory) {
    console.warn('⚠️ กรุณาเลือกคอร์สเรียน และประเภทบังคับ/ไม่บังคับ');
    showStatus("⚠️ กรุณาเลือกคอร์สเรียน และประเภทบังคับ/ไม่บังคับ", true);
    return;
  }

  const {
    validMemberIds, allResults, allMemberDetails,
    lessonItems, mandatoryItems,
    companies, branches, departments,
    courseItems
  } = _data;

  const lessonsOfCourse = lessonItems.filter(l => l.reference === selectedCourseId);
  const totalLessons    = lessonsOfCourse.length;

  const mandatoryDeptIds = new Set(
    mandatoryItems
      .filter(m => m.courseID === selectedCourseId)
      .map(m => m.departmentID)
  );

  const resultsOfCourse = allResults.filter(r =>
    r.courseID === selectedCourseId && validMemberIds.has(r.memberId)
  );

  let members = allMemberDetails.filter(d => validMemberIds.has(d.memberID));
  if (selectedCompanyId) members = members.filter(m => m.dlrID        === selectedCompanyId);
  if (selectedBranchId)  members = members.filter(m => m.branchID     === selectedBranchId);
  if (selectedDeptId)    members = members.filter(m => m.departmentID === selectedDeptId);

  const formatCompany    = (id) => { const r = companies.find(c => c._id === id);   return r ? `${r.codeDlr}-${r.title}`                  : '-'; };
  const formatBranch     = (id) => { const r = branches.find(b => b._id === id);    return r ? `${r.codeBranch}-${r.title}`               : '-'; };
  const formatDepartment = (id) => { const r = departments.find(d => d._id === id); return r ? `${r.title} (${r.codeDepartment})`         : '-'; };

  // buildInfo — รวม raw fields สำหรับ sort
  const buildInfo = (member) => {
    const passedLessonIds = new Set(
      resultsOfCourse
        .filter(r => r.memberId === member.memberID && r.evaluation === 'ผ่าน')
        .map(r => r.lessonID)
    );
    const passedCount  = lessonsOfCourse.filter(l => passedLessonIds.has(l._id)).length;
    const branchRaw    = _data.branches.find(b => b._id === member.branchID);
    const deptRaw      = _data.departments.find(d => d._id === member.departmentID);

    return {
      memberID:       member.memberID,
      employeeCode:   member.employeeCode,
      firstName:      member.firstName,
      lastName:       member.lastName,
      company:        formatCompany(member.dlrID),
      branch:         formatBranch(member.branchID),
      department:     formatDepartment(member.departmentID),
      passedLessons:  passedCount,
      totalLessons,
      // raw fields สำหรับ sort (PDF ไม่ได้ใช้)
      companyId:      member.dlrID,
      branchId:       member.branchID,
      departmentName: deptRaw?.title  ?? '',
    };
  };

  const courseItem         = courseItems.find(c => c._id === selectedCourseId);
  const selectedCompanyRaw = companies.find(c => c._id === selectedCompanyId);
  const selectedBranchRaw  = branches.find(b => b._id === selectedBranchId);
  const selectedDeptRaw    = departments.find(d => d._id === selectedDeptId);

  const reportInfo = {
    courseName:    courseItem?.title_fld || selectedCourseId,
    courseType:    selectedCompulsory,
    lessonTotal:   totalLessons,
    generatedDate: new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' }),
    instructor:    courseItem?.newField || '-',
    company:       selectedCompanyRaw ? `${selectedCompanyRaw.codeDlr}-${selectedCompanyRaw.title}`    : 'ทั้งหมด',
    branch:        selectedBranchRaw  ? `${selectedBranchRaw.codeBranch}-${selectedBranchRaw.title}`   : 'ทั้งหมด',
    department:    selectedDeptRaw    ? `${selectedDeptRaw.title} (${selectedDeptRaw.codeDepartment})` : 'ทั้งหมด',
  };

  // ─── CASE A: บังคับ ───────────────────────────────────
  if (selectedCompulsory === 'บังคับ') {

    const mandatoryMembers = members.filter(m => mandatoryDeptIds.has(m.departmentID));
    const students = sortStudents(
      mandatoryMembers
        .map(buildInfo)
        .filter(i => i.passedLessons < i.totalLessons)
    ).map((s, idx) => ({ ...s, no: idx + 1 }));

    console.log(`❌ ยังไม่ครบ: ${students.length} คน`);
    showStatuswait("กำลังบันทึกข้อมูล...", false);

    try {
      $w('#buttonSave').disable();
      const url = await generateCourseReport(reportInfo, students);
      console.log("URL:", url);
      showStatus("✅ ออกรายงานข้อมูลสำเร็จ", false);
      await wixWindow.openLightbox("เอกสารรายงาน", { url });
    } catch (e) {
      console.error('PDF Error:', e.message);
      showStatus("❌ เกิดข้อผิดพลาด", true);
    } finally {
      $w('#buttonSave').enable();
    }
  }

  // ─── CASE B: ไม่บังคับ ───────────────────────────────
  else if (selectedCompulsory === 'ไม่บังคับ') {

    const memberIdsWithRecord = new Set(resultsOfCourse.map(r => r.memberId));
    const students = sortStudents(
      members
        .filter(m =>
          !mandatoryDeptIds.has(m.departmentID) &&
          !memberIdsWithRecord.has(m.memberID)
        )
        .map(m => {
          const branchRaw = _data.branches.find(b => b._id === m.branchID);
          const deptRaw   = _data.departments.find(d => d._id === m.departmentID);
          return {
            memberID:       m.memberID,
            employeeCode:   m.employeeCode,
            firstName:      m.firstName,
            lastName:       m.lastName,
            company:        formatCompany(m.dlrID),
            branch:         formatBranch(m.branchID),
            department:     formatDepartment(m.departmentID),
            passedLessons:  0,
            totalLessons,
            // raw fields สำหรับ sort
            companyId:      m.dlrID,
            branchId:       m.branchID,
            departmentName: deptRaw?.title ?? '',
          };
        })
    ).map((s, idx) => ({ ...s, no: idx + 1 }));

    console.log(`⏳ ยังไม่เริ่มเรียน: ${students.length} คน`);
    showStatuswait("กำลังบันทึกข้อมูล...", false);

    try {
      $w('#buttonSave').disable();
      const url = await generateCourseReport(reportInfo, students);
      console.log("URL:", url);
      showStatus("✅ ออกรายงานข้อมูลสำเร็จ", false);
      await wixWindow.openLightbox("เอกสารรายงาน", { url });
    } catch (e) {
      console.error('PDF Error:', e.message);
      showStatus("❌ เกิดข้อผิดพลาด", true);
    } finally {
      $w('#buttonSave').enable();
    }
  }
}

// ════════════════════════════════════════════════════════
// STATUS helpers
// ════════════════════════════════════════════════════════

function showStatus(message, isError = false) {
  const textStatus = $w("#textStatus");
  textStatus.text        = message;
  textStatus.style.color = isError ? "#e53935" : "#2e7d32";
  textStatus.show();
  setTimeout(() => textStatus.hide(), DISPLAY_TIME);
}

function showStatuswait(message, isError = false) {
  const textStatus = $w("#textStatus");
  textStatus.text        = message;
  textStatus.style.color = isError ? "#e53935" : "#2e7d32";
  textStatus.show();
}