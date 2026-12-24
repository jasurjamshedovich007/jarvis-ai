
const chat = document.getElementById("chat");
const input = document.getElementById("message");
const statusText = document.getElementById("status");
const sendBtn = document.getElementById("send");

function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "msg " + type;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "uz-UZ";
  speechSynthesis.speak(utterance);
}

async function askJarvis(message) {
  if (!message.trim()) return;

  addMessage(message, "user");
  input.value = "";
  sendBtn.disabled = true;
  statusText.textContent = "JARVIS THINKING...";

  try {
    const response = await fetch("/.netlify/functions/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message })
    });

    const raw = await response.text();
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        "Server JSON emas, boshqa javob qaytardi. HTTP: " +
        response.status
      );
    }

    if (!response.ok) {
      throw new Error(
        (data.error || "AI service error") +
        ": " +
        (data.details || "Tafsilot yo'q") +
        " (HTTP " + response.status + ")"
      );
    }

    addMessage(data.reply, "ai");
    speak(data.reply);
    statusText.textContent = "SYSTEM ONLINE";

  } catch (error) {
    addMessage("Xatolik: " + error.message, "ai");
    statusText.textContent = "CONNECTION ERROR";

  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn.addEventListener("click", () => {
  askJarvis(input.value);
});

input.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    askJarvis(input.value);
  }
});

document.getElementById("voice").addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    addMessage("Bu brauzer ovozli tanishni qo'llamaydi.", "ai");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "uz-UZ";
  recognition.interimResults = false;

  recognition.onstart = () => {
    statusText.textContent = "LISTENING...";
  };

  recognition.onresult = event => {
    askJarvis(event.results[0][0].transcript);
  };

  recognition.onerror = event => {
    statusText.textContent = "VOICE ERROR";
    addMessage("Ovoz xatosi: " + event.error, "ai");
  };

  recognition.onend = () => {
    if (statusText.textContent === "LISTENING...") {
      statusText.textContent = "SYSTEM ONLINE";
    }
  };

  recognition.start();
});
