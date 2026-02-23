function showTab(tabId) {
    document.querySelectorAll(".tab-section").forEach(tab => {
        tab.classList.remove("active");
    });
    document.getElementById(tabId).classList.add("active");
}

async function ask() {
    const question = document.getElementById("question").value;
    const answerDiv = document.getElementById("answer");

    if (!question.trim()) {
        answerDiv.innerText = "Please enter a question.";
        return;
    }

    answerDiv.innerText = "Processing...";

    try {
        const response = await fetch("/ask", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ question })
        });

        if (!response.ok) {
            throw new Error("Server error");
        }

        const data = await response.json();

        
        answerDiv.innerHTML = data.answer || "<i>No answer returned.</i>";

    } catch (error) {
        answerDiv.innerHTML = "<span style='color:red;'> Server error.</span>";
        console.error(error);
    }
}