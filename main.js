// 1. HTML elementlarini JavaScript bilan topish
const textInput = document.getElementById("text-input");
const voiceSelect = document.getElementById("voice-select");
const speakButton = document.getElementById("speak-btn");
const stopButton = document.getElementById("stop-btn");
const rateInput = document.getElementById("rate-input");
const rateValue = document.getElementById("rate-value");
const pitchInput = document.getElementById("pitch-input");
const pitchValue = document.getElementById("pitch-value");
const charCount = document.getElementById("char-count");
const statusMessage = document.getElementById("status-message");

// Mavjud ovozlarni saqlash uchun massiv (SpeechSynthesisVoice obyektlari)
let voices = [];

// Sahifa ichida xabar ko'rsatish uchun yordamchi funksiya
function showMessage(message, type = "info") {
  statusMessage.textContent = message;
  statusMessage.dataset.type = type;
  statusMessage.hidden = false;
}

function hideMessage() {
  statusMessage.hidden = true;
  statusMessage.textContent = "";
}

// Matn uzunligi va slayder qiymatlarini yangilash
function updateCharCount() {
  charCount.textContent = `${textInput.value.length} ta belgi`;
}

function updateRangeLabels() {
  rateValue.textContent = `${Number(rateInput.value).toFixed(1)}x`;
  pitchValue.textContent = Number(pitchInput.value).toFixed(1);
}

// Qiymat haqiqiy SpeechSynthesisVoice obyekti ekanligini tekshirish
function isVoiceObject(value) {
  if (!value || typeof value !== "object") {
    return false;
  }

  if (typeof SpeechSynthesisVoice !== "undefined") {
    return value instanceof SpeechSynthesisVoice;
  }

  return "name" in value && "lang" in value && "voiceURI" in value;
}

// Tanlangan option qiymatidan SpeechSynthesisVoice obyektini olish
function getSelectedVoice() {
  const selectedURI = voiceSelect.value;
  if (!selectedURI) {
    return null;
  }

  const foundVoice = voices.find((voice) => voice.voiceURI === selectedURI);
  return isVoiceObject(foundVoice) ? foundVoice : null;
}

// Brauzer Web Speech API (speechSynthesis) ni qo'llab-quvvatlashini tekshirish
const isSpeechSupported =
  "speechSynthesis" in window &&
  typeof window.SpeechSynthesisUtterance !== "undefined";

