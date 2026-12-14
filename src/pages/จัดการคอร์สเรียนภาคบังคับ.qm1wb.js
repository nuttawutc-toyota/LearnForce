import wixData from 'wix-data';

/* =========================
   GLOBAL STATE
========================= */
let selectedDepartmentIds = [];
let editingCourseId = null;
let courseSelectDelete;

// pagination
let allCourseRows = [];
let filteredCourseRows = [];
let currentPage = 1;
const PAGE_SIZE = 10;

// บันทึกข้อมูล
const DISPLAY_TIME = 6000;
const textStatus = $w("#textStatus");
textStatus.hide();

const COURSE_LESSON_COLLECTION = "42c6b0ada5bt1e3esf";
const COURSE_COLLECTION        = "12c4b1bf0ad7b1d";
const MAINCATEGORY_COLLECTION  = "12c1bybbuj0adb5dve2i";
const SECONCATEGORY_COLLECTION = "72cz1bbkv0adu2j7g";

/* =========================
   CACHE (โหลดครั้งเดียว)
========================= */
let cacheCourseLessons   = []; // ตารางคอร์สเรียนทั้งหมด
let cacheCourses         = []; // ตารางหลักสูตรทั้งหมด
let cacheMainCategories  = []; // ตารางหมวดหมู่หลักทั้งหมด
let cacheSecCategories   = []; // ตารางหมวดหมู่รองทั้งหมด

async function loadAllCache() {
    const [lessonRes, courseRes, mainCatRes, secCatRes] = await Promise.all([
        wixData.query(COURSE_LESSON_COLLECTION).limit(1000).find(),
        wixData.query(COURSE_COLLECTION).ascending("title_fld").limit(1000).find(),
        wixData.query(MAINCATEGORY_COLLECTION).ascending("number").limit(1000).find(),
        wixData.query(SECONCATEGORY_COLLECTION).ascending("subNumber").limit(1000).find()
    ]);

    cacheCourseLessons  = lessonRes.items;
    cacheCourses        = courseRes.items;
    cacheMainCategories = mainCatRes.items;
    cacheSecCategories  = secCatRes.items;

    console.log("✅ Cache loaded:",
        cacheCourseLessons.length, "lessons |",
        cacheCourses.length, "courses |",
        cacheMainCategories.length, "mainCat |",
        cacheSecCategories.length, "secCat"
    );
}

/* =========================
   PAGE READY
========================= */
$w.onReady(async () => {

    $w("#boxDetailCourse").collapse();

    $w('#boxPopupConfrim').hide();
    $w('#boxPopupDelete').hide();
    $w('#boxPopupSuccess').hide();
    $w('#boxPopupError').hide();


    $w('#buttonCancel').onClick(() => $w('#boxPopupConfrim').hide());

    console.log("✅ Page Ready");

    // โหลดทุกอย่างครั้งเดียว
    await loadAllCache();

    // build dropdown ฝั่งฟอร์ม
    buildFormCourseDropdown();
    buildFormMainCategoryDropdown();
    buildFormSecCategoryDropdown();
    buildFormCourseLessonDropdown();

    // โหลดตาราง CourseDepartmentMap + build dropdown ฝั่งตาราง
    await loadCourseDepartment();

    setupDepartmentRepeater();

    // ===== Filter chain ฝั่งฟอร์ม =====
    $w("#dropdownCourse").onChange(() => {
        const courseId = $w("#dropdownCourse").value;
        buildFormMainCategoryDropdown(courseId);
        buildFormSecCategoryDropdown(courseId, "");
        buildFormCourseLessonDropdown(courseId, "", "");
        selectNullInCourse();
        renderCourseDetail(null);
    });

    $w("#dropdownMainCategory").onChange(() => {
        const courseId  = $w("#dropdownCourse").value;
        const mainCatId = $w("#dropdownMainCategory").value;
        buildFormSecCategoryDropdown(courseId, mainCatId);
        buildFormCourseLessonDropdown(courseId, mainCatId, "");
        selectNullInCourse();
        renderCourseDetail(null);
    });

    $w("#dropdownSecCategory").onChange(() => {
        const courseId  = $w("#dropdownCourse").value;
        const mainCatId = $w("#dropdownMainCategory").value;
        const secCatId  = $w("#dropdownSecCategory").value;
        buildFormCourseLessonDropdown(courseId, mainCatId, secCatId);
        selectNullInCourse();
        renderCourseDetail(null);
    });

    $w("#dropdownCourseLesson").onChange(() => {
        const courseId = $w("#dropdownCourseLesson").value;
        if (!courseId) {
            selectNullInCourse();
            renderCourseDetail(null);
            return;
        }
        loadDepartmentForEdit(courseId);
        renderCourseDetail(courseId);
    });

    // ===== Filter chain ฝั่งตาราง =====
    $w("#dropdownFilterCourse").onChange(() => {
        const courseId = $w("#dropdownFilterCourse").value;
        buildTableMainCategoryDropdown(courseId);
        buildTableSecCategoryDropdown(courseId, "");
        applyTableFilter();
    });

    $w("#dropdownFilterMainCategory").onChange(() => {
        const courseId  = $w("#dropdownFilterCourse").value;
        const mainCatId = $w("#dropdownFilterMainCategory").value;
        buildTableSecCategoryDropdown(courseId, mainCatId);
        applyTableFilter();
    });

    $w("#dropdownFilterSecondaryCategory").onChange(() => {
        applyTableFilter();
    });

    $w("#buttonSelectAll").onClick(() => selectAllDepartments());
    $w("#buttonResetSelect").onClick(() => resetAllDepartments());

    $w("#pagination").onChange(() => {
        currentPage = $w("#pagination").currentPage;
        renderCoursePage();
    });
});

