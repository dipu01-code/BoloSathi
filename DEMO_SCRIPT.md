# BoloSathi: demo video script (target 2:45, hard limit under 3:00)

**Setup before recording**
- Run `docker compose up --build` and open **Chrome** at `http://localhost:8765`. Allow the microphone.
- Click **"डेमो डेटा रीसेट करें / Reset demo data"** so the numbers match this script (Ramesh ₹1,250, Iqbal ₹2,100).
- Turn the system volume up. The app's spoken replies are part of the demo.
- Record the screen at phone width (Chrome DevTools → device toolbar → Pixel 7) **or** film a real Android phone showing the same URL over HTTPS.
- Upload to YouTube as **Unlisted** (or Public). Check the length is under 3:00 before submitting.

| # | Time | On screen | Voiceover / what you say |
|---|---|---|---|
| 1 | 0:00–0:10 **Hook** | Close-up of a paper khata notebook, then cut to the BoloSathi mic screen | "India's 1.2 crore kirana shops run on udhaar. And udhaar runs on a notebook. What if the shopkeeper could just *say* it?" |
| 2 | 0:10–0:30 **Problem** | Notebook pages; a ledger app with a form (customer, amount, type, save) | "At a busy counter, writing or typing every credit entry is slow. Pages get lost, and amounts get disputed. Most shopkeepers are far more comfortable *speaking* Hindi than typing it. Today's apps still make them fill forms." |
| 3 | 0:30–0:45 **Demo: credit** | Tap mic. Say **"रमेश को 200 रुपये उधार दिए"**. Live transcript appears. | (Let the app speak) "रमेश के खाते में ₹200 उधार लिखूँ?" |
| 4 | 0:45–0:55 | Say **"हाँ"**. Card closes, Ramesh row flashes, total updates. | App: "लिख दिया। रमेश का कुल बाकी अब ₹1,450 है।" You: "No typing. It asked before writing, and it told me the balance." |
| 5 | 0:55–1:10 **Demo: payment** | Say **"सुनीता ने 500 रुपये जमा किए"** → **"हाँ"** | App confirms the payment. You: "It knows *ne … jama* means she paid, and *ko … udhaar* means she took credit." |
| 6 | 1:10–1:25 **Demo: question** | Say **"इकबाल का कितना बाकी है?"** | App: "इकबाल का बाकी ₹2,100 है।" |
| 7 | 1:25–1:45 **Demo: new customer + number words** | Say **"पप्पू को डेढ़ सौ का दूध"** → **"हाँ"** | You: "A new customer, the amount *dedh sau* in words, and the item doodh. All understood. Pappu now has a khata." |
| 8 | 1:45–1:55 **Demo: mistakes** | Say **"गलती हो गई, आखिरी हटाओ"** → **"हाँ"** | "Made a mistake? Just say so." |
| 9 | 1:55–2:10 **Demo: Hinglish / English** | Switch to English. Say **"Gurpreet ko dhai sau ka aata likh do"** → **"yes"**, then **"Who owes me money?"** | App reads the total dues and the top 3 customers. You: "Hinglish works too." |
| 10 | 2:10–2:35 **How it works** | Show the banner "Demo mode: no API key set", then the README architecture section | "Speech-to-text and voice replies use the browser, free and on the phone. Understanding is our own Hindi-English rule engine, so it works with no API key and costs nothing per entry. When a key is added, Claude handles the odd sentences the rules miss. It runs with one command: docker compose up." |
| 11 | 2:35–2:50 **Impact / next** | Title card: "Bolo, khata likh jaayega" + GitHub URL | "Next: Marathi, Bengali and Tamil, WhatsApp payment reminders, and cloud backup. Starting with 50 shops in our own neighbourhood. BoloSathi: speak, and your khata is written." |

**Backup lines if recognition hiccups:** tap the example chip with the same sentence. It runs the identical flow. Don't cut. Say "or just tap" and keep going.
