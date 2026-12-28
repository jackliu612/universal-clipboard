
// Input scripts
const uploadButton = document.getElementById("uploadButton");
const imageInput = document.getElementById("imageInput");
const dropZone = document.getElementById("dropZone");

// Open file picker
uploadButton.addEventListener("click", () => {
  imageInput.click();
});

// Handle file selection
function handleImage(file) {

  if (!file || !file.type.startsWith("image/")) {
    alert("Please select an image file.");
    return;
  }

  console.log("Selected image:", file);

  // Display selected filename
  dropZone.querySelector("p").textContent =
    "Selected: " + file.name;
}

// Handle file picker selection
imageInput.addEventListener("change", () => {
  handleImage(imageInput.files[0]);
});


// Drag and drop functionality

// When dragging over the drop zone
dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("drag-over");
});

// When leaving the drop zone
dropZone.addEventListener("dragleave", (event) => {
  dropZone.classList.remove("drag-over");
});

// When dropping a file
dropZone.addEventListener("drop", (event) => {
  event.preventDefault();

  dropZone.classList.remove("drag-over");

  const file = event.dataTransfer.files[0];

  handleImage(file);

  // Make the dropped file available through imageInput.files too
  if (file && file.type.startsWith("image/")) {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    imageInput.files = dataTransfer.files;
  }
});


// Switch between Text and Image modes
function setMode(mode, button) {

  const buttons = document.querySelectorAll(".mode-button");
  const indicator = document.getElementById("activeIndicator");

  const textSection = document.getElementById("textSection");
  const imageSection = document.getElementById("imageSection");

  // Update selected tab
  buttons.forEach(btn => btn.classList.remove("active"));
  button.classList.add("active");

  // Move sliding indicator
  indicator.style.transform =
    mode === "text" ? "translateX(0)" : "translateX(100%)";

  // Show the appropriate section
  textSection.hidden = mode !== "text";
  imageSection.hidden = mode !== "image";
}


function getMode() {
    const activeButton = document.querySelector(".mode-button.active");

    return activeButton.textContent.trim().toLowerCase();
}