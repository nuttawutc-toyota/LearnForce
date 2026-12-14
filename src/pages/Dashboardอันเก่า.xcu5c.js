import wixData from 'wix-data';

const Course      = "42c6b0ada5bt1e3esf";
const Lesson      = "o3ceb7ae2i5c";
const Evaluation  = "12c2bigibg5brdq2ewb8a7a3a6r";
const Dlr         = "DlrTkkGroup";
const Branch      = "BranchTkkGroup";
const Department  = "DepartmentTkkGroup";

let allMembers        = [];
let allEvals          = [];
let allLessons        = [];
let allCourses        = [];
let allCourseDeptMaps = [];
let totalLesson       = 0;
let totalCourseAll    = 0;

$w.onReady(async function () {
    await loadInitialData();

    $w("#htmlFilter").onMessage((event) => {
        const data = event.data;
        if (data.type === "filterChanged") {
            computeAndSend(data.dlrID, data.branchID, data.departmentID);
        }
    });

    $w("#htmlCourseDashboard").onMessage((event) => {
        const data = event.data;
        if (data.type === "courseFilterChanged") {
            cp_computeAndSend(
                data.courseID     || "",
                data.dlrID        || "",
                data.branchID     || "",
                data.departmentID || ""
            );
        }
    });
});

async function getAllItems(collectionId, query) {
    let allItems = [];
    let result = await query.limit(1000).find();
    allItems = allItems.concat(result.items);
    while (result.hasNext()) {
        result = await result.next();
        allItems = allItems.concat(result.items);
    }
    return allItems;
}

async function loadInitialData() {
    try {
        const now = new Date();

        // DLR/สาขา: เรียงตาม createdDate (อันเก่าขึ้นก่อน)
        // ฝ่าย: เรียงตามตัวอักษรไทย
        const [dlrList, branchList, departmentList] = await Promise.all([
            getAllItems(Dlr,        wixData.query(Dlr).ascending("_createdDate")),
            getAllItems(Branch,     wixData.query(Branch).ascending("_createdDate")),
            getAllItems(Department, wixData.query(Department))
        ]);

        const sortedDept = [...departmentList].sort((a, b) =>
            (a.title || a.name || "").localeCompare(b.title || b.name || "", "th")
        );

        $w("#htmlFilter").postMessage({
            type:           "filterOptions",
            dlrList:        dlrList,
            branchList:     branchList,
            departmentList: sortedDept
        });

        const [
            _totalLesson,
            _totalCourse,
            activeWithDate,
            activeNoEndDate,
            _totalExpiredCourse
        ] = await Promise.all([
            wixData.query(Lesson).count(),
            wixData.query(Course).count(),
            wixData.query(Course).gt("endDate", now).count(),
            wixData.query(Course).isEmpty("endDate").count(),
            wixData.query(Course).le("endDate", now).count()
        ]);

        totalLesson    = _totalLesson;
        totalCourseAll = _totalCourse;
        const totalActiveCourse  = activeWithDate + activeNoEndDate;
        const totalExpiredCourse = _totalExpiredCourse;

        [allMembers, allLessons, allEvals, allCourses, allCourseDeptMaps] = await Promise.all([
            getAllItems("MemberDetail",        wixData.query("MemberDetail")),
            getAllItems(Lesson,                wixData.query(Lesson)),
            getAllItems(Evaluation,            wixData.query(Evaluation)),
            getAllItems(Course,                wixData.query(Course)),
            getAllItems("CourseDepartmentMap", wixData.query("CourseDepartmentMap"))
        ]);

        $w("#htmlDashboard").postMessage({
            type:               "dashboardData",
            totalCourse:        totalCourseAll.toLocaleString(),
            totalLesson:        totalLesson.toLocaleString(),
            totalActiveCourse:  totalActiveCourse.toLocaleString(),
            totalExpiredCourse: totalExpiredCourse.toLocaleString()
        });

        computeAndSend("", "", "");
        cp_sendCourseOptions();

    } catch (error) {
        console.error("โหลดข้อมูลไม่สำเร็จ", error);
    }
}

