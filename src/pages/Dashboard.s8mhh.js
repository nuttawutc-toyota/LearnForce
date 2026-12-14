
/*

import wixData from 'wix-data';
import { getAllMembers } from 'backend/memberService'; // 👈 import จาก backend

const Evaluation = "12c2bigibg5brdq2ewb8a7a3a6r";
const Lesson = "o3ceb7ae2i5c";
const CoureLesson = "42c6b0ada5bt1e3esf";

$w.onReady(async function () {
  const htmlComp = $w('#html1');

  htmlComp.onMessage(async (event) => {
    if (event.data.type === 'FETCH_DATA') {

      const [
        courses,
        lessons,
        allResults,
        allMemberDetails,
        allMembersRaw,     // 👈 เปลี่ยนมาจาก backend
        companies,
        branches,
        departments,
        mandatoryMap
      ] = await Promise.all([

        wixData.query(CoureLesson)
          .ascending("title_fld")
          .limit(1000)
          .find(),

        wixData.query(Lesson).limit(1000).find(),

        wixData.query(Evaluation).limit(1000).find(),

        wixData.query('MemberDetail').limit(1000).find(),

        getAllMembers(), // 👈 เรียก backend แทน query ตรง

        wixData.query('DlrTkkGroup')
          .ascending("_createdDate")
          .limit(100)
          .find(),

        wixData.query('BranchTkkGroup')
          .ascending("_createdDate")
          .limit(500)
          .find(),

        wixData.query('DepartmentTkkGroup')
          .ascending("title")
          .limit(100)
          .find(),

        wixData.query('CourseDepartmentMap').limit(1000).find()
      ]);

      // 🔥 allMembersRaw คือ array โดยตรง (ไม่มี .items แล้ว)
      const validMemberIds = new Set(
        allMembersRaw.map(m => m._id)
      );

      // ส่วนที่เหลือเหมือนเดิมทุกอย่าง...
      const members = allMemberDetails.items.filter(detail =>
        validMemberIds.has(detail.memberID)
      );

      const results = allResults.items.filter(result =>
        validMemberIds.has(result.memberId)
      );

      const coursesSorted = courses.items.sort((a, b) =>
        (a.title_fld || "").localeCompare(b.title_fld || "", 'th')
      );

      const departmentsSorted = departments.items.sort((a, b) =>
        (a.title || "").localeCompare(b.title || "", 'th')
      );

      const companiesFormatted = companies.items.map(item => ({
        ...item,
        title: `${item.codeDlr || ''}${item.title ? '-' + item.title : ''}`
      }));

      const branchesFormatted = branches.items.map(item => ({
        ...item,
        title: `${item.codeBranch || ''}${item.title ? '-' + item.title : ''}`
      }));

      const departmentsFormatted = departmentsSorted.map(item => ({
        ...item,
        title: `${item.title || ''}${
          item.codeDepartment ? ' (' + item.codeDepartment + ')' : ''
        }`
      }));

      htmlComp.postMessage({
        type: 'DATA_READY',
        data: {
          courses: coursesSorted,
          lessons: lessons.items,
          results,
          members,
          companies: companiesFormatted,
          branches: branchesFormatted,
          departments: departmentsFormatted,
          mandatoryMap: mandatoryMap.items
        }
      });
    }
  });
});
*/
import {
  getAllMembers,
  getAllEvaluations,
  getAllMemberDetails,
  getAllCourseLessons,
  getAllLessons,
  getAllMandatoryMap
} from 'backend/dashboardService';
import wixData from 'wix-data';

const Evaluation = "12c2bigibg5brdq2ewb8a7a3a6r";
const Lesson = "o3ceb7ae2i5c";
const CoureLesson = "42c6b0ada5bt1e3esf";

$w.onReady(async function () {
  const htmlComp = $w('#html1');

  htmlComp.onMessage(async (event) => {
    if (event.data.type !== 'FETCH_DATA') return;

    const [
      allMembersRaw,       // array โดยตรง (จาก backend)
      allResults,          // array โดยตรง (จาก backend)
      allMemberDetails,    // array โดยตรง (จาก backend)
      courseItems,         // array โดยตรง (จาก backend)
      lessonItems,         // array โดยตรง (จาก backend)
      mandatoryItems,      // array โดยตรง (จาก backend)
      companies,           // { items } ปกติ (query ตรง)
      branches,            // { items } ปกติ (query ตรง)
      departments          // { items } ปกติ (query ตรง)
    ] = await Promise.all([
      getAllMembers(),
      getAllEvaluations(),
      getAllMemberDetails(),
      getAllCourseLessons(),
      getAllLessons(),
      getAllMandatoryMap(),

      // 3 อันนี้ข้อมูลน้อย ไม่เกิน 1000 — query ตรงได้เลย
      wixData.query('DlrTkkGroup').ascending('_createdDate').limit(1000).find(),
      wixData.query('BranchTkkGroup').ascending('_createdDate').limit(1000).find(),
      wixData.query('DepartmentTkkGroup').ascending('title').limit(1000).find()
    ]);

    // ---- กรอง member ที่ active จริงๆ ----
    const validMemberIds = new Set(allMembersRaw.map(m => m._id));

    // ไม่ต้องใส่ .items แล้ว เพราะ backend return array โดยตรง
    const members = allMemberDetails.filter(detail =>
      validMemberIds.has(detail.memberID)
    );

    const results = allResults.filter(result =>
      validMemberIds.has(result.memberId)
    );

    // ---- จัดเรียง / format ----
    const coursesSorted = courseItems.sort((a, b) =>
      (a.title_fld || '').localeCompare(b.title_fld || '', 'th')
    );

    const departmentsSorted = departments.items.sort((a, b) =>
      (a.title || '').localeCompare(b.title || '', 'th')
    );

    const companiesFormatted = companies.items.map(item => ({
      ...item,
      title: `${item.codeDlr || ''}${item.title ? '-' + item.title : ''}`
    }));

    const branchesFormatted = branches.items.map(item => ({
      ...item,
      title: `${item.codeBranch || ''}${item.title ? '-' + item.title : ''}`
    }));

    const departmentsFormatted = departmentsSorted.map(item => ({
      ...item,
      title: `${item.title || ''}${
        item.codeDepartment ? ' (' + item.codeDepartment + ')' : ''
      }`
    }));

    htmlComp.postMessage({
      type: 'DATA_READY',
      data: {
        courses: coursesSorted,
        lessons: lessonItems,       // ไม่ต้อง .items
        results,                    // ไม่ต้อง .items
        members,                    // ไม่ต้อง .items
        companies: companiesFormatted,
        branches: branchesFormatted,
        departments: departmentsFormatted,
        mandatoryMap: mandatoryItems  // ไม่ต้อง .items
      }
    });
  });
});