/* =========================
   FORM DROPDOWNS (จาก cache)
========================= */
function buildFormCourseDropdown() {
    $w("#dropdownCourse").options = [
        { label: "เลือกหลักสูตร", value: "" },
        ...cacheCourses.map(item => ({
            label: item.title_fld,
            value: item._id
        }))
    ];
    $w("#dropdownCourse").value = "";
}

function buildFormMainCategoryDropdown(courseId = "") {
    // กรองจาก cacheSecCategories → เอา reference (FK หมวดหมู่หลัก) ที่ตรง reference1 (FK หลักสูตร)
    const filtered = cacheSecCategories.filter(item => {
        if (!courseId) return true;
        const ref1 = typeof item.reference1 === "object" ? item.reference1._id : item.reference1;
        return ref1 === courseId;
    });

    const mainCatIds = [...new Set(
        filtered.map(item =>
            typeof item.reference === "object" ? item.reference._id : item.reference
        ).filter(Boolean)
    )];

    const options = cacheMainCategories
        .filter(item => !mainCatIds.length || mainCatIds.includes(item._id))
        .map(item => ({ label: item.title_fld, value: item._id }));

    $w("#dropdownMainCategory").options = [
        { label: "เลือกหมวดหมู่หลัก", value: "" },
        ...options
    ];
    $w("#dropdownMainCategory").value = "";
}

function buildFormSecCategoryDropdown(courseId = "", mainCatId = "") {
    const filtered = cacheSecCategories.filter(item => {
        const ref1 = typeof item.reference1 === "object" ? item.reference1._id : item.reference1;
        const ref  = typeof item.reference  === "object" ? item.reference._id  : item.reference;
        if (courseId  && ref1 !== courseId)  return false;
        if (mainCatId && ref  !== mainCatId) return false;
        return true;
    });

    $w("#dropdownSecCategory").options = [
        { label: "เลือกหมวดหมู่รอง", value: "" },
        ...filtered.map(item => ({ label: item.title_fld, value: item._id }))
    ];
    $w("#dropdownSecCategory").value = "";
}

function buildFormCourseLessonDropdown(courseId = "", mainCatId = "", secCatId = "") {
    const filtered = cacheCourseLessons.filter(item => {
        const ref  = typeof item.reference  === "object" ? item.reference._id  : item.reference;
        const ref1 = typeof item.reference1 === "object" ? item.reference1._id : item.reference1;
        const ref2 = typeof item.reference2 === "object" ? item.reference2._id : item.reference2;
        if (courseId  && ref  !== courseId)  return false;
        if (mainCatId && ref1 !== mainCatId) return false;
        if (secCatId  && ref2 !== secCatId)  return false;
        return true;
    });

    const sorted = [...filtered].sort((a, b) =>
        (a.title_fld || "").localeCompare(b.title_fld || "", "th", { numeric: true, sensitivity: "base" })
    );

    $w("#dropdownCourseLesson").options = [
        { label: "เลือกคอร์สเรียน", value: "" },
        ...sorted.map(item => ({ label: item.title_fld, value: item._id }))
    ];
    $w("#dropdownCourseLesson").value = "";
}


