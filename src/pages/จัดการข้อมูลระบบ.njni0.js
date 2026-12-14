

import { session } from 'wix-storage';

$w.onReady(function () {

    const cached = session.getItem("memberRoles");


    const roleNames = JSON.parse(cached);
    console.log("สิทธิการใช้งาน:", roleNames);

    // 👉 เช็คว่าเป็น Trainer ไหม
    if (roleNames.includes("Trainer")) {

        // 🔒 disable ปุ่มทั้งหมด
        $w('#buttonDepartment').disable();
        $w('#buttonBranch').disable();
        $w('#buttonDlr').disable();
        $w('#buttonSecCategory').disable();
        $w('#buttonMainCategory').disable();
        $w('#buttonCourse').disable();
    }

});