function computeAndSend(dlrID, branchID, departmentID) {
    let filteredMembers = allMembers;
    if (dlrID)        filteredMembers = filteredMembers.filter(m => m.dlrID        === dlrID);
    if (branchID)     filteredMembers = filteredMembers.filter(m => m.branchID     === branchID);
    if (departmentID) filteredMembers = filteredMembers.filter(m => m.departmentID === departmentID);

    const memberIds   = filteredMembers.map(m => m.memberID);
    const memberIdSet = new Set(memberIds);
    const filteredEvals = allEvals.filter(ev => memberIdSet.has(ev.memberId));

    const lessonsByCourse = {};
    for (const lesson of allLessons) {
        const courseId = lesson.reference && typeof lesson.reference === 'object'
            ? lesson.reference._id : lesson.reference;
        if (!courseId) continue;
        if (!lessonsByCourse[courseId]) lessonsByCourse[courseId] = [];
        lessonsByCourse[courseId].push(lesson._id);
    }

    const requiredCoursesByDept = {};
    for (const row of allCourseDeptMaps) {
        const deptId   = row.departmentID;
        const courseId = row.courseID;
        if (!deptId || !courseId) continue;
        if (!requiredCoursesByDept[deptId]) requiredCoursesByDept[deptId] = new Set();
        requiredCoursesByDept[deptId].add(courseId);
    }

    let activeCourseIds;
    if (departmentID && requiredCoursesByDept[departmentID]) {
        activeCourseIds = requiredCoursesByDept[departmentID];
    } else if (departmentID) {
        activeCourseIds = new Set();
    } else {
        activeCourseIds = new Set(Object.keys(lessonsByCourse));
    }

    const filteredTotalCourse = activeCourseIds.size;
    let filteredTotalLesson = 0;
    for (const courseId of activeCourseIds)
        filteredTotalLesson += (lessonsByCourse[courseId] || []).length;

    const now = new Date();
    let filteredActiveCourse = 0, filteredExpiredCourse = 0;
    for (const course of allCourses) {
        if (!activeCourseIds.has(course._id)) continue;
        if (!course.endDate || course.endDate > now) filteredActiveCourse++;
        else                                          filteredExpiredCourse++;
    }

    const evalSet = new Set();
    for (const ev of filteredEvals)
        evalSet.add(`${ev.memberId}__${ev.courseID}__${ev.lessonID}`);
    const membersWithAnyEval = new Set(filteredEvals.map(ev => ev.memberId));

    let totalNotStarted = 0, totalCompleted = 0, totalLearning = 0;
    for (const member of filteredMembers) {
        const memberId = member.memberID;
        if (activeCourseIds.size === 0) { totalCompleted++; continue; }
        if (!membersWithAnyEval.has(memberId)) { totalNotStarted++; continue; }
        let isCompleted = true;
        outer:
        for (const courseId of activeCourseIds) {
            for (const lessonId of (lessonsByCourse[courseId] || [])) {
                if (!evalSet.has(`${memberId}__${courseId}__${lessonId}`)) {
                    isCompleted = false; break outer;
                }
            }
        }
        if (isCompleted) totalCompleted++;
        else             totalLearning++;
    }

    let totalPassed = 0, totalFailed = 0;
    for (const ev of filteredEvals) {
        const lesson   = allLessons.find(l => l._id === ev.lessonID);
        const courseId = lesson
            ? (lesson.reference && typeof lesson.reference === 'object'
                ? lesson.reference._id : lesson.reference)
            : ev.courseID;
        if (!activeCourseIds.has(courseId)) continue;
        if (ev.evaluation === "ผ่าน")         totalPassed++;
        else if (ev.evaluation === "ไม่ผ่าน") totalFailed++;
    }
    const totalExpected = memberIds.length * filteredTotalLesson;
    const totalNotEval  = totalExpected - (totalPassed + totalFailed);

    const lessonToCourse = {};
    for (const lesson of allLessons) {
        const courseId = lesson.reference && typeof lesson.reference === 'object'
            ? lesson.reference._id : lesson.reference;
        if (!courseId) continue;
        lessonToCourse[lesson._id] = courseId;
    }
    const courseTitleMap = {};
    for (const course of allCourses)
        courseTitleMap[course._id] = course.title_fld || course._id;

    const courseUserSet = {};
    for (const ev of filteredEvals) {
        if (!ev.lessonID || !ev.memberId) continue;
        const courseId = lessonToCourse[ev.lessonID];
        if (!courseId) continue;
        if (activeCourseIds.size > 0 && !activeCourseIds.has(courseId)) continue;
        if (!courseUserSet[courseId]) courseUserSet[courseId] = new Set();
        courseUserSet[courseId].add(ev.memberId);
    }
    const top5 = Object.entries(courseUserSet)
        .map(([id, s]) => [id, s.size])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    $w("#htmlDashboard").postMessage({
        type:               "dashboardData",
        totalCourse:        filteredTotalCourse.toLocaleString(),
        totalLesson:        filteredTotalLesson.toLocaleString(),
        totalActiveCourse:  filteredActiveCourse.toLocaleString(),
        totalExpiredCourse: filteredExpiredCourse.toLocaleString(),
        totalUser:          memberIds.length.toLocaleString(),
        totalLearning:      totalLearning.toLocaleString(),
        totalCompleted:     totalCompleted.toLocaleString(),
        totalNotStarted:    totalNotStarted.toLocaleString()
    });

    $w("#htmlChart").postMessage({
        type:            "chartData",
        totalCompleted:  totalCompleted.toLocaleString(),
        totalLearning:   totalLearning.toLocaleString(),
        totalNotStarted: totalNotStarted.toLocaleString()
    });

    $w("#htmlChart2").postMessage({
        type:         "chartEvalData",
        totalPassed:  totalPassed.toString(),
        totalFailed:  totalFailed.toString(),
        totalNotEval: totalNotEval.toString()
    });

    $w("#htmlChart3").postMessage({
        type:   "chartTopCourseData",
        labels: top5.map(([id]) => courseTitleMap[id] || id),
        values: top5.map(([, c]) => c)
    });
}


