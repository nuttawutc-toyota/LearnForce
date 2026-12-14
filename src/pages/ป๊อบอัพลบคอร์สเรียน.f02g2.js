import wixWindow from "wix-window";


let data;

$w.onReady(() => {
  data = wixWindow.lightbox.getContext();
  $w("#textCount").text = `จำนวนบทเรียนในคอร์สเรียน ${data.count} บทเรียน`;
  console.log("ข้อมูลลบคอร์สเรียน:", data);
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