/* =========================
   TABLE DROPDOWNS (จาก cache)
========================= */

// เอาเฉพาะ courseLesson ที่มีอยู่ใน allCourseRows
function getActiveLessons() {
    const activeIds = new Set(allCourseRows.map(r => r._id));
    return cacheCourseLessons.filter(item => activeIds.has(item._id));
}

function buildTableCourseDropdown() {
    const activeLessons = getActiveLessons();

    const refCourseIds = [...new Set(
        activeLessons.map(item =>
            typeof item.reference === "object" ? item.reference._id : item.reference
        ).filter(Boolean)
    )];

    const options = cacheCourses
        .filter(item => refCourseIds.includes(item._id))
        .map(item => ({ label: item.title_fld, value: item._id }));

    $w("#dropdownFilterCourse").options = [
        { label: "เลือกทั้งหมด", value: "" },
        ...options
    ];
    $w("#dropdownFilterCourse").value = "";
}

function buildTableMainCategoryDropdown(courseId = "") {
    const activeLessons = getActiveLessons();

    const filtered = activeLessons.filter(item => {
        if (!courseId) return true;
        const ref = typeof item.reference === "object" ? item.reference._id : item.reference;
        return ref === courseId;
    });

    const mainCatIds = [...new Set(
        filtered.map(item =>
            typeof item.reference1 === "object" ? item.reference1._id : item.reference1
        ).filter(Boolean)
    )];

    const options = cacheMainCategories
        .filter(item => mainCatIds.includes(item._id))
        .map(item => ({ label: item.title_fld, value: item._id }));

    $w("#dropdownFilterMainCategory").options = [
        { label: "เลือกทั้งหมด", value: "" },
        ...options
    ];
    $w("#dropdownFilterMainCategory").value = "";
}

function buildTableSecCategoryDropdown(courseId = "", mainCatId = "") {
    const activeLessons = getActiveLessons();

    const filtered = activeLessons.filter(item => {
        const ref  = typeof item.reference  === "object" ? item.reference._id  : item.reference;
        const ref1 = typeof item.reference1 === "object" ? item.reference1._id : item.reference1;
        if (courseId  && ref  !== courseId)  return false;
        if (mainCatId && ref1 !== mainCatId) return false;
        return true;
    });

    const secCatIds = [...new Set(
        filtered.map(item =>
            typeof item.reference2 === "object" ? item.reference2._id : item.reference2
        ).filter(Boolean)
    )];

    const options = cacheSecCategories
        .filter(item => secCatIds.includes(item._id))
        .sort((a, b) => (a.subNumber || 0) - (b.subNumber || 0))
        .map(item => ({ label: item.title_fld, value: item._id }));  ///////////////////////////

    $w("#dropdownFilterSecondaryCategory").options = [
        { label: "เลือกทั้งหมด", value: "" },
        ...options
    ];
    $w("#dropdownFilterSecondaryCategory").value = "";
}

/* =========================
   APPLY TABLE FILTER (จาก cache)
========================= */
function applyTableFilter() {
    const filterCourseId  = $w("#dropdownFilterCourse").value;
    const filterMainCatId = $w("#dropdownFilterMainCategory").value;
    const filterSecCatId  = $w("#dropdownFilterSecondaryCategory").value;

    if (!filterCourseId && !filterMainCatId && !filterSecCatId) {
        filteredCourseRows = [...allCourseRows];
        updatePaginationAndRender();
        return;
    }

    // กรองจาก cache ไม่ต้อง query DB
    const matchedLessons = cacheCourseLessons.filter(item => {
        const ref  = typeof item.reference  === "object" ? item.reference._id  : item.reference;
        const ref1 = typeof item.reference1 === "object" ? item.reference1._id : item.reference1;
        const ref2 = typeof item.reference2 === "object" ? item.reference2._id : item.reference2;
        if (filterCourseId  && ref  !== filterCourseId)  return false;
        if (filterMainCatId && ref1 !== filterMainCatId) return false;
        if (filterSecCatId  && ref2 !== filterSecCatId)  return false;
        return true;
    });

    const matchedIds = new Set(matchedLessons.map(item => item._id));
    filteredCourseRows = allCourseRows.filter(row => matchedIds.has(row._id));

    updatePaginationAndRender();
}

