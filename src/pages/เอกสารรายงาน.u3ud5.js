import wixWindow from 'wix-window';



$w.onReady(function () {

  const context = wixWindow.lightbox.getContext();
  const url = context.url;
  $w('#buttonDetailNew').link = url;
  $w('#buttonDetailNew').target = '_blank';
});


$w("#buttonCancel").onClick(() => {
  wixWindow.lightbox.close({ confirm:false });
});