// ════════════════════════════════════════════════════
//  ส่วนที่ 2: Course Performance Dashboard
//  HTML Element: #htmlCourseDashboard
// ════════════════════════════════════════════════════

function cp_sendCourseOptions() {
    // คอร์ส: เรียงตามตัวอักษรไทย
    const courseOptions = allCourses
        .map(c => ({ _id: c._id, title: c.title_fld || c._id }))
        .sort((a, b) => a.title.localeCompare(b.title, "th"));

    $w("#htmlCourseDashboard").postMessage({
        type:    "courseOptions",
        courses: courseOptions
    });

    // DLR/สาขา: เรียงตาม createdDate, ฝ่าย: เรียงตัวอักษร
    Promise.all([
        getAllItems(Dlr,        wixData.query(Dlr).ascending("_createdDate")),
        getAllItems(Branch,     wixData.query(Branch).ascending("_createdDate")),
        getAllItems(Department, wixData.query(Department))
    ]).then(([dlrList, branchList, departmentList]) => {
        const sortedDept = departmentList
            .map(p => ({ _id: p._id, title: p.title || p.name || p._id }))
            .sort((a, b) => a.title.localeCompare(b.title, "th"));

        $w("#htmlCourseDashboard").postMessage({
            type:           "cpFilterOptions",
            dlrList:        dlrList.map(d => ({ _id: d._id, title: d.codeDlr    || d.title || d.name || d._id })),
            branchList:     branchList.map(b => ({ _id: b._id, title: b.codeBranch || b.title || b.name || b._id })),
            departmentList: sortedDept
        });
    }).catch(err => console.error("[CP] โหลด filter options ไม่สำเร็จ", err));
}

function cp_computeAndSend(courseID, dlrID, branchID, departmentID) {
    let filteredMembers = allMembers;
    if (dlrID)        filteredMembers = filteredMembers.filter(m => m.dlrID        === dlrID);
    if (branchID)     filteredMembers = filteredMembers.filter(m => m.branchID     === branchID);
    if (departmentID) filteredMembers = filteredMembers.filter(m => m.departmentID === departmentID);
    const memberIdSet = new Set(filteredMembers.map(m => m.memberID));

    if (!courseID) {
        $w("#htmlCourseDashboard").postMessage({
            type:         "coursePerformanceData",
            lessons:      [],
            evals:        [],
            totalMembers: filteredMembers.length
        });
        return;
    }

    // เรียงบทเรียนตาม _createdDate (เก่าสุดขึ้นก่อน)
    const targetLessons = allLessons
        .filter(l => {
            const cid = l.reference && typeof l.reference === 'object'
                ? l.reference._id : l.reference;
            return cid === courseID;
        })
        .sort((a, b) => new Date(a._createdDate) - new Date(b._createdDate));

    const lessonIdSet   = new Set(targetLessons.map(l => l._id));
    const filteredEvals = allEvals.filter(ev =>
        lessonIdSet.has(ev.lessonID) && memberIdSet.has(ev.memberId)
    );

    $w("#htmlCourseDashboard").postMessage({
        type:         "coursePerformanceData",
        lessons:      targetLessons.map(l => ({ _id: l._id, title: l.title_fld || l.title || l.name || l._id })),
        totalMembers: filteredMembers.length,
        evals:        filteredEvals.map(ev => ({
            lessonID:      ev.lessonID,
            memberId:      ev.memberId      || "",
            percent:       ev.percent       ?? null,
            percentbefore: ev.percentbefore ?? null,
            evaluation:    ev.evaluation    || ""
        }))
    });
}