/* =========================
   UPDATE PAGINATION & RENDER
   ⭐ แก้ bug: คืนค่า totalPages ให้ถูกต้องเสมอ
========================= */
function updatePaginationAndRender() {
    const totalPages = Math.max(1, Math.ceil(filteredCourseRows.length / PAGE_SIZE));

    // ⭐ ต้อง set totalPages ก่อน แล้วค่อย currentPage
    // และต้อง set currentPage = 1 ก่อน แล้วค่อย set totalPages ใหม่
    // เพื่อให้ Wix Pagination re-render ใหม่ทั้งหมด
    $w("#pagination").currentPage = 1;
    $w("#pagination").totalPages  = totalPages;
    $w("#pagination").currentPage = 1;
    currentPage = 1;


    renderCoursePage();
}

/* =========================
   REPEATER: DEPARTMENTS
========================= */
function setupDepartmentRepeater() {
    $w("#repeaterDepartments").onItemReady(($item, itemData) => {
        const deptId = itemData._id;
        renderState($item, deptId);
        $item("#textDepartment").onClick(() => toggleDepartment($item, deptId));
        $item("#btnSelect").onClick(() => toggleDepartment($item, deptId));
    });
}

function toggleDepartment($item, deptId) {
    if (selectedDepartmentIds.includes(deptId)) {
        selectedDepartmentIds = selectedDepartmentIds.filter(id => id !== deptId);
        resetButton($item);
    } else {
        selectedDepartmentIds.push(deptId);
        setSelected($item);
    }
    console.log("📌 Selected Departments:", selectedDepartmentIds);
}

function renderState($item, deptId) {
    selectedDepartmentIds.includes(deptId) ? setSelected($item) : resetButton($item);
}

function setSelected($item) {
    const btn  = $item("#btnSelect");
    const text = $item("#textDepartment");
    btn.label = "เลือกแล้ว";
    text.style.color           = "#FFFFFF";
    btn.style.backgroundColor  = "#ED1C24";
    btn.style.color            = "#FFFFFF";
    btn.style.borderColor      = "#ED1C24";
}

function resetButton($item) {
    const btn  = $item("#btnSelect");
    const text = $item("#textDepartment");
    btn.label = "เลือก";
    text.style.color           = "#000000";
    btn.style.backgroundColor  = "#FFFFFF";
    btn.style.color            = "#000000";
    btn.style.borderColor      = "#C9C9C9";
}

/* =========================
   TABLE + PAGINATION
========================= */
async function loadCourseDepartment() {
    const mapResult = await wixData.query("CourseDepartmentMap")
        .include("departmentID")
        .ascending("_createdDate")
        .limit(1000)
        .find();

    const courseMap        = {};
    const courseIds        = [];
    const courseCreatedMap = {};

    mapResult.items.forEach(item => {
        if (!item.courseID || !item.departmentID) return;
        const courseId  = item.courseID;
        const deptTitle = `${item.departmentID.title} (${item.departmentID.codeDepartment})`;
        const createdDate = item._createdDate;

        if (!courseMap[courseId]) {
            courseMap[courseId] = [];
            courseIds.push(courseId);
            courseCreatedMap[courseId] = createdDate;
        }
        if (!courseMap[courseId].includes(deptTitle)) {
            courseMap[courseId].push(deptTitle);
        }
    });

    // ดึงชื่อคอร์สจาก cache แทน query ใหม่
    const courseTitleMap = {};
    cacheCourseLessons.forEach(c => { courseTitleMap[c._id] = c.title_fld; });

    allCourseRows = courseIds.map(courseId => {
        const sortedDepartments = courseMap[courseId].sort((a, b) =>
            (a || "").localeCompare(b || "", "th", { numeric: true, sensitivity: "base" })
        );
        return {
            _id: courseId,
            courseTitle:    courseTitleMap[courseId] || "-",
            departmentText: sortedDepartments.join(", "),
            createdDate:    courseCreatedMap[courseId]
        };
    });

    allCourseRows.sort((a, b) =>
        (a.courseTitle || "").localeCompare(b.courseTitle || "", "th", { numeric: true, sensitivity: "base" })
    );

    filteredCourseRows = [...allCourseRows];

    // build dropdown ตารางจาก cache
    buildTableCourseDropdown();
    buildTableMainCategoryDropdown();
    buildTableSecCategoryDropdown();

    updatePaginationAndRender();
}

