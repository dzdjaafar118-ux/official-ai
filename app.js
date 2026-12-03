let isArabic = true;
let memoryEnabled = true;
let currentModeKey = 'general';
let messages = JSON.parse(localStorage.getItem('official_ai_pro_msgs') || '[]');

const SYSTEM_PROMPTS = {
  general: "أنت Official AI، مساعد ذكاء اصطناعي فائق الذكاء، ودود، ودقيق. أجب بنفس لغة المستخدم.",
  code: "أنت مهندس برمجيات خبير في Official AI. اكتب أكواداً نظيفة، احترافية، ومشروحة بوضوح.",
  study: "أنت معلم خبير في Official AI. اشرح الدروس والمفاهيم بأسلوب مبسط مع أمثلة.",
  write: "أنت كاتب ومترجم محترف في Official AI. صغ النصوص وترجمها بدقة وبلاغة.",
  self_dev: "أنت المهندس المعماري لتطبيق Official AI (المبني بـ HTML/CSS/JS و Vercel API). مهمتك مساعدة صاحب التطبيق على تطوير التطبيق نفسه؛ عندما يطلب ميزة جديدة، اكتب له الكود الدقيق والجاهز للنسخ واللصق في index.html أو app.js مع شرح مكان وضعه في خطوتين."
};

function goTo(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function toggleLang() {
  isArabic = !isArabic;
  document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
  document.documentElement.lang = isArabic ? 'ar' : 'en';
  document.querySelectorAll('[data-ar]').forEach(el => {
    el.textContent = isArabic ? el.getAttribute('data-ar') : el.getAttribute('data-en');
  });
  document.getElementById('lang-btn-1').textContent = isArabic ? 'English' : 'العربية';
  document.getElementById('lang-btn-2').textContent = isArabic ? 'EN' : 'عربي';
  document.getElementById('user-input').placeholder = isArabic ? 'اكتب رسالتك هنا...' : 'Type a message...';
}

function toggleMemory() {
  memoryEnabled = !memoryEnabled;
  const btn = document.getElementById('mem-btn');
  btn.textContent = isArabic
    ? (memoryEnabled ? '🧠 الذاكرة: مفعلة' : '🧠 الذاكرة: متوقفة')
    : (memoryEnabled ? '🧠 Memory: ON' : '🧠 Memory: OFF');
}

function openChat(arTitle, enTitle, modeKey) {
  currentModeKey = modeKey;
  document.getElementById('chat-mode-title').textContent = isArabic ? arTitle : enTitle;
  document.getElementById('empty-hint').textContent = modeKey === 'self_dev'
    ? (isArabic ? '🧬 وضع التطوير الذاتي: اطلب أي ميزة لتطوير Official AI الآن!' : '🧬 Self-Dev Mode: Ask for any new feature!')
    : (isArabic ? 'كيف يمكنني مساعدتك اليوم؟' : 'How can I assist you today?');
  renderMessages();
  goTo('screen-chat');
}

function renderMessages() {
  const box = document.getElementById('chat-box');
  const empty = document.getElementById('empty-state');
  box.innerHTML = '';
  if (messages.length === 0) { box.appendChild(empty); return; }

  messages.forEach(m => {
    const div = document.createElement('div');
    div.className = 'msg ' + m.role;
    if (m.role === 'ai' && window.marked) {
      div.innerHTML = marked.parse(m.text);
      const copyBtn = document.createElement('button');
      copyBtn.className = 'copy-code-btn';
      copyBtn.textContent = isArabic ? '📋 نسخ الرد' : '📋 Copy';
      copyBtn.onclick = () => {
        navigator.clipboard.writeText(m.text);
        copyBtn.textContent = isArabic ? '✅ تم النسخ' : '✅ Copied';
      };
      div.appendChild(copyBtn);
    } else {
      div.textContent = m.text;
    }
    box.appendChild(div);
  });
  box.scrollTop = box.scrollHeight;
}

async function sendMessage() {
  const input = document.getElementById('user-input');
  const text = input.value.trim();
  if (!text) return;

  messages.push({ role: 'user', text });
  input.value = '';
  renderMessages();

  // تجهيز سياق المحادثة ليتذكر الذكاء الاصطناعي الرسائل السابقة
  const apiHistory = messages.slice(-10).map(m => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }]
  }));

  messages.push({ role: 'ai', text: isArabic ? '⏳ جاري التفكير...' : '⏳ Thinking...' });
  renderMessages();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        history: apiHistory,
        systemInstruction: SYSTEM_PROMPTS[currentModeKey]
      })
    });

    const data = await res.json();
    messages.pop();

    if (data.reply) {
      messages.push({ role: 'ai', text: data.reply });
    } else {
      messages.push({ role: 'ai', text: '⚠️ ' + (data.error || 'خطأ غير متوقع') });
    }
  } catch (e) {
    messages.pop();
    messages.push({ role: 'ai', text: '⚠️ تأكد من تشغيل التطبيق على Vercel' });
  }

  if (memoryEnabled) {
    localStorage.setItem('official_ai_pro_msgs', JSON.stringify(messages));
  }
  renderMessages();
}

function clearMemory() {
  messages = [];
  localStorage.removeItem('official_ai_pro_msgs');
  renderMessages();
}
