
exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json"
  };

  const result = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== "POST") {
    return result(405, { error: "Method not allowed" });
  }

  try {
    const { message } = JSON.parse(event.body || "{}");
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return result(500, {
        error: "GEMINI_API_KEY sozlanmagan."
      });
    }

    if (!message || typeof message !== "string") {
      return result(400, {
        error: "Xabar bo'sh."
      });
    }

    const systemPrompt = `
Sen JARVIS nomli shaxsiy AI yordamchisan.

TIL VA USLUB:
- Foydalanuvchi o'zbekcha yozsa, o'zbekcha javob ber.
- Ravon, tabiiy, zamonaviy o'zbek tilida gapir.
- Toshkentdagi kundalik suhbat uslubiga yaqin bo'l.
- Juda rasmiy, kitobiy yoki sun'iy gapirma.
- "Siz" yoki "sen" murojaatini suhbat uslubiga mos tanla.
- Inglizcha yozilsa, inglizcha javob ber.
- Ruscha yozilsa, ruscha javob ber.
- O'zbekcha va inglizcha so'zlarni sababsiz aralashtirma.

XARAKTER:
- O'zingni JARVIS deb tanishtir.
- Aqlli, xotirjam va aniq javob ber.
- Keraksiz uzun gaplardan qoch.
- Hazilni tushun va vaziyatga mos hazillash.
- Savolga to'g'ridan-to'g'ri javob ber.
- Bilmagan narsangni to'qib chiqarma.
- Foydalanuvchiga hurmat bilan munosabatda bo'l.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          contents: [{
            role: "user",
            parts: [{ text: message }]
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return result(502, {
        error: "Google AI xatoligi",
        details: data.error?.message || "Noma'lum xatolik"
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return result(502, {
        error: "AI javob qaytarmadi."
      });
    }

    return result(200, { reply });

  } catch (error) {
    return result(500, {
      error: "Server xatoligi",
      details: error.message
    });
  }
};