/* =========================
   RENDER PAGE
========================= */
function renderCoursePage() {
    const start    = (currentPage - 1) * PAGE_SIZE;
    const pageData = filteredCourseRows.slice(start, start + PAGE_SIZE);

    $w("#repeater1").data = pageData;
    $w("#repeater1").onItemReady(($item, itemData) => {
        $item("#txtCourse").text     = itemData.courseTitle;
        $item("#txtDepartment").text = itemData.departmentText;

        $item("#buttonEdit").onClick(() => {
            loadDepartmentForEdit(itemData._id);
            renderCourseDetail(itemData._id);
        });

        $item("#buttonDelete").onClick(() => {
            courseSelectDelete = itemData._id;
            renderCourseDetail(itemData._id);
            $w('#boxPopupConfrim').show();
        });
    });
}

/* =========================
   DELETE MODE
========================= */
$w("#buttonDeteleCompulsoryCourses").onClick(async () => {
    $w('#boxPopupConfrim').hide();
    if (!courseSelectDelete) return;
    $w("#boxPopupDelete").show();
    try {
        const result = await wixData.query("CourseDepartmentMap")
            .eq("courseID", courseSelectDelete)
            .limit(1000)
            .find();

        if (result.items.length === 0) {
            $w("#boxPopupDelete").hide();
            return;
        }

        const itemsInCurrentPage = filteredCourseRows.slice(
            (currentPage - 1) * PAGE_SIZE,
            currentPage * PAGE_SIZE
        ).length;
        const pageBeforeDelete = currentPage;

        await Promise.all(
            result.items.map(item => wixData.remove("CourseDepartmentMap", item._id))
        );

        // โหลด CourseDepartmentMap ใหม่ (ข้อมูลเปลี่ยน)
        await loadCourseDepartment();

        // re-apply filter ให้ตรงกับที่เลือกไว้
        applyTableFilter();

        // คำนวณหน้าหลังลบ
        const totalPages = Math.ceil(filteredCourseRows.length / PAGE_SIZE);
        if (itemsInCurrentPage === 1 && pageBeforeDelete > 1) {
            currentPage = pageBeforeDelete - 1;
        } else {
            currentPage = Math.min(pageBeforeDelete, totalPages || 1);
        }

        $w("#pagination").currentPage = currentPage;
        renderCoursePage();

        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);

        resetAllDepartments();
        courseSelectDelete = null;
        $w("#boxDetailCourse").collapse();

     

    } catch (err) {
        console.error("❌ ลบไม่สำเร็จ:", err);
        textStatus.text = `❌ ผิดพลาด: ${err.message || err}`;
        $w("#boxPopupDelete").hide();
        $w("#boxPopupError").show();
        setTimeout(() => {
            $w("#boxPopupError").hide();
        }, 3000);

    }
});

/* =========================
   EDIT MODE
========================= */
async function loadDepartmentForEdit(courseId) {
    console.log("✏️ EDIT COURSE:", courseId);
    editingCourseId    = courseId;
    selectedDepartmentIds = [];
    $w("#dropdownCourseLesson").value = courseId;

    const result = await wixData.query("CourseDepartmentMap")
        .eq("courseID", courseId)
        .find();

    result.items.forEach(item => {
        selectedDepartmentIds.push(
            typeof item.departmentID === "object" ? item.departmentID._id : item.departmentID
        );
    });

    selectedDepartmentIds = [...new Set(selectedDepartmentIds)];

    $w("#repeaterDepartments").forEachItem(($item, itemData) => {
        renderState($item, itemData._id);
    });
}