if (!isSpeechSupported) {
  console.error("Bu brauzer Web Speech API (speechSynthesis) ni qo'llab-quvvatlamaydi.");
  speakButton.disabled = true;
  stopButton.disabled = true;
  voiceSelect.disabled = true;
  voiceSelect.innerHTML = '<option value="">Ovozlar mavjud emas</option>';
  showMessage(
    "Kechirasiz, brauzeringiz matnni ovozga aylantirish (Web Speech API) imkoniyatini qo'llab-quvvatlamaydi. Iltimos, Chrome, Edge yoki Safari brauzeridan foydalaning.",
    "error"
  );
} else {
  // 2. Mavjud ovozlarni loadVoices() funksiyasida olish
  function loadVoices() {
    try {
      const previousSelection = voiceSelect.value;
      const loadedVoices = window.speechSynthesis.getVoices();

      voices = Array.isArray(loadedVoices)
        ? loadedVoices.filter(isVoiceObject)
        : [];

      // 3. Ovozlarni select elementiga qo'shish
      voiceSelect.innerHTML = "";

      if (voices.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Standart ovoz (ovozlar hali yuklanmadi)";
        voiceSelect.appendChild(option);
        console.log("Hozircha speechSynthesis ovozlari bo'sh. onvoiceschanged kutilmoqda...");
        return;
      }

      voices.forEach((voice) => {
        const option = document.createElement("option");
        // value ga faqat kalit (voiceURI) saqlanadi, speech.voice ga esa obyekt beriladi
        option.value = voice.voiceURI;
        option.textContent = `${voice.name} (${voice.lang})${voice.default ? " — standart" : ""}`;
        voiceSelect.appendChild(option);
      });

      // Avval tanlangan ovoz mavjud bo'lsa, uni saqlab qolish
      const stillExists = voices.some((voice) => voice.voiceURI === previousSelection);
      if (stillExists) {
        voiceSelect.value = previousSelection;
      } else {
        const defaultVoice = voices.find((voice) => voice.default) || voices[0];
        if (defaultVoice) {
          voiceSelect.value = defaultVoice.voiceURI;
        }
      }

      console.log(`Yuklangan ovozlar soni: ${voices.length}`);
    } catch (error) {
      console.error("Ovozlarni yuklashda xatolik yuz berdi:", error);
      showMessage("Ovozlarni yuklashda xatolik yuz berdi.", "error");
    }
  }

  // Sahifa ochilganda mavjud ovozlarni yuklash
  loadVoices();

  // 4. speechSynthesis.onvoiceschanged ga loadVoices funksiyasini bog'lash
  window.speechSynthesis.onvoiceschanged = loadVoices;

  // 5. "Gapir" tugmasi uchun click hodisasini qo'shish
  speakButton.addEventListener("click", () => {
    try {
      // 6. textarea dan matnni olish
      const text = textInput.value.trim();

      if (!text) {
        showMessage("Iltimos, avval o'qish uchun matn kiriting!", "warning");
        textInput.focus();
        console.log("Matn bo'sh bo'lgani uchun nutq boshlanmadi.");
        return;
      }

      hideMessage();

      // 7. Avvalgi nutqni speechSynthesis.cancel() orqali to'xtatish
      window.speechSynthesis.cancel();

      // 8. SpeechSynthesisUtterance obyektini yaratish
      const speech = new SpeechSynthesisUtterance();
      speech.text = text;

      // 9. Tanlangan SpeechSynthesisVoice obyektini speech.voice ga berish
      const selectedVoice = getSelectedVoice();
      if (selectedVoice) {
        speech.voice = selectedVoice;
      }

      // 10. Til, tezlik va ovoz balandligini sozlash
      // Eslatma: til kodi string sifatida faqat speech.lang ga beriladi
      speech.lang = selectedVoice ? selectedVoice.lang : "uz-UZ";
      speech.rate = Number(rateInput.value) || 1;
      speech.pitch = Number(pitchInput.value) || 1;

      speech.onstart = () => {
        console.log("Nutq boshlandi:", {
          text: speech.text,
          voice: speech.voice ? speech.voice.name : "brauzer standarti",
          lang: speech.lang,
          rate: speech.rate,
          pitch: speech.pitch,
        });
        showMessage("Matn o'qilmoqda...", "info");
      };

      speech.onend = () => {
        console.log("Nutq tugadi.");
        hideMessage();
      };

      speech.onerror = (event) => {
        // Yangi matn boshlanganda avvalgi nutq cancel() qilinsa, ayrim brauzerlar "canceled" beradi
        if (event.error === "canceled" || event.error === "interrupted") {
          return;
        }
        console.error("Ovoz chiqarishda xatolik:", event.error, event);
        showMessage(`Ovoz chiqarishda xatolik yuz berdi: ${event.error}`, "error");
      };

      // 11. speechSynthesis.speak(speech) orqali ovoz chiqarish
      window.speechSynthesis.speak(speech);
    } catch (error) {
      console.error("Matnni ovozga aylantirishda kutilmagan xatolik:", error);
      showMessage("Xatolik yuz berdi. Batafsil ma'lumot uchun konsolni tekshiring.", "error");
    }
  });

  // Qo'shimcha: nutqni to'xtatish tugmasi
  stopButton.addEventListener("click", () => {
    try {
      window.speechSynthesis.cancel();
      hideMessage();
      console.log("Nutq foydalanuvchi tomonidan to'xtatildi.");
    } catch (error) {
      console.error("Nutqni to'xtatishda xatolik:", error);
    }
  });
}

// Form elementlari yangilanganda interfeys ko'rsatkichlarini sinxronlashtirish
textInput.addEventListener("input", updateCharCount);
rateInput.addEventListener("input", updateRangeLabels);
pitchInput.addEventListener("input", updateRangeLabels);

updateCharCount();
updateRangeLabels();
