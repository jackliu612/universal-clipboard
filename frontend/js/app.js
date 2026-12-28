// Attach save function to buttons
document.getElementById("submitButton").addEventListener("click", saveClipboard);
document.getElementById("retrieveButton").addEventListener("click", retrieveClipboard);

async function saveClipboard() {

    // Get values from HTML
    const id = document.getElementById("uploadKey").value;
    const text = document.getElementById("textInput").value;
    const image = document.getElementById("imageInput").files[0];

    // Validate ID
    if (!id) {
        alert("Please enter your secret key.");
        return;
    }

    let response;

    try {

        if (getMode() === "text") {

            if (!text.trim()) {
                alert("Please enter some text.");
                return;
            }

            response = await fetch("/api/upload", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Clipboard-ID": id
                },
                body: JSON.stringify({ text })
            });

            console.log("Response URL:", response.url);
            console.log("Status:", response.status);
            console.log("Content-Type:", response.headers.get("content-type"));

        } else if (getMode() === "image") {

            if (!image) {
                alert("Please select an image.");
                return;
            }

            response = await fetch("/api/upload", {
                method: "POST",
                headers: {
                    "Content-Type": image.type,
                    "X-Clipboard-ID": id
                },
                body: image
            });
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Failed to save clipboard item.");
        }

        alert("Clipboard item saved successfully!");

        console.log(result);

    } catch (error) {
        console.error("Save error:", error);
        alert(error.message);
    }
}

async function retrieveClipboard() {
    const key = document.getElementById("uploadKey").value.trim();

    if (!key) {
        alert("Please enter your secret key.");
        return;
    }

    const button = document.getElementById("retrieveButton");

    const resultSection = document.getElementById("resultSection");
    const retrievedText = document.getElementById("retrievedText");
    const retrievedImage = document.getElementById("retrievedImage");

    button.disabled = true;
    button.textContent = "Retrieving...";

    resultSection.hidden = true;

    try {
        const response = await fetch("/api/retrieve", {
            method: "POST",
            headers: {
                "x-clipboard-id": key
            },
            cache: "no-store"
        });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || "Failed to retrieve clipboard.");
        }

        const contentType = response.headers.get("Content-Type") || "";

        // Image response
        if (contentType.startsWith("image/")) {
            const blob = await response.blob();

            retrievedImage.src = URL.createObjectURL(blob);
            retrievedImage.hidden = false;
            retrievedText.textContent = "";
        }

        // Text response
        else {
            const data = await response.json();

            retrievedText.textContent = data.content;
            retrievedImage.hidden = true;
            retrievedImage.removeAttribute("src");
        }

        resultSection.hidden = false;

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Retrieve";
    }
}
