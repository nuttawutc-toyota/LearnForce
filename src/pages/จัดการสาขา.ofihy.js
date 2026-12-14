import wixData from "wix-data";
import { session } from "wix-storage";

const DISPLAY_TIME = 6000;

let selectedBranchId;




$w.onReady(() => {
    loadDlrDropdown();

    // ตั้งค่าเริ่มต้นให้ซ่อน popup
    $w('#boxPopupConfrim').hide();
    $w('#boxPopupDelete').hide();
    $w('#boxPopupSuccess').hide();
    $w('#boxPopupError').hide();

    // ปุ่มปิด popup
    $w('#buttonCancel').onClick(() => {
        $w('#boxPopupConfrim').hide();
    });


	// ซ่อนสถานะเริ่มต้น
    $w("#textStatus").hide();

    const dataset = $w("#dataset1");

    dataset.onReady(async () => {
        const savedId = session.getItem("lastBranchId");
        if (!savedId) return;

        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง lastBranchId เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ lastBranchId ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastBranchId");
    });
});



async function loadDlrDropdown() {
    try {
        const result = await wixData.query("DlrTkkGroup")
            .ascending("_createdDate") // 👈 เรียงตามวันที่สร้าง (เก่าสุด → ใหม่สุด)
            .find();

        //console.log("DLR ทั้งหมด:", result.items);

        const options = [
            { label: "เลือกดีลเลอร์", value: "" }, // ค่าเริ่มต้น
            ...result.items.map(item => ({
                label: item.title,   // แสดงชื่อ
                value: item._id      // เก็บ _id
            }))
        ];

        $w("#dropdownDlr").options = options;
        $w("#dropdownDlr").value = "";

    } catch (error) {
        console.error("❌ โหลด DLR ไม่สำเร็จ:", error);
    }
}


$w("#buttonDeteleDlr").onClick(async () => {
    $w('#boxPopupConfrim').hide();

    if (!selectedBranchId) {
        console.error("❌ ไม่มี selectedBranchId ให้ลบ");
        return;
    }
    $w("#boxPopupDelete").show();
    try {
        await wixData.remove("BranchTkkGroup", selectedBranchId);
        console.log("✅ ลบสำเร็จ:", selectedBranchId);
        await $w("#dataset1").refresh();

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const savedId = session.getItem("lastBranchId");
        console.log("🔍 savedId หลัง refresh:", savedId);
        if (savedId) {
            const total = $w("#dataset1").getTotalCount();
            const result = await $w("#dataset1").getItems(0, total);
            //console.log("📋 items หลัง refresh:", result.items.map(i => i._id));
            const foundIndex = result.items.findIndex(item => item._id === savedId);
            //console.log("📍 foundIndex:", foundIndex);
            if (foundIndex !== -1) {
                await $w("#dataset1").setCurrentItemIndex(foundIndex);
            }
            session.removeItem("lastBranchId");
        }

        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);

       
    } catch (err) {
        console.error("❌ ลบไม่สำเร็จ:", err);
        console.error("ID:", selectedBranchId);

        $w("#boxPopupDelete").hide();
        $w("#boxPopupError").show();
        setTimeout(() => {
            $w("#boxPopupError").hide();
        }, 3000);

    }
});




// ---------------------------------------
// 1) onItemReady ของ Repeater
// ---------------------------------------
$w("#repeater1").onItemReady(($item, itemData) => {

    // --------------------------
    // ปุ่มลบ (เลือก item)
    // --------------------------
    $item("#buttonDelete").onClick(async () => {
        selectedBranchId = itemData._id;
		//session.setItem("lastBranchId", itemData._id);

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const total = $w("#dataset1").getTotalCount();
        const result = await $w("#dataset1").getItems(0, total);
        const currentIndex = result.items.findIndex(item => item._id === itemData._id);
        //console.log("📍 currentIndex:", currentIndex, "/ total:", total);

        const targetIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetItem = result.items[targetIndex];
        //console.log("🎯 targetIndex:", targetIndex, "targetItem id:", targetItem?._id);
        if (targetItem) {
            session.setItem("lastBranchId", targetItem._id);
        } else {
            session.removeItem("lastBranchId");
        }
        //console.log("💾 session lastDepartmentId:", session.getItem("lastDepartmentId"));


            // แสดง Popup
            $w("#boxPopupConfrim").show();
        });
    // --------------------------
    // ปุ่มแก้ไข
    // --------------------------
    // ปุ่ม edit เดิม ไม่แก้
    $item("#buttonEdit").onClick(() => {
        session.setItem("lastBranchId", itemData._id);
    });


});


// =========================
// FUNCTION: SHOW STATUS
// =========================
function showStatus(message, isError = false) {
    const textStatus = $w("#textStatus");

    textStatus.text = message;
    textStatus.style.color = isError ? "#e53935" : "#2e7d32";
    textStatus.show();

    setTimeout(() => {
        textStatus.hide();
    }, DISPLAY_TIME);
}

// =========================
// FUNCTION: SAVE DATA
// =========================
$w("#buttonSave").onClick(async () => {

    const tableDataset = $w("#dataset1");
    const dlrID = $w("#dropdownDlr").value;
    const branchName = $w("#inputName").value;
    const branchCode = $w("#inputCode").value;
   

    // =========================
    // VALIDATE
    // =========================
    if (!dlrID || !branchName || !branchCode) {
        showStatus("⚠️ กรุณากรอกข้อมูลให้ครบถ้วน", true);
        return;
    }

    
    // 🕒 แสดงสถานะกำลังดำเนินการ
    showStatus("กำลังบันทึกข้อมูล...", false);

    try {
        // =========================
        // CHECK DUPLICATE
        // =========================
        /*
        const duplicate = await wixData.query("BranchTkkGroup")
            .eq("codeBranch", branchCode)
            .find();

        if (duplicate.items.length > 0) {
            showStatus("❌ มีรายการ Code นี้แล้ว", true);
            return;
        }
        */

        // =========================
        // INSERT DATA
        // =========================
        await wixData.insert("BranchTkkGroup", {
            title: branchName,
            codeBranch: branchCode,
            dlrID : dlrID
        });

        // =========================
        // REFRESH + RESET
        // =========================
        await tableDataset.refresh();
        $w("#inputName").value = "";
        $w("#inputCode").value = "";
        $w("#dropdownDlr").value = "";

        showStatus("✅ เพิ่มข้อมูลสำเร็จ!", false);

    } catch (err) {
        showStatus("❌ เกิดข้อผิดพลาด: " + err.message, true);
    }
});






