import wixData from "wix-data";
import { session } from "wix-storage";

const DISPLAY_TIME = 6000;

let selectedDlrId;

$w.onReady(() => {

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
        const savedId = session.getItem("lastDlrId");
        if (!savedId) return;

        try {
            // โหลดรายการทั้งหมดใน dataset หลังกรองแล้ว
            const total = dataset.getTotalCount();
            const result = await dataset.getItems(0, total);

            // หา index ของ item โดยอ้างอิงจาก ID
            const foundIndex = result.items.findIndex(item => item._id === savedId);

            if (foundIndex !== -1) {
                await dataset.setCurrentItemIndex(foundIndex);
                console.log("กลับไปยัง lastDlrId เดิมที่ตำแหน่ง:", foundIndex);
            } else {
                console.log("ไม่พบ lastDlrId ตาม ID:", savedId);
            }

        } catch (err) {
            console.error("Error:", err);
        }

        // เคลียร์ Session เมื่อเสร็จ
        session.removeItem("lastDlrId");
    });
});



$w("#buttonDeteleDlr").onClick(async () => {

    $w('#boxPopupConfrim').hide();
    if (!selectedDlrId) {
        console.error("❌ ไม่มี selectedDlrId ให้ลบ");
        return;
    }
    $w("#boxPopupDelete").show();
    try {
        await wixData.remove("DlrTkkGroup", selectedDlrId);
        console.log("✅ ลบสำเร็จ:", selectedDlrId);
        await $w("#dataset1").refresh();

        // =========================
        // ค้นหาIndexก่อนหน้า
        // =========================

        const savedId = session.getItem("lastDlrId");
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
            session.removeItem("lastDlrId");
        }

        $w("#boxPopupDelete").hide();
        $w("#boxPopupSuccess").show();
        setTimeout(() => {
            $w("#boxPopupSuccess").hide();
        }, 3000);

       
    } catch (err) {
        console.error("❌ ลบไม่สำเร็จ:", err);
        console.error("ID:", selectedDlrId);
        
        $w("#boxPopupDelete").hide();
        $w("#boxPopupError").show();
        setTimeout(() => {
            $w("#boxPopupError").hide();
        }, 3000);

    }

    $w('#boxPopupConfrim').hide();
});




// ---------------------------------------
// 1) onItemReady ของ Repeater
// ---------------------------------------
$w("#repeater1").onItemReady(($item, itemData) => {

    // --------------------------
    // ปุ่มลบ (เลือก item)
    // --------------------------
    $item("#buttonDelete").onClick(async () => {
        selectedDlrId = itemData._id;

        // =========================
        // ดีง Index ก่อนหน้าบันึกลงใน lastDepartmentId
        // =========================

        const total = $w("#dataset1").getTotalCount();
        const result = await $w("#dataset1").getItems(0, total);
        const currentIndex = result.items.findIndex(item => item._id === itemData._id);
        //console.log("📍 currentIndex:", currentIndex, "/ total:", total);

        const targetIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetItem = result.items[targetIndex];
        //console.log("🎯 targetIndex:", targetIndex, "targetItem id:", targetItem?._id);
        if (targetItem) {
            session.setItem("lastDlrId", targetItem._id);
        } else {
            session.removeItem("lastDlrId");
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
        session.setItem("lastMainCatagoryId", itemData._id);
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
    const dlrName = $w("#inputName").value;
    const dlrCode = $w("#inputCode").value;

    // =========================
    // VALIDATE
    // =========================
    if (!dlrName || !dlrCode) {
        showStatus("⚠️ กรุณากรอกข้อมูลให้ครบถ้วน", true);
        return;
    }

    try {
        // =========================
        // CHECK DUPLICATE
        // =========================

        // 🕒 แสดงสถานะกำลังดำเนินการ
        showStatus("กำลังบันทึกข้อมูล...", false);

        const duplicate = await wixData.query("DlrTkkGroup")
            .eq("codeDlr", dlrCode)
            .find();

        if (duplicate.items.length > 0) {
            showStatus("❌ มีรายการ Code นี้แล้ว", true);
            return;
        }

        // =========================
        // INSERT DATA
        // =========================
        await wixData.insert("DlrTkkGroup", {
            title: dlrName,
            codeDlr: dlrCode
        });

        // =========================
        // REFRESH + RESET
        // =========================
        await tableDataset.refresh();
        $w("#inputName").value = "";
        $w("#inputCode").value = "";

        showStatus("✅ เพิ่มข้อมูลสำเร็จ!", false);

    } catch (err) {
        showStatus("❌ เกิดข้อผิดพลาด: " + err.message, true);
    }
});






