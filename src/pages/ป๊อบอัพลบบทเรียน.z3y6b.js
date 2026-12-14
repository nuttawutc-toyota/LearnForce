import wixWindow from "wix-window";

let data;

$w.onReady(() => {
    // รับค่าจากหน้า page
    data = wixWindow.lightbox.getContext();

    console.log("ข้อมูลลบบทเรียน:", data);

    // ถ้ามี element ชื่อ textTitle
    // $w("#textTitle").text = `ต้องการลบ: ${data.title}?`;
});

$w('#buttonDelete').onClick(() => {
    wixWindow.lightbox.close({
        confirm: true,
        id: data.id,
        title: data.title
    });
});

$w('#buttonCancel').onClick(() => {
    wixWindow.lightbox.close({ confirm:false });
});