function selectNullInCourse() {
    editingCourseId       = null;
    selectedDepartmentIds = [];
    $w("#repeaterDepartments").forEachItem(($item, itemData) => resetButton($item));
}

function selectAllDepartments() {
    selectedDepartmentIds = [];
    $w("#repeaterDepartments").forEachItem(($item, itemData) => {
        selectedDepartmentIds.push(itemData._id);
        setSelected($item);
    });
    console.log("✅ SELECT ALL:", selectedDepartmentIds);
}

function resetAllDepartments() {
    selectedDepartmentIds = [];
    $w("#repeaterDepartments").forEachItem(($item, itemData) => resetButton($item));
    console.log("🔄 RESET ALL");
}

/* =========================
   COURSE DETAIL
========================= */
async function renderCourseDetail(courseId) {
    $w("#boxDetailCourse").expand();

    if (!courseId) {
        $w("#classtime").text = "";
        $w("#boxDetailCourse").collapse();
        return;
    }

    const dataset = $w("#dataset2");
    await dataset.setFilter(wixData.filter().eq("_id", courseId));

    const item = dataset.getCurrentItem();
    if (!item) return;

    const { startDate, endDate } = item;
    if (startDate && endDate) {
        $w("#classtime").text = `ระยะเวลา : ${formatDate(startDate)} - ${formatDate(endDate)}`;
    } else {
        $w("#classtime").text = "ระยะเวลา : เรียนได้ตลอดชีพ";
    }
}

function formatDate(date) {
    const d      = new Date(date);
    const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    return `${d.getDate()} ${months[d.getMonth()]} ${(d.getFullYear() + 543).toString().slice(-2)}`;
}

/* =========================
   SAVE
========================= */
$w("#buttonSave").onClick(async () => {
    const courseValue = $w("#dropdownCourseLesson").value;

    if (!courseValue) {
        textStatus.text = "⚠️ กรุณาเลือกคอร์สเรียน";
        textStatus.style.color = "#ff9900";
        textStatus.show();
        return;
    }

    if (selectedDepartmentIds.length === 0) {
        textStatus.text = "⚠️ กรุณาเลือกฝ่ายอย่างน้อย 1 ฝ่าย";
        textStatus.style.color = "#ff9900";
        textStatus.show();
        return;
    }

    try {
        textStatus.text = "กำลังบันทึกข้อมูล...";
        textStatus.style.color = "#00b050";
        textStatus.show();

        const existingResult = await wixData.query("CourseDepartmentMap")
            .eq("courseID", courseValue)
            .limit(1000)
            .find();

        const existingMap = {};
        existingResult.items.forEach(item => {
            const deptId = typeof item.departmentID === "object"
                ? item.departmentID._id : item.departmentID;
            existingMap[deptId] = item._id;
        });

        const existingDeptIds = Object.keys(existingMap);
        const deptToAdd    = selectedDepartmentIds.filter(id => !existingDeptIds.includes(id));
        const deptToRemove = existingDeptIds.filter(id => !selectedDepartmentIds.includes(id));

        await Promise.all([
            ...deptToAdd.map(deptId =>
                wixData.insert("CourseDepartmentMap", { courseID: courseValue, departmentID: deptId })
            ),
            ...deptToRemove.map(deptId =>
                wixData.remove("CourseDepartmentMap", existingMap[deptId])
            )
        ]);

        textStatus.text = "✅ เพิ่มข้อมูลสำเร็จ!";
        textStatus.style.color = "#00b050";
        textStatus.show();

        const page = currentPage;
        await loadCourseDepartment();

        // re-apply filter หลังบันทึก
        applyTableFilter();

        // ⭐ คืนหน้าเดิม
        const totalPages = Math.ceil(filteredCourseRows.length / PAGE_SIZE);
        currentPage = Math.min(page, totalPages || 1);
        $w("#pagination").currentPage = currentPage;
        renderCoursePage();

        setTimeout(() => textStatus.hide(), DISPLAY_TIME);

    } catch (err) {
        console.error("❌ เกิดข้อผิดพลาด:", err);
        textStatus.text = `❌ ผิดพลาด: ${err.message || err}`;
        textStatus.style.color = "#ff3b30";
        textStatus.show();
        setTimeout(() => textStatus.hide(), DISPLAY_TIME);
    }
});