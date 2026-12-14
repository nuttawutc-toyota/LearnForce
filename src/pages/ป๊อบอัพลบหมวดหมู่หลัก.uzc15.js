import wixWindow from "wix-window";


let data;

$w.onReady(() => {
  data = wixWindow.lightbox.getContext();
  $w("#textCountSubCategory").text = `จำนวนหมวดหมู่รอง ${data.countSubCategory} รายการ`;
  $w("#textCountCourseLesson").text = `จำนวนคอร์สเรียน ${data.countCourseLesson} คอร์สเรียน`;
  $w("#textCountLesson").text = `จำนวนบทเรียนในคอร์สเรียน ${data.countLesson} บทเรียน`;
  console.log("ข้อมูลลบหมวดหมู่หลัก:", data);
});


$w('#buttonDeleteCourselesson').onClick(() => {
    wixWindow.lightbox.close({
        confirm: true,
        id: data.id,
    });
});


$w("#buttonCancel").onClick(() => {
  wixWindow.lightbox.close({ confirm:false });
});
